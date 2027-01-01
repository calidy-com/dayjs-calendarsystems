/**
 * Years of the Chinese and Korean (Dangi) calendars, read from `Intl`.
 *
 * These calendars follow the moon and the sun, so there is no rule to compute
 * them: month starts and leap months come from the ICU data of the runtime.
 *
 * @license see LICENSE file included in the project
 * @author Calidy.com, Amir Moradi (https://calidy.com/)
 */
import { gregorianToDay } from "./dayNumbers";

const MS_PER_DAY = 86400000;
const MAX_CACHED_YEARS = 400;
const FIRST_YEAR = 1;
const LAST_YEAR = 4000;

const formatters = {};
const yearsByCalendar = {};

const getFormatters = (calendar) => {
  if (!formatters[calendar]) {
    const format = (fields) =>
      new Intl.DateTimeFormat(`en-u-ca-${calendar}-nu-latn`, {
        timeZone: "UTC",
        ...fields,
      });
    const day = format({ day: "numeric" });
    if (day.resolvedOptions().calendar !== calendar) {
      throw new Error(`Intl has no '${calendar}' calendar in this runtime.`);
    }
    formatters[calendar] = { day, month: format({ month: "numeric" }) };
  }
  return formatters[calendar];
};

const read = (formatter, type, dayNumber) =>
  formatter
    .formatToParts(new Date((dayNumber + 0.5) * MS_PER_DAY))
    .find((part) => part.type === type).value;

/**
 * The months of a year: `[{ start, length, name, dayInIntl }]`, where `start` is a day
 * number and `name` is the month in ICU notation, such as "6" or "6bis" for a
 * leap month. `Intl` writes the name of the month for the day `dayInIntl`. The year is the
 * Gregorian year in which it starts.
 *
 * `correct(year, months)` can replace values of ICU.
 */
export function lunisolarYear(calendar, year, correct) {
  if (!Number.isInteger(year) || year < FIRST_YEAR || year > LAST_YEAR) {
    throw new RangeError(
      `Invalid year: ${year}. The '${calendar}' calendar has the years ${FIRST_YEAR} to ${LAST_YEAR}`
    );
  }
  const { day, month } = getFormatters(calendar);
  const key = correct ? `${calendar}, corrected` : calendar;
  if (!yearsByCalendar[key]) yearsByCalendar[key] = new Map();
  const years = yearsByCalendar[key];
  if (years.has(year)) return years.get(year);
  if (years.size >= MAX_CACHED_YEARS) years.clear();
  if (correct) {
    const corrected = correct(year, lunisolarYear(calendar, year));
    years.set(year, corrected);
    return corrected;
  }

  const startOfMonth = (n) => n - Number(read(day, "day", n)) + 1;
  // Months have 29 or 30 days, so day 31 is always in the next one.
  const nextMonth = (start) => startOfMonth(start + 30);

  // The year starts between 20 January and 21 February, in the second or third
  // month from here. ICU was checked to agree for all supported years.
  let start = startOfMonth(gregorianToDay(year, 0, 19));
  for (let i = 0; i < 3 && read(month, "month", start) !== "1"; i += 1) {
    start = nextMonth(start);
  }

  const months = [];
  let name = read(month, "month", start);
  while (months.length < 13 && (name !== "1" || months.length === 0)) {
    const next = nextMonth(start);
    months.push({ start, length: next - start, name, dayInIntl: start });
    start = next;
    name = read(month, "month", start);
  }
  if (months[0].name !== "1" || name !== "1" || months.length < 12) {
    throw new Error(`Intl gives no valid '${calendar}' year ${year}`);
  }

  years.set(year, months);
  return months;
}
