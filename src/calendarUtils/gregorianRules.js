/**
 * Rules for calendars with the months of the Gregorian calendar and another year.
 *
 * @license see LICENSE file included in the project
 * @author Calidy.com, Amir Moradi (https://calidy.com/)
 */
import { gregorianYearStart } from "./dayNumbers";

const MONTH_LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export const isGregorianLeapYear = (year) =>
  year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);

export const GREGORIAN_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** `yearsAhead`: years to add to a Gregorian year, 543 for the Buddhist calendar. */
export const gregorianRules = (yearsAhead) => {
  const isLeapYear = (year) => isGregorianLeapYear(year - yearsAhead);
  return {
    months: 12,
    meanYear: 365.2425,
    isLeapYear,
    yearStart: (year) => gregorianYearStart(year - yearsAhead),
    monthLength: (year, month) =>
      MONTH_LENGTHS[month] + (month === 1 && isLeapYear(year) ? 1 : 0),
  };
};
