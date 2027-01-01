/**
 * Persian Calendar System
 *
 * @file PersianCalendarSystem.js
 * @project dayjs-calendarsystems
 * @license see LICENSE file included in the project
 * @author Calidy.com, Amir Moradi (https://calidy.com/)
 * @description see README.md file included in the project
 *
 */

import CalendarSystemBase from "./CalendarSystemBase";
import {
  dayToGregorian,
  dayToJulian,
  dayToNative,
  gregorianToDay,
  nativeToDay,
} from "../calendarUtils/dayNumbers";
import { checkMonth } from "../calendarUtils/guards";
import { generateMonthNames } from "../calendarUtils/IntlUtils";

// Day number of 1 Farvardin 1 AP (0622-03-21 Gregorian).
const EPOCH = -492268;

// The new year falls on the spring equinox. The 33-year rule below gives its day
// exactly from AP 1 to 1502; in these later years the equinox is a day earlier
// than the rule (same corrections as ICU, up to AP 3000).
const EARLIER_YEARS = [
  1503, 1602, 1635, 1668, 1701, 1734, 1767, 1800, 1833, 1866, 1899, 1932, 1965,
  1998, 2031, 2060, 2064, 2097, 2130, 2159, 2163, 2192, 2196, 2225, 2229, 2258,
  2262, 2291, 2295, 2324, 2328, 2357, 2361, 2390, 2394, 2423, 2427, 2456, 2460,
  2489, 2493, 2522, 2526, 2555, 2559, 2588, 2592, 2621, 2625, 2654, 2658, 2687,
  2691, 2720, 2724, 2749, 2753, 2757, 2782, 2786, 2790, 2819, 2823, 2848, 2852,
  2856, 2881, 2885, 2889, 2914, 2918, 2922, 2947, 2951, 2955, 2980, 2984, 2988,
];

const PERSIAN = {
  months: 12,
  meanYear: 365.2422,
  yearStart: (year) =>
    EPOCH +
    365 * (year - 1) +
    Math.floor((8 * year + 21) / 33) -
    (EARLIER_YEARS.includes(year) ? 1 : 0),
  monthLength(year, month) {
    if (month < 6) return 31;
    if (month < 11) return 30;
    return PERSIAN.yearStart(year + 1) - PERSIAN.yearStart(year) - 336;
  },
};

export default class PersianCalendarSystem extends CalendarSystemBase {
  constructor(locale = "en") {
    super();
    this.firstDayOfWeek = 6; // Saturday
    this.locale = locale;
    this.intlCalendar = "persian";
    this.firstMonthNameEnglish = "Farvardin";
    this.monthNamesLocalized = generateMonthNames(
      locale,
      "persian",
      "Farvardin"
    );
    // months: 'ژانویه_فوریه_مارس_آوریل_مه_ژوئن_ژوئیه_اوت_سپتامبر_اکتبر_نوامبر_دسامبر'.split('_'),
  }

  // Expects a 0-based month. Returns the Julian Day of the given wall-clock time;
  // a civil day starts at midnight, so the result ends in .5 at 00:00.
  convertToJulian(
    calendarYear,
    calendarMonth,
    calendarDay,
    hour = 0,
    minute = 0,
    second = 0
  ) {
    return dayToJulian(
      nativeToDay(PERSIAN, calendarYear, calendarMonth, calendarDay),
      hour,
      minute,
      second
    );
  }

  /**
   * @param {Date} date - read in local time; the time of day does not matter
   * @returns {{year: number, month: number, day: number}} 0-based month
   */
  convertFromGregorian(date) {
    date = this.validateDate(date);
    return dayToNative(
      PERSIAN,
      gregorianToDay(date.getFullYear(), date.getMonth(), date.getDate())
    );
  }

  /**
   * Expects and returns a 0-based month. Months and days may overflow: day 0 is
   * the last day of the previous month.
   */
  convertToGregorian(calendarYear, calendarMonth, calendarDay) {
    return dayToGregorian(
      nativeToDay(PERSIAN, calendarYear, calendarMonth, calendarDay)
    );
  }

  /** A leap year has 366 days. */
  isLeapYear(year = null) {
    if (year === null) {
      year = this.$y;
    }
    return PERSIAN.monthLength(year, 11) === 30;
  }

  /**
   * Get the number of days in a Persian calendar month
   *
   * @param {number} year - Persian year
   * @param {number} month - Month (0-based, 0 = Farvardin)
   * @returns {number} Number of days in the month
   */
  daysInMonth(year, month) {
    checkMonth(year, month, PERSIAN.months);
    return PERSIAN.monthLength(year, month);
  }

  monthNames(
    locale = "en",
    calendar = "persian",
    firstMonthName = "Farvardin"
  ) {
    return generateMonthNames(locale, calendar, firstMonthName);
  }

  getLocalizedMonthName(monthIndex) {
    return this.monthNamesLocalized[monthIndex];
  }
}
