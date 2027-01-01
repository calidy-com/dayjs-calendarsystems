/**
 * Official values for the months of the Chinese calendar that ICU gets wrong between 1901
 * and 2100. ICU calculates the moon less exactly than the official calendar.
 *
 * Source: Hong Kong Observatory, Gregorian-Lunar Calendar Conversion Table, files
 * T1917e.txt, T1922e.txt, T1954e.txt, T1955e.txt, T1987e.txt, T1999e.txt, T2012e.txt,
 * T2018e.txt, T2027e.txt, T2030e.txt and T2070e.txt, retrieved on 2027-01-01 from
 * https://www.hko.gov.hk/en/gts/time/conversion.htm. A second source, calculated with the
 * ephemeris DE441, has the same values: https://ytliu0.github.io/ChineseCalendar/
 *
 * Not here: September 2057, for which the two sources differ.
 *
 * @license see LICENSE file included in the project
 * @author Calidy.com, Amir Moradi (https://calidy.com/)
 */
import { gregorianToDay } from "./dayNumbers";

/** Days on which a month starts. */
const STARTS = [
  [1954, 2, 3],
  [1955, 2, 22],
  [1999, 1, 17],
  [2012, 8, 17],
  [2018, 11, 8],
  [2027, 2, 6],
  [2030, 2, 3],
  [2070, 3, 12],
].map(([year, month, day]) => gregorianToDay(year, month - 1, day));

/**
 * Number of the month that is followed by the leap month, and a day in a year with the same
 * leap month, for which `Intl` knows its name.
 */
const LEAP_MONTHS = {
  1917: [2, gregorianToDay(2023, 2, 30)],
  1922: [5, gregorianToDay(2009, 5, 30)],
  1987: [6, gregorianToDay(2025, 6, 30)],
};

// No other month starts within a day. If ICU has the official value, nothing changes.
const officialStart = (start) =>
  STARTS.find((official) => Math.abs(official - start) <= 1) ?? start;

/** The months of a year of ICU, as `lunisolarYear()` returns them, with the official values. */
export default function officialMonths(year, months) {
  const corrected = months.map(({ start, length, ...month }) => {
    const first = officialStart(start);
    return { ...month, start: first, length: officialStart(start + length) - first };
  });
  if (!LEAP_MONTHS[year]) return corrected;
  const [before, dayInLeapMonth] = LEAP_MONTHS[year];
  return corrected.map((month, position) => {
    if (position === before) {
      return { ...month, name: `${before}bis`, dayInIntl: dayInLeapMonth };
    }
    const name = String(position < before ? position + 1 : position);
    const { dayInIntl } = months.find((one) => one.name === name);
    return { ...month, name, dayInIntl };
  });
}
