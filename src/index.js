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
 * Milliseconds that a time zone is ahead of UTC at an instant. They are exact for
 * the local mean times of before the 20th century too, which have seconds.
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
  return Date.parse(`${zoneFormatters[timeZone].format(second)} UTC`) - second;
};

/**
 * The instant at which a clock in the zone shows a time, given as `Date.UTC()` of
 * its fields. Like `Date`, it takes the first of two, and moves a time that the
 * clock skips forward; the end of a day moves back, to stay on the day.
 */
const instantOf = (timeZone, wallClock, isEnd) => {
  const first = wallClock - offsetAt(timeZone, wallClock - MS_PER_DAY);
  const after = offsetAt(timeZone, first);
  const second = wallClock - after;
  return isEnd || offsetAt(timeZone, second) === after ? second : first;
};

/** `Date.UTC()` of the local fields of a `Date`. */
const toWallClock = (date) =>
  new Date(0).setUTCFullYear(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  ) +
  ((date.getHours() * 60 + date.getMinutes()) * 60 + date.getSeconds()) * 1000 +
  date.getMilliseconds();

/** The local `Date` that shows a time, or a later one if the clock skips it. */
const fromWallClock = (wallClock) => {
  const utc = new Date(wallClock);
  return setLocal(
    new Date(0),
    [utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate()],
    [
      utc.getUTCHours(),
      utc.getUTCMinutes(),
      utc.getUTCSeconds(),
      utc.getUTCMilliseconds(),
    ],
  );
};

/** Offset of the process, in minutes behind UTC, as Day.js rounds it. */
const processOffsetAt = (instant) =>
  Math.round(new Date(instant).getTimezoneOffset() / 15) * 15;

/**
 * The instant of a Day.js object in a named zone.
 *
 * Its `valueOf()` is wrong near clock changes of the zone in which the process
 * runs, and for offsets with seconds: Day.js keeps the time of the zone in a
 * local `Date`, next to an offset. So this looks for the instant from which
 * Day.js makes this very object.
 *
 * `hasExactOffsets`: since Day.js 1.11.22, the offset is that of the zone. Before,
 * it is in whole minutes, and off by the clock change of the process.
 */
