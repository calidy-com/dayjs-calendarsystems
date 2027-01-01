/**
 * The days of a month and the months of a year, for date pickers.
 *
 * @license see LICENSE file included in the project
 * @author Calidy.com, Amir Moradi (https://calidy.com/)
 */
import { systemOf } from "../calendarUtils/shownDate";
import { getWeekInfo } from "./weeks";

const DAYS = [0, 1, 2, 3, 4, 5, 6];

/**
 * The weeks of the month of a date, in its calendar, with the days of the months
 * before and after that fill the first and the last week.
 *
 * `options`:
 * - `firstDay`: the day on which weeks start, 0 = Sunday, or
 * - `locale`: a region whose weeks it follows, such as "fa-IR". One of them is required.
 * - `weeks`: a fixed number of weeks, such as 6 for a picker that keeps its height.
 */
export function getMonthGrid(date, { firstDay, locale, weeks } = {}) {
  if (firstDay === undefined && locale === undefined) {
    throw new TypeError(
      "Pass firstDay (0 = Sunday) or locale: weeks do not start on the same day everywhere",
    );
  }
  const start = firstDay ?? getWeekInfo(locale).firstDay;
  if (!DAYS.includes(start)) {
    throw new RangeError(`firstDay must be 0 to 6: ${start}`);
  }
  const first = date.startOf("month");
  if (!first.isValid()) throw new RangeError("Invalid date");
  const before = (first.day() - start + 7) % 7;
  const length = date.endOf("month").diff(first, "day") + 1;
  const count = weeks ?? Math.ceil((before + length) / 7);
  return Array.from({ length: count }, (_, week) =>
    DAYS.map((weekday) => {
      const offset = week * 7 + weekday - before;
      const day = first.add(offset, "day");
      return {
        date: day,
        year: day.year(),
        month: day.month(),
        day: day.date(),
        isInMonth: offset >= 0 && offset < length,
      };
    }),
  );
}

/** The months of the year of a date, in their order, in its calendar. */
export function getYearMonths(date, { locale = "en" } = {}) {
  const system = systemOf(date);
  const first = date.startOf("year");
  if (!first.isValid()) throw new RangeError("Invalid date");
  const { months } = system.localeOverride(locale, first.year());
  return Array.from({ length: system.monthsInYear(first.year()) }, (_, i) => {
    const start = first.add(i, "month");
    return {
      date: start,
      month: start.month(),
      name: months[start.month()],
      days: start.daysInMonth(),
    };
  });
}
