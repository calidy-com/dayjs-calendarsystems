/**
 * Rules shared by the Ethiopian and the Coptic calendar: 12 months of 30 days, a
 * 13th month of 5 or 6, and a leap year every 4 years.
 *
 * @license see LICENSE file included in the project
 * @author Calidy.com, Amir Moradi (https://calidy.com/)
 */
import { gregorianToDay } from "./dayNumbers";

// 1 Meskerem 1: 0008-08-27 Gregorian (29 August 8 CE in the Julian calendar).
export const ETHIOPIC_EPOCH = gregorianToDay(8, 7, 27);

/** `yearsAhead`: years to add to an Ethiopian year. It must be a multiple of 4. */
export const ethiopicRules = (yearsAhead = 0) => {
  const isLeapYear = (year) => (year + 1) % 4 === 0;
  return {
    months: 13,
    meanYear: 365.25,
    isLeapYear,
    yearStart(year) {
      const ethiopian = year - yearsAhead;
      return ETHIOPIC_EPOCH + 365 * (ethiopian - 1) + Math.floor(ethiopian / 4);
    },
    monthLength(year, month) {
      if (month < 12) return 30;
      return isLeapYear(year) ? 6 : 5;
    },
  };
};