const instantOfZoned = ({ $d, $ms, $offset, $x }, hasExactOffsets) => {
  const { $timezone, $localOffset } = $x;
  if ($offset === undefined) return +$d; // in UTC mode
  if ($localOffset !== undefined) {
    // Made by `dayjs.tz(text, zone)`, and not moved over a clock change since.
    const instant = $d - ($offset + $localOffset) * MS_PER_MINUTE;
    if (processOffsetAt(instant) === $localOffset) return instant;
  }
  const isSource = (instant) => {
    const offset = hasExactOffsets
      ? offsetAt($timezone, instant) / MS_PER_MINUTE
      : -processOffsetAt(instant) -
        Math.round((instant - ($d - $ms)) / MS_PER_MINUTE);
    // Day.js takes offsets up to 16 for hours, and can be a second off before 1970.
    const stored = Math.abs(offset) <= 16 ? offset * 60 : offset;
    return Math.abs(stored - $offset) <= 1;
  };
  const instantsAt = (wallClock) =>
    [-MS_PER_DAY, MS_PER_DAY]
      .map((day) => wallClock - offsetAt($timezone, wallClock + day))
      .filter(
        (instant) => instant + offsetAt($timezone, instant) === wallClock,
      );
  const shown = toWallClock($d);
  const possible = instantsAt(shown);
  let source = possible.find(isSource);
  if (source === undefined) {
    // If the process skips a time, its `Date` shows a later one.
    const before = new Date($d - MS_PER_DAY);
    const skipped = +$d + toWallClock(before) - before;
    if (skipped !== shown && +fromWallClock(skipped) === +$d) {
      source = instantsAt(skipped).find(isSource);
    }
  }
  if (source !== undefined) return source;
  // Day.js moved the object since, and kept its offset.
  const instant = shown - $offset * MS_PER_MINUTE;
  return (
    possible.find((other) => Math.abs(other - instant) < 8 * MS_PER_MINUTE) ??
    instant
  );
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
    // A local `Date` cannot show every time of another zone, see `readZone()`.
    if (value.$x.$timezone) {
      Object.defineProperty(plain, "valueOf", { value: () => value.$instant });
    }
    return plain;
  };

  let hasExactOffsets;
  /** Whether this version of Day.js keeps the 44.5 minutes of Monrovia in 1970. */
  const keepsExactOffsets = () => {
    hasExactOffsets ??= dayjsFactory(0).tz("Africa/Monrovia").$offset % 1 !== 0;
    return hasExactOffsets;
  };

  /**
   * Sets the time of an instance in a named zone from its instant, and returns it
   * as `Date.UTC()` of its fields. `$instant` is what counts from here on.
   */
  const readZone = (instance) => {
    const { $x } = instance;
    const instant =
      instance.$instant ?? instantOfZoned(instance, keepsExactOffsets());
    const offset = offsetAt($x.$timezone, instant);
    const date = new Date(instant + offset);
    instance.$instant = instant;
    instance.$y = date.getUTCFullYear();
    instance.$M = date.getUTCMonth();
    instance.$D = date.getUTCDate();
    instance.$W = date.getUTCDay();
    instance.$H = date.getUTCHours();
    instance.$m = date.getUTCMinutes();
    instance.$s = date.getUTCSeconds();
    instance.$ms = date.getUTCMilliseconds();
    // What Day.js needs to show the same time.
    instance.$u = !offset;
    instance.$offset = offset ? Math.round(offset / MS_PER_MINUTE) : undefined;
    instance.$d = offset ? fromWallClock(+date) : date;
    instance.$x = { ...$x, $localOffset: undefined };
    if (offset) {
      const localOffset =
        (instance.$d - instant) / MS_PER_MINUTE - instance.$offset;
      if (localOffset !== instance.$d.getTimezoneOffset()) {
        instance.$x.$localOffset = localOffset;
      }
    }
    return +date;
  };

  /** Replaces the Gregorian fields that Day.js read from `$d` by native ones. */
  const readNativeFields = (instance) => {
    const isZoned = Boolean(instance.$x.$timezone);
    if (Number.isNaN(instance.$d.getTime())) {
      if (isZoned) instance.$instant = NaN;
      return;
    }
    let localDate = instance.$d;
    if (isZoned || instance.$u) {
      // Calendar systems read local fields.
      localDate = fromWallClock(isZoned ? readZone(instance) : +localDate);
      const { $y, $M, $D } = instance;
      // The time can be missing in the zone of the process. The date matters more.
      if (localDate.getDate() !== $D) localDate.setFullYear($y, $M, $D);
    }
    instance.$G_y = instance.$y;
    instance.$G_M = instance.$M;
    instance.$G_D = instance.$D;
    const native = getCalendarSystem(instance.$C).convertFromGregorian(
      localDate,
    );
    instance.$y = native.year;
    instance.$M = native.month;
    instance.$D = native.day;
  };

  /** A plain Day.js object in a calendar, at `instant` if it is in a named zone. */
  const toNative = (plain, calendar, instant) => {
    const instance = Object.assign(Object.create(calendarProto), plain);
    instance.$C = calendar;
    instance.$instant = instant;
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
    const date = new Date(instant);
    return toNative(Utils.w(date, instance), instance.$C, +date);
  };

  /**
   * `instance` moved to another time of the clock in its zone, close to its own. If
   * the clock shows that time twice, its offset stays the same.
   */
  const atWallClock = (instance, wallClock, isEnd) => {
    const zone = instance.$x.$timezone;
    const offset = offsetAt(zone, +instance);
    const instant = wallClock - offset;
    return atInstant(
      instance,
      offsetAt(zone, instant) === offset
        ? instant
        : instantOf(zone, wallClock, isEnd),
    );
  };

  /** `Date.UTC()` of the Gregorian fields of `instance`. */
  const wallClockOf = ({ $d, $u, $x, $instant }) => {
    if ($x.$timezone) return $instant + offsetAt($x.$timezone, $instant);
    return $u ? +$d : toWallClock($d);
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

  /** Sets the minute, second or millisecond, `number` units away from now. */
  const moveClock = (instance, number, unit) => {
    const distance = number * UNIT_LENGTHS[unit];
    if (instance.$x.$timezone) {
      return atWallClock(instance, wallClockOf(instance) + distance);
    }
    const result = instance.add(number, unit);
    // If the clock changed in between, by 30 minutes for example, `Date` knows.
    const wallClock = wallClockOf(instance) + distance;
    return wallClockOf(result) === wallClock
      ? result
      : toNative(Utils.w(fromWallClock(wallClock), instance), instance.$C);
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
      this.$instant = undefined;
      readNativeFields(this);
    },

    clone() {
      return toNative(Utils.w(this.$d, this), this.$C, this.$instant);
    },

    valueOf() {
      return this.$x.$timezone ? this.$instant : proto.valueOf.call(this);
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
      const plain = toPlain(this).locale(preset, object);
      return toNative(plain, this.$C, this.$instant);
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
            const length = UNIT_LENGTHS[unit];
            const start = Math.floor(wallClockOf(this) / length) * length;
            return atWallClock(
              this,
              isStart ? start : start + length - 1,
              !isStart,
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
            return moveClock(this, number - this.$m, unit);
          case "second":
            return moveClock(this, number - this.$s, unit);
          case "millisecond":
            return moveClock(this, number - this.$ms, unit);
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
          const [value, keepLocalTime] = args;
          const isNewOffset = name === "utcOffset" && value !== undefined;
          // From another offset than that of the process, Day.js shows a wrong time.
          const plain =
            isNewOffset && !keepLocalTime
              ? dayjsFactory(+this, { locale: this.$L })
              : toPlain(this);
          const result = plain[name](...args.map(toPlain));
          if (!dayjsFactory.isDayjs(result)) return result;
          if (result === plain) return this; // not an offset
          if (isNewOffset) result.$x = { ...result.$x, $timezone: undefined };
          if (name !== "tz" || !this.isValid()) {
            return toNative(result, this.$C);
          }
          // Only the zone is needed from Day.js, which can be an hour off.
          const instant = keepLocalTime
            ? instantOf(result.$x.$timezone, wallClockOf(this))
            : +this;
          return toNative(result, this.$C, instant);
        };
      },
    });
  });

  /** Convert a Day.js instance to a calendar system (default: Gregorian). */
  proto.toCalendarSystem = function (calendar = GREGORY) {
    getCalendarSystem(calendar);
    const plain = isNative(this) ? toPlain(this) : Utils.w(this.$d, this);
    if (calendar !== GREGORY) return toNative(plain, calendar, this.$instant);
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
