/**
 * Ethiopian Calendar System
 *
 * @file EthiopianCalendarSystem.js
 * @project dayjs-calendarsystems
 * @license see LICENSE file included in the project
 * @author Calidy.com, Amir Moradi (https://calidy.com/)
 * @description Ethiopian calendar implementation based on the Coptic calendar
 *
 * The Ethiopian calendar (also called Ge'ez calendar) is the principal calendar
 * used in Ethiopia and Eritrea. It has 13 months:
 * - 12 months of 30 days each
 * - 13th month (Pagumen) with 5 days (6 in leap year)
 *
 * The Ethiopian calendar is approximately 7-8 years behind the Gregorian calendar.
 * Leap years occur every 4 years without exception.
 *
 * Epoch: August 27, 8 CE (Gregorian) or August 29, 8 CE (Julian)
 * New Year (Enkutatash): September 11, or September 12 before a Gregorian leap year
 * (1900-2099)
 */

import CalendarSystemBase from "./CalendarSystemBase";
import {
  dayToGregorian,
  dayToJulian,
  dayToNative,
  gregorianToDay,
  julianToDay,
  nativeToDay,
} from "../calendarUtils/dayNumbers";
import { generateMonthNames } from "../calendarUtils/IntlUtils";

// 1 Meskerem 1: 0008-08-27 Gregorian (29 August 8 CE in the Julian calendar).
const EPOCH = gregorianToDay(8, 7, 27);

const ETHIOPIC = {
  months: 13,
  meanYear: 365.25,
  yearStart: (year) => EPOCH + 365 * (year - 1) + Math.floor(year / 4),
  monthLength(year, month) {
    if (month < 12) return 30;
    return ETHIOPIC.yearStart(year + 1) - ETHIOPIC.yearStart(year) - 360;
  },
};

// Month names in Ge'ez/Amharic
const ETHIOPIAN_MONTH_NAMES = [
  "Meskerem",  // መስከረም (September-October)
  "Tikimt",    // ጥቅምት (October-November)
  "Hidar",     // ኅዳር (November-December)
  "Tahsas",    // ታኅሣሥ (December-January)
  "Tir",       // ጥር (January-February)
  "Yekatit",   // የካቲት (February-March)
  "Megabit",   // መጋቢት (March-April)
  "Miazia",    // ሚያዝያ (April-May)
  "Genbot",    // ግንቦት (May-June)
  "Sene",      // ሰኔ (June-July)
  "Hamle",     // ሐምሌ (July-August)
  "Nehasse",   // ነሐሴ (August-September)
  "Pagumen"    // ጳጉሜን (5-6 days)
];

export default class EthiopianCalendarSystem extends CalendarSystemBase {
  constructor(locale = "en") {
    super();
    this.firstDayOfWeek = 0; // Sunday
    this.locale = locale;
    this.julianDayEpoch = dayToJulian(EPOCH);
    this.intlCalendar = "ethiopic";
    this.firstMonthNameEnglish = "Meskerem";
    this.monthNamesLocalized = generateMonthNames(
      locale,
      "ethiopic",
      "Meskerem"
    );
  }

  /**
   * Determine if an Ethiopian year is a leap year
   *
   * In the Ethiopian calendar, leap years occur every 4 years without exception.
   * The year before a Gregorian leap year is a leap year in the Ethiopian calendar.
   *
   * @param {number} year - Ethiopian year (null to use current instance year)
   * @returns {boolean} True if leap year
   */
  isLeapYear(year = null) {
    if (year === null) {
      year = this.$y;
    }
    // Ethiopian leap year rule: (year + 1) mod 4 == 0
    // This aligns with the Coptic calendar
    return (year + 1) % 4 === 0;
  }

  /**
   * Get the number of days in a specific Ethiopian month
   *
   * @param {number} year - Ethiopian year
   * @param {number} month - Month (0-based, 0 = Meskerem)
   * @returns {number} Number of days in the month
   */
  daysInMonth(year, month) {
    if (month < 0 || month > 12) {
      throw new Error("Invalid month. Ethiopian calendar has months 0-12.");
    }

    return ETHIOPIC.monthLength(year, month);
  }

  /**
   * Convert Ethiopian calendar date to Julian Day Number
   *
   * @param {number} year - Ethiopian year
   * @param {number} month - Month (0-based)
   * @param {number} day - Day of month (1-based)
   * @param {number} hour - Hour (0-23)
   * @param {number} minute - Minute (0-59)
   * @param {number} second - Second (0-59)
   * @returns {number} Julian Day Number
   */
  convertToJulian(year, month, day, hour = 0, minute = 0, second = 0) {
    return dayToJulian(
      nativeToDay(ETHIOPIC, year, month, day),
      hour,
      minute,
      second
    );
  }

  /**
   * Convert Julian Day Number to Ethiopian calendar date
   *
   * @param {number} julianDayNumber - Julian Day Number
   * @returns {Array} [year, month, day] with 0-based month
   */
  convertFromJulian(julianDayNumber) {
    const { year, month, day } = dayToNative(
      ETHIOPIC,
      julianToDay(julianDayNumber)
    );
    return [year, month, day];
  }

  /**
   * Convert from Gregorian date to Ethiopian calendar
   *
   * @param {Date} date - JavaScript Date object
   * @returns {object} {year, month, day} - Ethiopian date with 0-based month
   */
  convertFromGregorian(date) {
    date = this.validateDate(date);
    return dayToNative(
      ETHIOPIC,
      gregorianToDay(date.getFullYear(), date.getMonth(), date.getDate())
    );
  }

  /**
   * Convert from Ethiopian calendar to Gregorian date
   *
   * @param {number} year - Ethiopian year
   * @param {number} month - Month (0-based)
   * @param {number} day - Day of month (1-based)
   * @returns {object} {year, month, day} - Gregorian date with 0-based month
   */
  convertToGregorian(year, month, day) {
    return dayToGregorian(nativeToDay(ETHIOPIC, year, month, day));
  }

  /**
   * Get month names
   *
   * @param {string} locale - Locale code
   * @param {string} calendar - Calendar identifier
   * @param {string} firstMonthName - Name of first month
   * @returns {Array<string>} Array of month names
   */
  monthNames(
    locale = "en",
    calendar = "ethiopic",
    firstMonthName = "Meskerem"
  ) {
    // Try to use Intl API first
    try {
      return generateMonthNames(locale, calendar, firstMonthName);
    } catch (e) {
      // Fallback to hardcoded names if Intl API fails
      return ETHIOPIAN_MONTH_NAMES;
    }
  }

  /**
   * Get localized month name
   *
   * @param {number} monthIndex - Month index (0-12)
   * @returns {string} Month name
   */
  getLocalizedMonthName(monthIndex) {
    if (monthIndex < 0 || monthIndex > 12) {
      throw new Error("Invalid month index. Ethiopian calendar has 13 months (0-12).");
    }
    return this.monthNamesLocalized[monthIndex] || ETHIOPIAN_MONTH_NAMES[monthIndex];
  }

  /**
   * Get locale override for dayjs
   *
   * @param {string} locale - Locale code
   * @returns {object} Locale configuration object
   */
  localeOverride(locale) {
    const months = this.monthNames(locale);
    return {
      gregorianMonths: this.monthNames(locale, "gregory", "January"),
      months: months,
      monthsShort: months.map((month) => month.substring(0, 3)),
    };
  }
}
