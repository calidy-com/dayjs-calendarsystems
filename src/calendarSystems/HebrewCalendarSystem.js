/**
 * Hebrew Calendar System
 *
 * @file HebrewCalendarSystem.js
 * @project dayjs-calendarsystems
 * @license see LICENSE file included in the project
 * @author Calidy.com, Amir Moradi (https://calidy.com/)
 * @description see README.md file included in the project
 *
 */

import CalendarSystemBase from "./CalendarSystemBase";
import * as CalendarUtils from "../calendarUtils/fourmilabCalendar";
import {
  checkDate,
  checkGregorian,
  checkMonth,
  checkValid,
} from "../calendarUtils/guards";
import { generateMonthNames, getMonthName } from "../calendarUtils/IntlUtils";

export default class HebrewCalendarSystem extends CalendarSystemBase {
  constructor(locale = "en") {
    super();
    this.firstDayOfWeek = 0; // Saturday
    this.locale = locale;
    this.intlCalendar = "hebrew";
    this.firstMonthNameEnglish = "Nisan";
    this.monthNamesLocalized = generateMonthNames(locale, "hebrew", "Nisan");
  }

  // Expects a zero-based month index
  // The Julian Day starts at noon, not at midnight.
  // So, when you convert a Gregorian date to a Julian Day number,
  // the result is the Julian Day number for the noon of that day.
  // If the time of the date is noon or later, the Julian Day number will be for the next day.
  convertToJulian(
    calendarYear,
    calendarMonth,
    calendarDay,
    hour = 0,
    minute = 0,
    second = 0
  ) {
    checkMonth(calendarYear, calendarMonth, this.monthsInYear(calendarYear));
    checkDate(calendarYear, calendarMonth, calendarDay);
    // calendarMonth = calendarMonth+1 because the *_to_jd function month is 1-based
    return (
      CalendarUtils.hebrew_to_jd(calendarYear, calendarMonth + 1, calendarDay) +
      // TODO: Clarify why we do not need +0.5 to adjust the time to midnight.
      0 +
      Math.floor(second + 60 * (minute + 60 * hour) + 0.5) / 86400.0
    );
  }

  convertFromGregorian(date) {
    date = checkValid(this.validateDate(date));

    const julianDay =
      CalendarUtils.gregorian_to_jd(
        date.getFullYear(),
        date.getMonth() + 1,
        date.getDate()
      ) +
      Math.floor(
        date.getSeconds() +
          60 * (date.getMinutes() + 60 * date.getHours()) +
          0.5
      ) /
        86400.0 -
      0.5;
    const convertedDateArray = CalendarUtils.jd_to_hebrew(julianDay);
    return {
      year: convertedDateArray[0],
      month: convertedDateArray[1] - 1, // -1 because the month is 0-based
      day: convertedDateArray[2],
    };
  }

  // Returns a zero-based month index
  // Expects a zero-based month index
  convertToGregorian(
    calendarYear,
    calendarMonth,
    calendarDay,
    hour = 0,
    minute = 0,
    second = 0,
    millisecond = 0
  ) {
    const julianDay = this.convertToJulian(
      calendarYear,
      calendarMonth,
      calendarDay,
      hour,
      minute,
      second,
      millisecond
    );
    const gregorianDateArray = CalendarUtils.jd_to_gregorian(julianDay);
    return checkGregorian({
      year: gregorianDateArray[0],
      month: gregorianDateArray[1] - 1, // -1 because the Gregorian month is 0-based
      day: gregorianDateArray[2],
    });
  }

  isLeapYear(year=null) {
    if(year === null) {
      year = this.$y;
    }
    return CalendarUtils.hebrew_leap(year);
  }

  /**
   * Get the number of days in a Hebrew calendar month
   *
   * @param {number} year - Hebrew year
   * @param {number} month - Month (0-based, 0 = Nisan)
   * @returns {number} Number of days in the month
   */
  daysInMonth(year, month) {
    checkMonth(year, month, this.monthsInYear(year));
    // Use the fourmilabCalendar function which handles all the complex Hebrew calendar rules
    // including variable-length Cheshvan and Kislev, and leap year Adar I/II
    // Note: hebrew_month_days expects 1-based month, so we add 1
    return CalendarUtils.hebrew_month_days(year, month + 1);
  }

  // Months are numbered from Nisan, but the year starts with Tishri.
  get firstMonth() {
    return 6;
  }

  monthsInYear(year) {
    return this.isLeapYear(year) ? 13 : 12;
  }

  // 235 months in 19 years, counted from the creation like the new moons.
  monthsBefore(year) {
    return Math.floor((235 * year - 234) / 19);
  }

  // In a leap year, Adar (11) is Adar I and is followed by Adar II (12).
  monthNames(
    locale = "en",
    calendar = "hebrew",
    firstMonthName = "Nisan",
    year = undefined
  ) {
    const names = generateMonthNames(locale, calendar, firstMonthName);
    if (calendar !== "hebrew" || !year || !this.isLeapYear(year)) return names;
    return [
      ...names.slice(0, 11),
      getMonthName(locale, calendar, new Date(2024, 1, 15)), // 6 Adar I 5784
      getMonthName(locale, calendar, new Date(2024, 2, 15)), // 5 Adar II 5784
    ];
  }
  getLocalizedMonthName(monthIndex) {
    return this.monthNamesLocalized[monthIndex];
  }
}
