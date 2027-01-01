/**
 * Checks for values that come from callers. Without them a huge number makes a
 * search by year or month run for hours, and a fraction gives a wrong date.
 *
 * @license see LICENSE file included in the project
 * @author Calidy.com, Amir Moradi (https://calidy.com/)
 */

// `Date` covers 100 million days around 1970. In every calendar that is less
// than these numbers of years, months and days.
const LIMITS = { year: 3e5, month: 8e6, day: 2.2e8 };

const checkInteger = (name, value) => {
  if (!Number.isInteger(value) || Math.abs(value) > LIMITS[name]) {
    throw new RangeError(`Invalid ${name}: ${value}`);
  }
};

/** Throws a RangeError unless the year is an integer that a date can have. */
export function checkYear(year) {
  checkInteger("year", year);
}

/** Throws a RangeError unless all are integers that a date can have. */
export function checkDate(year, month, day) {
  checkYear(year);
  checkInteger("month", month);
  checkInteger("day", day);
}

/**
 * `[year, month, day]` as numbers. Text from a form or an URL is accepted if it
 * is a whole number in ASCII digits, such as "1403"; the rest must be numbers.
 */
export function parseDate(year, month, day) {
  const fields = [year, month, day].map((value) =>
    typeof value === "string" && /^[+-]?[0-9]+$/.test(value)
      ? Number(value)
      : value,
  );
  checkDate(...fields);
  return fields;
}

/** Throws a RangeError unless the 0-based month exists in a year of `months`. */
export function checkMonth(year, month, months) {
  checkDate(year, month, 1);
  if (month < 0 || month >= months) {
    throw new RangeError(
      `Invalid month: ${month}. The year ${year} has ${months}`,
    );
  }
}

/** Throws a RangeError for an invalid `Date`. */
export function checkValid(date) {
  if (Number.isNaN(date.getTime())) throw new RangeError("Invalid date");
  return date;
}

/** Returns a Gregorian `{ year, month, day }`, or throws if `Date` cannot hold it. */
export function checkGregorian(date) {
  checkValid(
    new Date(new Date(0).setUTCFullYear(date.year, date.month, date.day)),
  );
  return date;
}

/** Throws a RangeError for a Julian Day outside the range of `Date`. */
export function checkJulianDay(julianDay) {
  if (!(Math.abs(julianDay - 2440587.5) <= 1e8)) {
    throw new RangeError(`Invalid Julian Day: ${julianDay}`);
  }
}
