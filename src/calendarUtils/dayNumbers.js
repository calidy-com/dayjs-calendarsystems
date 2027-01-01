/**
 * Whole-day arithmetic shared by the calendar systems.
 *
 * A "day number" is the number of days since 1970-01-01 in the proleptic
 * Gregorian calendar. Converting through integers keeps the time of day, the
 * time zone and floating-point Julian days out of calendar conversions.
 *
 * @license see LICENSE file included in the project
 * @author Calidy.com, Amir Moradi (https://calidy.com/)
 */

import { checkDate } from "./guards";

const MS_PER_DAY = 86400000;

/** Julian Day of 1970-01-01T00:00. */
const UNIX_EPOCH_JD = 2440587.5;

/** `Date` reaches this many days before and after 1970. */
const MAX_DAY = 1e8;

/**
 * Throws for a day that no `Date` can hold. It also bounds the searches below,
 * which would run for a very long time.
 */
const checkRange = (dayNumber) => {
  if (!(Math.abs(dayNumber) <= MAX_DAY)) {
    throw new RangeError("Date outside the range of JavaScript dates");
  }
  return dayNumber;
};

/** Day number of a Gregorian date. The month is 0-based; days may overflow. */
export function gregorianToDay(year, month, day) {
  // Not Date.UTC(): it reads the years 0–99 as 1900–1999.
  return new Date(0).setUTCFullYear(year, month, day) / MS_PER_DAY;
}

/** Day number of 1 January, also for a year that `Date` does not hold completely. */
export function gregorianYearStart(year) {
  const before = year - 1;
  const leapDays =
    Math.floor(before / 4) - Math.floor(before / 100) + Math.floor(before / 400);
  return 365 * (year - 1970) + leapDays - 477; // leap days before 1970
}

/** Gregorian `{ year, month, day }` of a day number, with a 0-based month. */
export function dayToGregorian(dayNumber) {
  const date = new Date(checkRange(dayNumber) * MS_PER_DAY);
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth(),
    day: date.getUTCDate(),
  };
}

/** Julian Day of a wall-clock time on a day number. */
export function dayToJulian(dayNumber, hour = 0, minute = 0, second = 0) {
  return (
    UNIX_EPOCH_JD + dayNumber + (second + 60 * (minute + 60 * hour)) / 86400
  );
}

/** Day number of the civil day that contains a Julian Day. */
export function julianToDay(julianDay) {
  return Math.floor(julianDay - UNIX_EPOCH_JD);
}

/**
 * Day number of a native date.
 *
 * `rules` describes a calendar whose year starts with month 0:
 * - `yearStart(year)`: day number of the first day of the year;
 * - `monthLength(year, month)`: days in a 0-based month;
 * - `months`: months per year.
 *
 * Months and days may overflow in both directions, as in `new Date()`. Day 0 is
 * the last day of the previous month, which is what `endOf("month")` asks for.
 */
export function nativeToDay(rules, year, month, day) {
  checkDate(year, month, day);
  const nativeYear = year + Math.floor(month / rules.months);
  const nativeMonth = month - (nativeYear - year) * rules.months;
  let result = rules.yearStart(nativeYear) + day - 1;
  for (let m = 0; m < nativeMonth; m += 1) {
    result += rules.monthLength(nativeYear, m);
  }
  return checkRange(result);
}

/** Native `{ year, month, day }` of a day number, with a 0-based month. */
export function dayToNative(rules, dayNumber) {
  checkRange(dayNumber);
  let year = Math.floor((dayNumber - rules.yearStart(1)) / rules.meanYear) + 1;
  while (rules.yearStart(year) > dayNumber) year -= 1;
  while (rules.yearStart(year + 1) <= dayNumber) year += 1;
  let day = dayNumber - rules.yearStart(year) + 1;
  let month = 0;
  while (day > rules.monthLength(year, month)) {
    day -= rules.monthLength(year, month);
    month += 1;
  }
  return { year, month, day };
}
