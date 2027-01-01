/**
 * Rules of the tabular Islamic calendar: a cycle of 30 years with 11 leap years,
 * in the years 2, 5, 7, 10, 13, 16, 18, 21, 24, 26 and 29.
 *
 * @license see LICENSE file included in the project
 * @author Calidy.com, Amir Moradi (https://calidy.com/)
 */

// Day number of 1 Muharram 1 AH (0622-07-19 Gregorian, Friday 16 July 622 in the
// Julian calendar). The astronomical epoch is the day before.
export const CIVIL_EPOCH = -492148;
export const ASTRONOMICAL_EPOCH = CIVIL_EPOCH - 1;

export const ISLAMIC_MONTHS = [
  "Muharram",
  "Safar",
  "Rabiʻ I",
  "Rabiʻ II",
  "Jumada I",
  "Jumada II",
  "Rajab",
  "Shaʻban",
  "Ramadan",
  "Shawwal",
  "Dhuʻl-Qiʻdah",
  "Dhuʻl-Hijjah",
];

export const islamicRules = (epoch) => {
  const yearStart = (year) =>
    epoch + 354 * (year - 1) + Math.floor((11 * year + 3) / 30);
  const isLeapYear = (year) => yearStart(year + 1) - yearStart(year) > 354;
  return {
    months: 12,
    meanYear: 354.3667,
    isLeapYear,
    yearStart,
    monthLength(year, month) {
      if (month === 11) return isLeapYear(year) ? 30 : 29;
      return 30 - (month % 2);
    },
  };
};
