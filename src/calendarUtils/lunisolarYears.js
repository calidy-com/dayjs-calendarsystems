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
 * The months of a year: `[{ start, length, name }]`, where `start` is a day
 * number and `name` is the month in ICU notation, such as "6" or "6bis" for a
 * leap month. The year is the Gregorian year in which it starts.
 */
export function lunisolarYear(calendar, year) {
  const { day, month } = getFormatters(calendar);
  if (!yearsByCalendar[calendar]) yearsByCalendar[calendar] = new Map();
  const years = yearsByCalendar[calendar];
  if (years.has(year)) return years.get(year);

  const startOfMonth = (n) => n - Number(read(day, "day", n)) + 1;
  // Months have 29 or 30 days, so day 31 is always in the next one.
  const nextMonth = (start) => startOfMonth(start + 30);

  // The year starts between 20 January and 21 February.
  let start = startOfMonth(gregorianToDay(year, 0, 19));
  if (Number.isNaN(start)) throw new RangeError(`Invalid year: ${year}`);
  while (read(month, "month", start) !== "1") start = nextMonth(start);

  const months = [];
  let name = "1";
  do {
    const next = nextMonth(start);
    months.push({ start, length: next - start, name });
    start = next;
    name = read(month, "month", start);
  } while (name !== "1");

  if (years.size >= MAX_CACHED_YEARS) years.clear();
  years.set(year, months);
  return months;
}
