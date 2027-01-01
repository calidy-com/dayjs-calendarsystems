/**
 * Chinese Calendar System
 *
 * @file ChineseCalendarSystem.js
 * @project dayjs-calendarsystems
 * @license see LICENSE file included in the project
 * @author Calidy.com, Amir Moradi (https://calidy.com/)
 * @description Chinese lunisolar calendar implementation
 *
 * The Chinese calendar is a lunisolar calendar used for determining festivals,
 * auspicious dates, and traditional Chinese holidays. It has these characteristics:
 * - Lunisolar: based on both lunar phases (months) and solar year
 * - 12 or 13 months per year (leap months inserted approximately every 2-3 years)
 * - Each month has 29 or 30 days (based on lunar cycle)
 * - New Year (Spring Festival) typically falls between January 21 and February 20
 * - Years are identified using the sexagenary cycle (Heavenly Stems and Earthly Branches)
 *
 * Month starts and leap months come from `Intl`, which has astronomical data. Where it is
 * wrong between 1901 and 2100, they come from the official calendar.
 *
 * Years are numbered like in ICU: by the Gregorian year in which they start.
 * Months are numbered by their position, so in a year with a leap month there
 * are 13 and the months after the leap month move by one.
 */

import CalendarSystemBase from "./CalendarSystemBase";
import {
  dayToGregorian,
  dayToJulian,
  gregorianToDay,
  julianToDay,
} from "../calendarUtils/dayNumbers";
import officialMonths from "../calendarUtils/chineseCorrections";
import { checkDate, checkMonth, checkValid } from "../calendarUtils/guards";
import {
  generateMonthNames,
  getMonthName,
  getMonthNamesOfYear,
} from "../calendarUtils/IntlUtils";
import { lunisolarYear } from "../calendarUtils/lunisolarYears";

// Heavenly Stems (Tiān Gān) - 天干
const HEAVENLY_STEMS = [
  "Jiǎ", "Yǐ", "Bǐng", "Dīng", "Wù", "Jǐ", "Gēng", "Xīn", "Rén", "Guǐ"
];

// Earthly Branches (Dì Zhī) - 地支
const EARTHLY_BRANCHES = [
  "Zǐ", "Chǒu", "Yín", "Mǎo", "Chén", "Sì",
  "Wǔ", "Wèi", "Shēn", "Yǒu", "Xū", "Hài"
];

// Chinese Zodiac Animals corresponding to Earthly Branches
const ZODIAC_ANIMALS = [
  "Rat", "Ox", "Tiger", "Rabbit", "Dragon", "Snake",
  "Horse", "Goat", "Monkey", "Rooster", "Dog", "Pig"
];

const MEAN_MONTH = 29.530588853; // days
const NEW_YEAR_2000 = 10992; // day number of 5 February 2000

// The cycle of 60 years starts in 4 CE (and in 1984).
const cycleIndex = (year, length) => (((year - 4) % length) + length) % length;

export default class ChineseCalendarSystem extends CalendarSystemBase {
  /**
   * @param {string} locale - Locale code
   * @param {object} options
   * @param {boolean} options.useIcuMonths - Keep the months of ICU also where it is wrong, to get the
   *   dates that `Intl` shows
   * @param {string} options.intlCalendar - For calendars with the same rules
   */
  constructor(
    locale = "en",
    { useIcuMonths = false, intlCalendar = "chinese" } = {}
  ) {
    super();
    this.firstDayOfWeek = 1; // Monday (traditional)
    this.locale = locale;
    this.intlCalendar = intlCalendar;
    this.useIcuMonths = useIcuMonths || intlCalendar !== "chinese";
    this.firstMonthNameEnglish = "Zhēngyuè";
    this.monthNamesLocalized = this.monthNames(locale);
  }

  /** The months of a year, see `lunisolarYear()`. */
  monthsOf(year) {
    return lunisolarYear(
      this.intlCalendar,
      year,
      this.useIcuMonths ? undefined : officialMonths
    );
  }

  /**
   * Days for which `Intl` writes the year, the month and the day of a date, or undefined if it
   * writes them for the date itself.
   *
   * @param {number} dayNumber - Days since 1970-01-01
   */
  daysInIntl(dayNumber) {
    if (this.useIcuMonths) return undefined;
    const { year, month, day } = this.fromDayNumber(dayNumber);
    const { name, dayInIntl } = this.monthsOf(year)[month];
    const months = lunisolarYear(this.intlCalendar, year);
    const isSame = months.some(
      (one) => one.name === name && one.start + day - 1 === dayNumber && day <= one.length
    );
    if (isSame) return undefined;
    const { start } = months.find(({ length }) => length >= day);
    return { year: months[0].start, month: dayInIntl, day: start + day - 1 };
  }

  /** Number of months in a year: 13 if it has a leap month, otherwise 12. */
  monthsInYear(year) {
    return this.monthsOf(year).length;
  }

  /**
   * Determine if a year has a leap month
   *
   * @param {number} year - Gregorian year in which the year starts (null to use current instance year)
   * @returns {boolean} True if leap year (has 13 months)
   */
  isLeapYear(year = null) {
    return this.monthsInYear(year === null ? this.$y : year) === 13;
  }

