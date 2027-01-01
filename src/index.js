/**
 * Day.js calendar systems plugin
 * @license see LICENSE file included in the project
 * @author Calidy.com, Amir Moradi (https://calidy.com/)
 * @description see README.md file included in the project
 *
 * This plugin allows Day.js to work with different calendar systems.
 *
 * `toCalendarSystem()` returns an object of its own prototype, which inherits
 * from the Day.js prototype and overrides what depends on the calendar. The
 * Day.js prototype, its locales and every other Day.js object stay as they are,
 * and there is no default calendar that one caller could set for another.
 */
import GregoryCalendarSystem from "./calendarSystems/GregoryCalendarSystem";
import { checkYear, parseDate } from "./calendarUtils/guards";

const GREGORY = "gregory";

const START_OF_DAY = [0, 0, 0, 0];
const END_OF_DAY = [23, 59, 59, 999];

/**
 * Moves a local `Date` to another date and time. The date is set at noon, because
 * a time near midnight may not exist there (clocks go forward), and JavaScript
 * would silently take the next day.
 */
const setLocal = (date, [year, month, day], time) => {
  date.setHours(12);
  date.setFullYear(year, month, day);
  date.setHours(...time);
  return date;
};

const MS_PER_MINUTE = 60000;
const MS_PER_DAY = 86400000;
const UNIT_LENGTHS = {
  hour: 3600000,
  minute: MS_PER_MINUTE,
  second: 1000,
  millisecond: 1,
};

const zoneFormatters = {};

/**
 * Minutes that a time zone is ahead of UTC at an instant.
 *
 * Day.js computes this too, but it is a second off for milliseconds before 1970,
 * and an hour off near clock changes of the zone in which the process runs.
 */
const offsetAt = (timeZone, instant) => {
  if (!zoneFormatters[timeZone]) {
    zoneFormatters[timeZone] = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
  }
  // No zone had an offset before 1850 other than its local mean time of 1850, and
  // `Date.parse()` would read the year 50 as 1950.
  const second = Math.max(Math.floor(instant / 1000) * 1000, -3786825600000);
  const wallClock = Date.parse(`${zoneFormatters[timeZone].format(second)} UTC`);
  return (wallClock - second) / MS_PER_MINUTE;
};

/**
 * The instant at which a clock in the zone shows a time, given as `Date.UTC()` of
 * its fields. Like `Date`, it takes the first of two, and moves a time that the
 * clock skips forward; the end of a day moves back, to stay on the day.
 */
const instantOf = (timeZone, wallClock, isEnd) => {
  const before = offsetAt(timeZone, wallClock - MS_PER_DAY);
  const first = wallClock - before * MS_PER_MINUTE;
  const after = offsetAt(timeZone, first);
  const second = wallClock - after * MS_PER_MINUTE;
  return isEnd || offsetAt(timeZone, second) === after ? second : first;
};

// Methods of Day.js and its plugins that work on the instant, not on calendar
// fields. They run on the Gregorian equivalent and the calendar is put back.
const INSTANT_METHODS = [
  "utc",
  "local",
  "tz",
  "utcOffset",
  "from",
  "to",
  "fromNow",
  "toNow",
];

