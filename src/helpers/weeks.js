/**
 * The first day of the week and the weekend by region, from CLDR.
 *
 * @license see LICENSE file included in the project
 * @author Calidy.com, Amir Moradi (https://calidy.com/)
 */
import { FIRST_DAYS, WEEKENDS } from "../calendarUtils/weekTable";

/** The key of a table in which a region is listed. */
const findKey = (table, region) =>
  Object.keys(table).find((key) => table[key].split(" ").includes(region));

/** From the table of this package: Firefox has `getWeekInfo()` only since version 153. */
const getBundledWeekInfo = (locale) => {
  const { region } = new Intl.Locale(locale).maximize();
  const [firstDay] = findKey(FIRST_DAYS, region) ?? "1";
  const weekend = [...(findKey(WEEKENDS, region) ?? "60")].map(Number);
  return { firstDay: Number(firstDay), weekend };
};

/**
 * `{ firstDay, weekend }` of a region, such as "fa-IR". Days count from 0 = Sunday, as in
 * `.day()`. A language without a region stands for its most likely one.
 */
export function getWeekInfo(locale) {
  const tag = new Intl.Locale(locale);
  const info = tag.getWeekInfo?.() ?? tag.weekInfo;
  if (!info) return getBundledWeekInfo(locale);
  // `Intl` counts from 1 = Monday to 7 = Sunday.
  return {
    firstDay: info.firstDay % 7,
    weekend: info.weekend.map((day) => day % 7),
  };
}

const daysSince = (date, firstDay) => (date.day() - firstDay + 7) % 7;

/** Start of the week of a date, as weeks start in the region. */
export function startOfWeek(date, locale) {
  const { firstDay } = getWeekInfo(locale);
  return date.subtract(daysSince(date, firstDay), "day").startOf("day");
}

/** Last millisecond of the week of a date, as weeks start in the region. */
export function endOfWeek(date, locale) {
  const { firstDay } = getWeekInfo(locale);
  return date.add(6 - daysSince(date, firstDay), "day").endOf("day");
}

/** Whether a date is on the weekend of the region. */
export function isWeekend(date, locale) {
  return getWeekInfo(locale).weekend.includes(date.day());
}