  /**
   * Get the number of days in a month
   *
   * @param {number} year - Gregorian year in which the year starts
   * @param {number} month - Position of the month (0-based)
   * @returns {number} Number of days in the month (29 or 30)
   */
  daysInMonth(year, month) {
    checkMonth(year, month, this.monthsInYear(year));
    return this.monthsOf(year)[month].length;
  }

  /**
   * Convert a Gregorian date
   *
   * @param {Date} date - JavaScript Date object
   * @returns {object} {year, month, day} - with a 0-based month
   */
  convertFromGregorian(date) {
    const valid = checkValid(this.validateDate(date));
    return this.fromDayNumber(
      gregorianToDay(valid.getFullYear(), valid.getMonth(), valid.getDate())
    );
  }

  /** Counts new moons. In all supported years they are within about a day of the mean. */
  monthsBefore(year) {
    const { start } = this.monthsOf(year)[0];
    return Math.round((start - NEW_YEAR_2000) / MEAN_MONTH);
  }

  fromDayNumber(dayNumber) {
    let { year } = dayToGregorian(dayNumber);
    let months = this.monthsOf(year);
    if (dayNumber < months[0].start) {
      year -= 1;
      months = this.monthsOf(year);
    }
    let month = months.length - 1;
    while (months[month].start > dayNumber) month -= 1;
    return { year, month, day: dayNumber - months[month].start + 1 };
  }

  // Months and days may overflow in both directions, as in `new Date()`.
  toDayNumber(year, month, day) {
    checkDate(year, month, day);
    const native = this.normalizeMonth(year, month);
    const { start } = this.monthsOf(native.year)[native.position];
    return start + day - 1;
  }

  /**
   * Convert to a Gregorian date
   *
   * @param {number} year - Gregorian year in which the year starts
   * @param {number} month - Position of the month (0-based)
   * @param {number} day - Day of month (1-based)
   * @returns {object} {year, month, day} - Gregorian date with 0-based month
   */
  convertToGregorian(year, month, day) {
    return dayToGregorian(this.toDayNumber(year, month, day));
  }

  /**
   * Get the sexagenary cycle name for a year (Stem-Branch combination)
   *
   * @param {number} year - Gregorian year in which the year starts
   * @returns {object} {stem, branch, animal, cycleName}
   */
  getSexagenaryCycle(year) {
    // The sexagenary cycle combines 10 Heavenly Stems and 12 Earthly Branches
    // resulting in a 60-year cycle (LCM of 10 and 12)
    const stemIndex = cycleIndex(year, 10);
    const branchIndex = cycleIndex(year, 12);

    return {
      stem: HEAVENLY_STEMS[stemIndex],
      branch: EARTHLY_BRANCHES[branchIndex],
      animal: ZODIAC_ANIMALS[branchIndex],
      cycleName: `${HEAVENLY_STEMS[stemIndex]}-${EARTHLY_BRANCHES[branchIndex]}`
    };
  }

  /**
   * Get the Chinese zodiac animal for a year
   *
   * @param {number} year - Gregorian year in which the year starts
   * @returns {string} Zodiac animal name
   */
  getZodiacAnimal(year) {
    const branchIndex = cycleIndex(year, 12);
    return ZODIAC_ANIMALS[branchIndex];
  }

  /** Julian Day of a wall-clock time; a civil day starts at midnight (.5). */
  convertToJulian(year, month, day, hour = 0, minute = 0, second = 0) {
    return dayToJulian(this.toDayNumber(year, month, day), hour, minute, second);
  }

  /** @returns {Array} [year, month, day] of a Julian Day */
  convertFromJulian(julianDay) {
    const { year, month, day } = this.fromDayNumber(julianToDay(julianDay));
    return [year, month, day];
  }

  /**
   * Get the month names of a year, including its leap month
   *
   * @param {string} locale - Locale code
   * @param {string} calendar - Calendar identifier
   * @param {string} firstMonthName - Name of first month
   * @param {number} year - Gregorian year in which the year starts (default: a year of 12 months)
   * @returns {Array<string>} Array of month names
   */
  monthNames(
    locale = "en",
    calendar = this.intlCalendar,
    firstMonthName = "Zhēngyuè",
    year = 2024
  ) {
    if (calendar !== this.intlCalendar) {
      return generateMonthNames(locale, calendar, firstMonthName);
    }
    const key = this.useIcuMonths ? calendar : `${calendar}, corrected`;
    return getMonthNamesOfYear(locale, key, year, () =>
      this.monthsOf(year).map(({ dayInIntl }) => {
        const { year: y, month, day } = dayToGregorian(dayInIntl);
        const date = new Date(2000, 0, 1, 12);
        date.setFullYear(y, month, day); // new Date() reads the years 0–99 as 1900–1999
        return getMonthName(locale, calendar, date);
      })
    );
  }

  /**
   * Get localized month name
   *
   * @param {number} monthIndex - Month index (0-11)
   * @returns {string} Month name
   */
  getLocalizedMonthName(monthIndex) {
    if (monthIndex < 0 || monthIndex > 11) {
      throw new Error("Invalid month index. Chinese calendar has 12 months (0-11), with possible leap months.");
    }
    return this.monthNamesLocalized[monthIndex];
  }
}
