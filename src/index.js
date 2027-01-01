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
 * clock skips forward. The end of a unit is the last of two, and moves back, so that
 * it is never before a time of that unit, and stays in it.
 */
const instantOf = (timeZone, wallClock, isEnd) => {
  if (isEnd) {
    const last = wallClock - offsetAt(timeZone, wallClock + MS_PER_DAY);
    if (last + offsetAt(timeZone, last) === wallClock) return last;
  }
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
 * The instant from which Day.js made an object in a named zone, if it was not moved
 * over a clock change since.
 *
 * Its `valueOf()` is wrong near clock changes of the zone in which the process
 * runs, and for offsets with seconds: Day.js keeps the time of the zone in a
 * local `Date`, next to an offset.
 *
 * `hasExactOffsets`: since Day.js 1.11.22, the offset is that of the zone. Before,
 * it is in whole minutes, and off by the clock change of the process.
 */
const sourceOf = ({ $d, $ms, $offset, $x }, hasExactOffsets) => {
  const { $timezone, $localOffset } = $x;
  /** Whether Day.js gives the offset of this object to an instant. */
  const isSource = (instant, localDate, isExact = hasExactOffsets) => {
    const offset = isExact
      ? offsetAt($timezone, instant) / MS_PER_MINUTE
      : -processOffsetAt(instant) -
        Math.round((instant - (localDate - $ms)) / MS_PER_MINUTE);
    // Day.js takes offsets up to 16 for hours, and older versions round them.
    const isHours = Math.abs(offset) <= 16;
    const isRounded = isExact && !hasExactOffsets;
    const difference = offset * (isHours ? 60 : 1) - ($offset ?? 0);
    return Math.abs(difference) <= (isRounded ? (isHours ? 29 : 8) : 1);
  };
  if ($offset === undefined) {
    // In UTC mode, for an offset of 0.
    const wallClock = +$d + offsetAt($timezone, +$d);
    return isSource(+$d, fromWallClock(wallClock)) ? +$d : undefined;
  }
  if ($localOffset !== undefined) {
    // Made by `dayjs.tz(text, zone)`.
    const instant = $d - ($offset + $localOffset) * MS_PER_MINUTE;
    if (
      processOffsetAt(instant) === $localOffset &&
      isSource(instant, $d, true)
    ) {
      return instant;
    }
  }
  const sourceAt = (wallClock, isExact) =>
    [-MS_PER_DAY, MS_PER_DAY]
      .map((day) => wallClock - offsetAt($timezone, wallClock + day))
      .find(
        (instant) =>
          instant + offsetAt($timezone, instant) === wallClock &&
          isSource(instant, $d, isExact),
      );
  const shown = toWallClock($d);
  // If the process skips a time, its `Date` shows a later one.
  const before = new Date($d - MS_PER_DAY);
  const skipped = +$d + toWallClock(before) - before;
  return (
    sourceAt(shown) ??
    (skipped !== shown && +fromWallClock(skipped) === +$d
      ? sourceAt(skipped)
      : undefined) ??
    // Moved over a clock change of the process only.
    sourceAt(shown, true)
  );
};

// Methods of Day.js and its plugins that work on the instant, not on calendar
// fields. They run on the Gregorian equivalent and the calendar is put back.
const RELATIVE_METHODS = ["from", "to", "fromNow", "toNow"];
const INSTANT_METHODS = [
  "utc",
  "local",
  "tz",
  "utcOffset",
  ...RELATIVE_METHODS,
];

// Methods of plugins about the Gregorian date. Without an argument, they return it.
const GREGORIAN_GETTERS = [
  "isToday",
  "isTomorrow",
  "isYesterday",
  "isoWeek",
  "isoWeekYear",
  "isoWeeksInYear",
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

  /** A copy of a plain Day.js object that shows the same time. */
  const copy = (plain) => {
    const same = Utils.w(plain.$d, plain);
    const { $offset, $x, $y, $M, $D, $H, $m, $s, $ms } = plain;
    if ($offset === undefined || ($H === same.$H && $m === same.$m))
      return same;
    // `utcOffset(n, true)` of an object in UTC mode, and `startOf()` of older versions,
    // leave a `Date` that does not belong to the time shown. Clones show another time.
    const wallClock =
      new Date(0).setUTCFullYear($y, $M, $D) +
      (($H * 60 + $m) * 60 + $s) * 1000 +
      $ms;
    const date = fromWallClock(wallClock);
    const $localOffset = (date - plain) / MS_PER_MINUTE - $offset;
    const shown = Utils.w(date, {
      ...plain,
      $u: false,
      $x: { ...$x, $localOffset },
    });
    return Object.assign(shown, { $H, $m, $s, $ms });
  };

  /** The same time, zone and locale as a plain Day.js object. */
  const toPlain = (value) => {
    if (!isNative(value)) return value;
    const plain = Utils.w(value.$d, value);
    if (!value.isValid()) return plain;
    // A local `Date` cannot show every time of another zone, see `readZone()`.
    const { $G_y, $G_M, $G_D, $W, $H, $m, $s, $ms, $instant } = value;
    Object.assign(plain, {
      $y: $G_y,
      $M: $G_M,
      $D: $G_D,
      $W,
      $H,
      $m,
      $s,
      $ms,
    });
    if ($instant !== undefined) {
      Object.defineProperties(plain, {
        $instant: { value: $instant },
        valueOf: { value: () => $instant },
      });
    }
    return plain;
  };

  /**
   * `value` for the methods of Day.js that measure the time between two objects. They
   * clone them first, and a clone of `toPlain()` can have another instant.
   */
  const toComparable = (value) => {
    const plain = toPlain(value);
    return isNative(value) &&
      value.$instant !== undefined &&
      proto.valueOf.call(plain) !== value.$instant
      ? dayjsFactory(value.$instant, { locale: value.$L })
      : plain;
  };

  let hasExactOffsets;
  /** Whether this version of Day.js keeps the 44.5 minutes of Monrovia in 1970. */
  const keepsExactOffsets = () => {
    hasExactOffsets ??= dayjsFactory(0).tz("Africa/Monrovia").$offset % 1 !== 0;
    return hasExactOffsets;
  };

  /**
   * Sets the time of an instance in a named zone from `$instant`, and returns it as
   * `Date.UTC()` of its fields.
   */
  const readZone = (instance) => {
    const { $instant: instant, $x } = instance;
    const offset = offsetAt($x.$timezone, instant);
    const date = new Date(instant + offset);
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
    let localDate = instance.$d;
    if (Number.isNaN(localDate.getTime())) return;
    const hasInstant = instance.$instant !== undefined;
    if (hasInstant || instance.$u) {
      // Calendar systems read local fields.
      localDate = fromWallClock(hasInstant ? readZone(instance) : +localDate);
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
    // The Gregorian calendar, under a name of the caller, returns the date that it gets.
    if (native instanceof Date) return;
    instance.$y = native.year;
    instance.$M = native.month;
    instance.$D = native.day;
  };

  /**
   * A plain Day.js object in a calendar. It shows the time that Day.js shows, and
   * has its `valueOf()`. In a named zone, `instant` replaces both.
   */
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
      if (instance.isValid()) return calculate(settle(instance));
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
   * `instance` as a start for arithmetic. In a named zone, Day.js can show or report
   * a wrong time, so this takes the instant from which Day.js made the object.
   *
   * Without such an instant, the object went through arithmetic of Day.js, which
   * keeps the offset when clocks change. Then the time that it shows counts, and its
   * `valueOf()` for hours and shorter units.
   */
  const settle = (instance) => {
    if (!instance.$x.$timezone || instance.$instant !== undefined) {
      return instance;
    }
    const source = sourceOf(instance, keepsExactOffsets());
    return source === undefined ? instance : atInstant(instance, source);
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
    if ($instant !== undefined)
      return $instant + offsetAt($x.$timezone, $instant);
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

  const atNative = (instance, year, month, day, time) => {
    const { $C, $y, $M, $D, $G_y, $G_M, $G_D, $H, $m, $s, $ms } = instance;
    // Two days on Earth can have the same date on Mars. This keeps the one it has.
    const isSame = !time && year === $y && month === $M && day === $D;
    return atGregorian(
      instance,
      isSame
        ? { year: $G_y, month: $G_M, day: $G_D }
        : getCalendarSystem($C).convertToGregorian(
            year,
            month,
            day,
            $H,
            $m,
            $s,
            $ms,
          ),
      time,
    );
  };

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
      return toNative(toPlain(this), this.$C, this.$instant);
    },

    toDate(type) {
      return toPlain(this).toDate(type);
    },

    valueOf() {
      return this.$instant ?? proto.valueOf.call(this);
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
      const plain = toPlain(this);
      plain.$L = plain.locale(preset, object).$L;
      return toNative(plain, this.$C, this.$instant);
    },

    getCalendarSystem() {
      return getCalendarSystem(this.$C);
    },

    daysInMonth() {
      if (!this.isValid()) return NaN;
      return getCalendarSystem(this.$C).daysInMonth(this.$y, this.$M);
    },

    isLeapYear() {
      return this.isValid() && getCalendarSystem(this.$C).isLeapYear(this.$y);
    },

    startOf(units, startOf) {
      // `isSame(date)` and other comparisons without a unit come here too.
      if (["", "millisecond"].includes(Utils.p(units))) return this.clone();
      return change(this, (date) => {
        const isStart = Utils.u(startOf) || startOf;
        const time = isStart ? START_OF_DAY : END_OF_DAY;
        const system = getCalendarSystem(date.$C);
        const { $y, $M, $W } = date;
        const unit = Utils.p(units);
        const edgeOfMonth = (month) => {
          if (isStart) return atNative(date, $y, month, 1, time);
          // The last day on Earth, which is not the first one of its sol on Mars.
          const next = system.normalizeMonth(
            $y,
            positionOf(system, $y, month) + 1,
          );
          const {
            year,
            month: nextMonth,
            day,
          } = system.convertToGregorian(
            next.year,
            monthAt(system, next.year, next.position),
            1,
          );
          return atGregorian(
            date,
            { year, month: nextMonth, day: day - 1 },
            time,
          );
        };

        switch (unit) {
          case "year":
            return edgeOfMonth(
              monthAt(system, $y, isStart ? 0 : system.monthsInYear($y) - 1),
            );
          case "month":
            return edgeOfMonth($M);
          case "week":
          case "isoweek": {
            // The plugin isoWeek sets the date, which is not exact where two days have the same
            // one, as on Mars. Without the plugin the unit is unknown.
            const isIso = unit === "isoweek";
            if (isIso && !date.isoWeekday) return this.clone();
            const weekStart = isIso ? 1 : date.$locale().weekStart || 0;
            const gap = ($W - weekStart + 7) % 7;
            return addDays(date, isStart ? -gap : 6 - gap, time);
          }
          case "day":
          case "date":
            return addDays(date, 0, time);
          case "hour":
          case "minute":
          case "second": {
            if (!date.$x.$timezone) {
              return toNative(toPlain(date).startOf(unit, isStart), date.$C);
            }
            const length = UNIT_LENGTHS[unit];
            const start = Math.floor(wallClockOf(date) / length) * length;
            return atWallClock(
              date,
              isStart ? start : start + length - 1,
              !isStart,
            );
          }
          default: {
            // Units of other plugins, which build on the units above. The `timezone`
            // plugin would read the date as Gregorian, so they run without the zone.
            const zone = date.$x.$timezone;
            const unzoned = zone
              ? toNative(
                  Utils.w(new Date(wallClockOf(date)), {
                    $L: date.$L,
                    $u: true,
                  }),
                  date.$C,
                )
              : date;
            const result = proto.startOf.call(unzoned, units, startOf);
            if (+result === +unzoned) return this.clone(); // also for unknown units
            return zone
              ? atInstant(date, instantOf(zone, +result, !isStart))
              : result;
          }
        }
      });
    },

    add(number, units) {
      return change(this, (date) => {
        const unit = Utils.p(units);
        switch (unit) {
          case "month":
            return addMonths(date, Number(number));
          case "year":
            return inYear(date, date.$y + Math.trunc(number));
          case "day":
            return addDays(date, Math.round(number));
          case "week":
            return addDays(date, Math.round(number * 7));
          case "hour":
          case "minute":
          case "second":
          case "millisecond":
            return date.$x.$timezone
              ? atInstant(date, +date + number * UNIT_LENGTHS[unit])
              : toNative(toPlain(date).add(number, unit), date.$C);
          default: {
            const result = proto.add.call(date, number, units);
            if (isNative(result)) return result;
            // Day.js takes any other unit for milliseconds.
            return date.$x.$timezone
              ? atInstant(date, +date + Number(number))
              : toNative(result, date.$C);
          }
        }
      });
    },

    $set(units, value) {
      const unit = Utils.p(units);
      const number = Math.trunc(value);
      const result = change(this, (date) => {
        const { $y, $M, $W } = date;
        switch (unit) {
          case "year":
            return inYear(date, number);
          case "month": {
            const months = getCalendarSystem(date.$C).monthsInYear($y);
            return number >= 0 && number < months
              ? inMonth(date, $y, number)
              : addMonths(date, number - $M);
          }
          case "date":
            return atNative(date, $y, $M, number);
          case "day":
            return addDays(date, number - $W);
          case "hour":
            return addDays(date, 0, [number, date.$m, date.$s, date.$ms]);
          case "minute":
            return moveClock(date, number - date.$m, unit);
          case "second":
            return moveClock(date, number - date.$s, unit);
          case "millisecond":
            return moveClock(date, number - date.$ms, unit);
          default:
            return this.clone(); // as in Day.js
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
        return toComparable(this).diff(toComparable(input), units, float);
      }
      const that = toPlain(dayjsFactory(input)).toCalendarSystem(this.$C);
      if (!this.isValid() || !that.isValid()) return NaN;
      const [from, to] = [this, that].map((date) => {
        const start = settle(date);
        return start.$x.$timezone ? atInstant(start, +start) : start;
      });
      const result = diffInUnit(from, to, unit);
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
              : (RELATIVE_METHODS.includes(name) ? toComparable : toPlain)(
                  this,
                );
          const result = plain[name](...args.map(toComparable));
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

  // These mean the Gregorian date, also of an object with a calendar.
  GREGORIAN_GETTERS.forEach((name) => {
    Object.defineProperty(calendarProto, name, {
      get() {
        if (!proto[name]) return undefined;
        return (...args) =>
          args[0] === undefined
            ? toPlain(this)[name]()
            : proto[name].apply(this, args);
      },
    });
  });

  /** Convert a Day.js instance to a calendar system (default: Gregorian). */
  proto.toCalendarSystem = function (calendar = GREGORY) {
    getCalendarSystem(calendar);
    const plain = isNative(this) ? toPlain(this) : copy(this);
    if (calendar !== GREGORY) return toNative(plain, calendar, this.$instant);
    plain.$C = GREGORY;
    return plain;
  };

  /** The calendar system of an instance. */
  proto.getCalendarSystem = () => getCalendarSystem(GREGORY);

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
