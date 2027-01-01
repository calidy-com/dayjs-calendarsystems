/**
 * Hijri Calendar System
 *
 * @file HijriCalendarSystem.js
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
import {
  FIRST_YEAR,
  LAST_YEAR,
  MONTH_LENGTHS,
} from "../calendarUtils/ummAlQuraTable";

// Day number of 1 Muharram 1 AH in the civil calendar (0622-07-19 Gregorian).
const EPOCH = -492148;
const BASE64 =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

const isTabulated = (year) => year >= FIRST_YEAR && year <= LAST_YEAR;

/** Civil (tabular) calendar: 30-year cycle with 11 leap years. */
const civilYearStart = (year) =>
  EPOCH + 354 * (year - 1) + Math.floor((11 * year + 3) / 30);

/** Month lengths of a tabulated year: bit n is set when month n has 30 days. */
const lengthBits = (year) => {
  const i = (year - FIRST_YEAR) * 2;
  return (
    BASE64.indexOf(MONTH_LENGTHS[i]) * 64 + BASE64.indexOf(MONTH_LENGTHS[i + 1])
  );
};

// First day of every tabulated year, filled on first use.
let tabulatedYearStarts;

/**
 * The Umm al-Qura calendar is published by Saudi Arabia, not computed, so its
 * month lengths come from a table (AH 1300–1600, 1882–2174). Outside the table
 * there is no official calendar; like ICU, we continue with the civil calendar,
 * which joins the table without a gap at both ends.
 */
const UMM_AL_QURA = {
  months: 12,
  meanYear: 354.3667,
  monthLength(year, month) {
    if (isTabulated(year)) return 29 + ((lengthBits(year) >> month) & 1);
    if (month === 11) {
      return civilYearStart(year + 1) - civilYearStart(year) - 325;
    }
    return 30 - (month % 2);
  },
  yearStart(year) {
    if (!isTabulated(year)) return civilYearStart(year);
    if (!tabulatedYearStarts) {
      let start = civilYearStart(FIRST_YEAR);
      tabulatedYearStarts = [];
      for (let y = FIRST_YEAR; y <= LAST_YEAR; y += 1) {
        tabulatedYearStarts.push(start);
        for (let m = 0; m < 12; m += 1) start += UMM_AL_QURA.monthLength(y, m);
      }
    }
    return tabulatedYearStarts[year - FIRST_YEAR];
  },
};

export default class HijriCalendarSystem extends CalendarSystemBase {
  constructor(locale = "en") {
    super();
    this.firstDayOfWeek = 6; // Saturday
    this.locale = locale;
    this.intlCalendar = "islamic-umalqura";
    this.firstMonthNameEnglish = "Muharram";
    this.monthNamesLocalized = generateMonthNames(
      locale,
      "islamic-umalqura",
      "Muharram"
    );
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
      nativeToDay(UMM_AL_QURA, calendarYear, calendarMonth, calendarDay),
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
      UMM_AL_QURA,
      gregorianToDay(date.getFullYear(), date.getMonth(), date.getDate())
    );
  }

  /**
   * Expects and returns a 0-based month. Months and days may overflow: day 0 is
   * the last day of the previous month.
   */
  convertToGregorian(calendarYear, calendarMonth, calendarDay) {
    return dayToGregorian(
      nativeToDay(UMM_AL_QURA, calendarYear, calendarMonth, calendarDay)
    );
  }

  /** A leap year has 355 days. */
  isLeapYear(year = null) {
    if (year === null) {
      year = this.$y;
    }
    return UMM_AL_QURA.yearStart(year + 1) - UMM_AL_QURA.yearStart(year) > 354;
  }

  /**
   * Get the number of days in a Hijri month
   *
   * @param {number} year - Hijri year
   * @param {number} month - Month (0-based, 0 = Muharram)
   * @returns {number} Number of days in the month (29 or 30)
   */
  daysInMonth(year, month) {
    checkMonth(year, month, UMM_AL_QURA.months);
    return UMM_AL_QURA.monthLength(year, month);
  }

  monthNames(
    locale = "en",
    calendar = "islamic-umalqura",
    firstMonthName = "Muharram"
  ) {
    return generateMonthNames(locale, calendar, firstMonthName);
  }
  getLocalizedMonthName(monthIndex) {
    return this.monthNamesLocalized[monthIndex];
  }
}