export default (options, dayjsClass, dayjsFactory) => {
  const proto = dayjsClass.prototype;
  const Utils = proto.$utils();
  const calendarSystems = {};
  const calendarProto = Object.create(proto);

  const getCalendarSystem = (name) => {
    if (!calendarSystems[name]) {
      throw new Error(`Calendar system '${name}' is not registered.`);
    }
    return calendarSystems[name];
  };

  const isNative = (value) =>
    dayjsFactory.isDayjs(value) &&
    Object.getPrototypeOf(value) === calendarProto;

  /** The same instant, zone and locale as a plain Day.js object. */
  const toPlain = (value) => {
    if (!isNative(value)) return value;
    const plain = Utils.w(value.$d, value);
    plain.valueOf = () => value.valueOf(); // see `valueOf()` below
    return plain;
  };

  /** Replaces the Gregorian fields that Day.js read from `$d` by native ones. */
  const readNativeFields = (instance) => {
    const zone = instance.$x.$timezone;
    let wallClock = instance.$d;
    if (Number.isNaN(wallClock.getTime())) return;
    if (zone || instance.$u) {
      const date = new Date(instance.valueOf());
      if (zone) {
        // `$d` is a local `Date`, which cannot show every time of another zone.
        date.setTime(+date + offsetAt(zone, +date) * MS_PER_MINUTE);
      }
      instance.$y = date.getUTCFullYear();
      instance.$M = date.getUTCMonth();
      instance.$D = date.getUTCDate();
      instance.$W = date.getUTCDay();
      instance.$H = date.getUTCHours();
      instance.$m = date.getUTCMinutes();
      instance.$s = date.getUTCSeconds();
      // Calendar systems read local fields.
      const { $y, $M, $D, $H, $m, $s, $ms } = instance;
      wallClock = setLocal(new Date(0), [$y, $M, $D], [$H, $m, $s, $ms]);
      // The time can be missing in the zone of the process. The date matters more.
      if (wallClock.getDate() !== $D) wallClock.setFullYear($y, $M, $D);
    }
    instance.$G_y = instance.$y;
    instance.$G_M = instance.$M;
    instance.$G_D = instance.$D;
    const native = getCalendarSystem(instance.$C).convertFromGregorian(
      wallClock,
    );
    instance.$y = native.year;
    instance.$M = native.month;
    instance.$D = native.day;
  };

  /** A plain Day.js object in a calendar. */
  const toNative = (plain, calendar) => {
    const instance = Object.assign(Object.create(calendarProto), plain);
    instance.$C = calendar;
    readNativeFields(instance);
    return instance;
  };

  /**
   * Runs a calculation that changes a date. Like Day.js, it gives an invalid object
   * for a date that does not exist, and it does not throw.
   */
  const change = (instance, calculate) => {
    try {
      if (instance.isValid()) return calculate();
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
    }
    return toNative(Utils.w(new Date(NaN), instance), instance.$C);
  };

  /** `instance` moved to another instant, for an instance in a named zone. */
  const atInstant = (instance, instant) => {
    const zone = instance.$x.$timezone;
    const plain = dayjsFactory(instant, { locale: instance.$L }).utcOffset(
      offsetAt(zone, instant),
    );
    plain.$x.$timezone = zone;
    return toNative(plain, instance.$C);
  };

  /** `instance` moved to another Gregorian date and wall-clock time, in its zone. */
  const atGregorian = (
    instance,
    { year, month, day },
    time = [instance.$H, instance.$m, instance.$s, instance.$ms],
  ) => {
    const zone = instance.$x.$timezone;
    const isEnd = time === END_OF_DAY;
    const date = new Date(zone ? 0 : instance.$d);
    if (zone || instance.$u) {
      date.setUTCFullYear(year, month, day);
      date.setUTCHours(...time);
    } else {
      setLocal(date, [year, month, day], time);
      // If the clock skips 23:59, the day ends just before the next one starts.
      if (isEnd && date.getHours() < 23) {
        date.setTime(date.setHours(0, 0, 0, 0) - 1);
      }
    }
    return zone
      ? atInstant(instance, instantOf(zone, +date, isEnd))
      : toNative(Utils.w(date, instance), instance.$C);
  };

  const atNative = (instance, year, month, day, time) =>
    atGregorian(
      instance,
      getCalendarSystem(instance.$C).convertToGregorian(
        year,
        month,
        day,
        instance.$H,
        instance.$m,
        instance.$s,
        instance.$ms,
      ),
      time,
    );

  const addDays = (instance, days, time) =>
    atGregorian(
      instance,
      {
        year: instance.$G_y,
        month: instance.$G_M,
        day: instance.$G_D + days,
      },
      time,
    );

  /** Same day in another month, or the last day of a shorter month. */
  const inMonth = (instance, year, month) => {
    const length = getCalendarSystem(instance.$C).daysInMonth(year, month);
    return atNative(instance, year, month, Math.min(instance.$D, length));
  };

  /** Position of a month in its year. They differ when month 0 is not the first. */
  const positionOf = (system, year, month) => {
    const months = system.monthsInYear(year);
    return (month - system.firstMonth + months) % months;
  };
  const monthAt = (system, year, position) =>
    (position + system.firstMonth) % system.monthsInYear(year);

  const addMonths = (instance, number) => {
    const system = getCalendarSystem(instance.$C);
    const { year, position } = system.normalizeMonth(
      instance.$y,
      positionOf(system, instance.$y, instance.$M) + Math.trunc(number),
    );
    return inMonth(instance, year, monthAt(system, year, position));
  };

  const inYear = (instance, year) => {
    checkYear(year);
    const lastMonth = getCalendarSystem(instance.$C).monthsInYear(year) - 1;
    return inMonth(instance, year, Math.min(instance.$M, lastMonth));
  };

  /** Like the `monthDiff` of Day.js, for years of any number of months. */
  const diffInUnit = (from, to, unit) => {
    if (from.$D < to.$D) return -diffInUnit(to, from, unit);
    let whole = to.$y - from.$y;
    if (unit === "month") {
      const system = getCalendarSystem(from.$C);
      whole =
        system.monthsBefore(to.$y) +
        positionOf(system, to.$y, to.$M) -
        system.monthsBefore(from.$y) -
        positionOf(system, from.$y, from.$M);
    }
    const anchor = from.add(whole, unit);
    const step = to - anchor < 0 ? -1 : 1;
    const next = from.add(whole + step, unit);
    return -(whole + (to - anchor) / Math.abs(next - anchor)) || 0;
  };

  Object.assign(calendarProto, {
    init() {
      proto.init.call(this);
      readNativeFields(this);
    },

    clone() {
      return toNative(Utils.w(this.$d, this), this.$C);
    },

    // Day.js takes a process that is at UTC (London in winter) for one without a
    // known offset, and is then an hour off near its clock changes.
    valueOf() {
      const { $d, $offset, $x } = this;
      return $x.$timezone && $x.$localOffset === 0
        ? $d - $offset * MS_PER_MINUTE
        : proto.valueOf.call(this);
    },

    $locale() {
      return {
        ...proto.$locale.call(this),
        ...getCalendarSystem(this.$C).localeOverride(
          this.$L,
          this.isValid() ? this.$y : undefined,
        ),
      };
    },

    locale(preset, object) {
      if (!preset) return this.$L;
      return toNative(toPlain(this).locale(preset, object), this.$C);
    },

    daysInMonth() {
      if (!this.isValid()) return NaN;
      return getCalendarSystem(this.$C).daysInMonth(this.$y, this.$M);
    },

    isLeapYear() {
      return this.isValid() && getCalendarSystem(this.$C).isLeapYear(this.$y);
    },

    startOf(units, startOf) {
      return change(this, () => {
        const isStart = Utils.u(startOf) || startOf;
        const time = isStart ? START_OF_DAY : END_OF_DAY;
        const system = getCalendarSystem(this.$C);
        const { $y, $M, $W } = this;
        const unit = Utils.p(units);
        const edgeOfMonth = (month) =>
          atNative(
            this,
            $y,
            month,
            isStart ? 1 : system.daysInMonth($y, month),
            time,
          );

        switch (unit) {
          case "year":
            return edgeOfMonth(
              monthAt(system, $y, isStart ? 0 : system.monthsInYear($y) - 1),
            );
          case "month":
            return edgeOfMonth($M);
          case "week": {
            const weekStart = this.$locale().weekStart || 0;
            const gap = ($W - weekStart + 7) % 7;
            return addDays(this, isStart ? -gap : 6 - gap, time);
          }
          case "day":
          case "date":
            return addDays(this, 0, time);
          case "hour":
          case "minute":
          case "second": {
            if (!this.$x.$timezone) {
              return toNative(toPlain(this).startOf(unit, isStart), this.$C);
            }
            const minutes = unit === "hour" ? this.$m : 0;
            const seconds = unit === "second" ? 0 : minutes * 60 + this.$s;
            const start = this - seconds * 1000 - this.$ms;
            return atInstant(
              this,
              isStart ? start : start + UNIT_LENGTHS[unit] - 1,
            );
          }
          default: {
            // Units of other plugins, which build on the units above.
            const result = proto.startOf.call(this, units, startOf);
            return isNative(result) ? result : toNative(result, this.$C);
          }
        }
      });
    },

    add(number, units) {
      return change(this, () => {
        const unit = Utils.p(units);
        switch (unit) {
          case "month":
            return addMonths(this, Number(number));
          case "year":
            return inYear(this, this.$y + Math.trunc(number));
          case "day":
            return addDays(this, Math.round(number));
          case "week":
            return addDays(this, Math.round(number * 7));
          case "hour":
          case "minute":
          case "second":
          case "millisecond":
            return this.$x.$timezone
              ? atInstant(this, +this + number * UNIT_LENGTHS[unit])
              : toNative(toPlain(this).add(number, unit), this.$C);
          default: {
            const result = proto.add.call(this, number, units);
            return isNative(result) ? result : toNative(result, this.$C);
          }
        }
      });
    },

    $set(units, value) {
      const unit = Utils.p(units);
      const { $y, $M, $W } = this;
      const number = Math.trunc(value);
      const result = change(this, () => {
        switch (unit) {
          case "year":
            return inYear(this, number);
          case "month": {
            const months = getCalendarSystem(this.$C).monthsInYear($y);
            return number >= 0 && number < months
              ? inMonth(this, $y, number)
              : addMonths(this, number - $M);
          }
          case "date":
            return atNative(this, $y, $M, number);
          case "day":
            return addDays(this, number - $W);
          case "hour":
            return addDays(this, 0, [number, this.$m, this.$s, this.$ms]);
          case "minute":
            return this.add(number - this.$m, unit);
          case "second":
            return this.add(number - this.$s, unit);
          case "millisecond":
            return this.add(number - this.$ms, unit);
          default:
            return toNative(toPlain(this).set(units, value), this.$C);
        }
      });
      // `$set` changes the object it is called on; `set` clones first.
      delete this.$u;
      delete this.$offset;
      return Object.assign(this, result);
    },

    diff(input, units, float) {
      const unit = Utils.p(units);
      if (unit !== "month" && unit !== "year") {
        return toPlain(this).diff(toPlain(input), units, float);
      }
      const that = toPlain(dayjsFactory(input)).toCalendarSystem(this.$C);
      if (!this.isValid() || !that.isValid()) return NaN;
      const result = diffInUnit(this, that, unit);
      return float ? result : Utils.a(result);
    },
  });

  INSTANT_METHODS.forEach((name) => {
    Object.defineProperty(calendarProto, name, {
      // A getter, because the plugin that adds the method may come later.
      get() {
        if (!proto[name]) return undefined;
        return (...args) => {
          const result = toPlain(this)[name](...args.map(toPlain));
          return dayjsFactory.isDayjs(result)
            ? toNative(result, this.$C)
            : result;
        };
      },
    });
  });

  /** Convert a Day.js instance to a calendar system (default: Gregorian). */
  proto.toCalendarSystem = function (calendar = GREGORY) {
    getCalendarSystem(calendar);
    const plain = Utils.w(this.$d, this);
    if (calendar !== GREGORY) return toNative(plain, calendar);
    plain.$C = GREGORY;
    return plain;
  };

  // The `isLeapYear` plugin of Day.js is optional, and replaces this if used.
  if (!proto.isLeapYear) {
    proto.isLeapYear = function () {
      return getCalendarSystem(GREGORY).isLeapYear(this.$y);
    };
  }

  /** Register a calendar system under a name. */
  dayjsFactory.registerCalendarSystem = (name, calendarSystem) => {
    if (calendarSystem.constructor.typeName !== "CalendarSystemBase") {
      throw new Error("Calendar system must extend CalendarSystemBase");
    }
    calendarSystems[name] = calendarSystem;
  };

  dayjsFactory.getRegisteredCalendarSystem = getCalendarSystem;

  const noDefaultCalendar = () => {
    throw new Error(
      "There is no default calendar system since version 3. " +
        "Call .toCalendarSystem(name) on the instance.",
    );
  };
  dayjsFactory.toCalendarSystem = noDefaultCalendar;
  dayjsFactory.toCalendarSystem.setDefault = noDefaultCalendar;

  // Same as the `updateLocale` plugin of Day.js, which takes precedence.
  // Changes a locale for the whole process; this plugin never calls it.
  if (!dayjsFactory.updateLocale) {
    dayjsFactory.updateLocale = (locale, customConfig) => {
      const localeConfig = dayjsFactory.Ls[locale];
      return localeConfig && Object.assign(localeConfig, customConfig);
    };
  }

  // Create a Day.js instance from a date in a calendar system.
  // The month is 1-based here (1 = first month), unlike `.month()`.
  dayjsFactory.fromCalendarSystem = (
    name,
    year,
    month,
    day,
    hour = 0,
    minute = 0,
    second = 0,
    millisecond = 0,
  ) => {
    // Text must become numbers first: "1403" + 1 is "14031".
    [year, month, day] = parseDate(year, month, day);
    const gregorian = getCalendarSystem(name).convertToGregorian(
      year,
      month - 1,
      day,
    );
    return dayjsFactory(
      setLocal(
        new Date(0),
        [gregorian.year, gregorian.month, gregorian.day],
        [hour, minute, second, millisecond],
      ),
    );
  };

  // Register the Gregorian calendar system by default
  dayjsFactory.registerCalendarSystem(GREGORY, new GregoryCalendarSystem());
};
