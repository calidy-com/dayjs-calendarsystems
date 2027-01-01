/**
 * Calendar System Base Class.
 * @file CalendarSystemBase.js
 * @project dayjs-calendarsystems
 * @license see LICENSE file included in the project
 * @author Calidy.com, Amir Moradi (https://calidy.com/)
 * @description see README.md file included in the project
 *
 */
import { checkDate, checkMonth } from "../calendarUtils/guards";
import { generateMonthNames } from "../calendarUtils/IntlUtils";

// Possible calendars based on the Intl API:
// "buddhist", "chinese", "coptic", "dangi", "ethioaa", "ethiopic", "gregory", "hebrew",
// "indian", "islamic", "islamic-umalqura", "islamic-tbla", "islamic-civil", "islamic-rgsa",
// "iso8601", "japanese", "persian", "roc", "islamicc".

export default class CalendarSystemBase {
  static typeName = "CalendarSystemBase";

  constructor(locale = "en") {
    this.locale = locale;
    this.intlCalendar = "gregory";
    this.firstMonthNameEnglish = "January";
    this.monthNamesLocalized = generateMonthNames(locale, "gregory", "January");
  }

  convertFromGregorian(date) {
    throw new Error(
      "Method convertFromGregorian must be implemented by subclass"
    );
  }

  // Expects a zero-based month index
  // Returns a zero-based month index
  convertToGregorian(date) {
    throw new Error(
      "Method convertToGregorian must be implemented by subclass"
    );
  }

  convertFromJulian(date) {
    throw new Error("Method convertToJulian must be implemented by subclass");
  }

  // Expects a zero-based month index
  // Retrieve the Julian date equivalent for this date,
  // i.e. days since January 1, 4713 BCE Greenwich noon.
  // The Julian Day starts at noon, not at midnight. 
  // So, when you convert a Gregorian date to a Julian Day number, 
  // the result is the Julian Day number for the noon of that day. 
  // If the time of the date is noon or later, the Julian Day number will be for the next day.
  convertToJulian(date) {
    throw new Error("Method convertToJulian must be implemented by subclass");
  }

  isLeapYear(calendarYear) {
    throw new Error("Method isLeapYear must be implemented by subclass");
  }

  monthNames(locale, calendar, firstMonthName) {
    throw new Error("Method monthNames must be implemented by subclass");
  }

  getLocalizedMonthName(monthIndex) {
    const monthNames = this.monthNames();
    if (monthIndex < 0 || monthIndex >= monthNames.length) {
      throw new Error("Invalid month index.");
    }
    return this.monthNamesLocalized[monthIndex];

    // generateMonthNames(this.locale, this.intlCalendar, this.firstMonthNameEnglish);
    // return new Intl.DateTimeFormat(this.locale, { month: "long" }).format(
    //   new Date(2022, monthIndex)
    // );
  }

  /** 0-based index of the month that starts the year. */
  get firstMonth() {
    return 0;
  }

  /** Number of months in a year. Override `monthsBefore()` too if it varies. */
  // eslint-disable-next-line no-unused-vars
  monthsInYear(calendarYear) {
    return 12;
  }

  /** Number of months between a fixed point and the start of a year. */
  monthsBefore(calendarYear) {
    return calendarYear * this.monthsInYear(calendarYear);
  }

  /**
   * The year and position of a month given as a position (0 = first month of the
   * year) that may lie outside the year. Every step covers most of the distance
   * that is left, so the number of steps is small for any number of months.
   */
  normalizeMonth(calendarYear, position) {
    checkDate(calendarYear, position, 1);
    const target = this.monthsBefore(calendarYear) + position;
    let year = calendarYear;
    for (let step = 0; step < 50; step += 1) {
      const before = this.monthsBefore(year);
      const months = this.monthsInYear(year);
      if (target >= before && target < before + months) {
        return { year, position: target - before };
      }
      // Divided by more than a year can have, so it never goes too far.
      year += Math.trunc((target - before) / (months + 1)) || Math.sign(target - before);
    }
    throw new RangeError("monthsBefore() and monthsInYear() contradict each other");
  }

  /**
   * Number of days in a month (0-based). Calendars that know their month lengths
   * override this; it is derived from the conversion otherwise.
   */
  daysInMonth(calendarYear, calendarMonth) {
    checkMonth(calendarYear, calendarMonth, this.monthsInYear(calendarYear));
    const start = (year, month) => {
      const date = this.convertToGregorian(year, month, 1);
      return Date.UTC(date.year, date.month, date.day) / 86400000;
    };
    const nextMonth = (calendarMonth + 1) % this.monthsInYear(calendarYear);
    const next = start(
      nextMonth === this.firstMonth ? calendarYear + 1 : calendarYear,
      nextMonth
    );
    return next - start(calendarYear, calendarMonth);
  }

  /** Month names for a locale. The names can depend on the year (Hebrew). */
  localeOverride(locale, calendarYear) {
    const months = this.monthNames(locale, undefined, undefined, calendarYear);
    return {
      gregorianMonths: this.monthNames(locale, "gregory", "January"),
      months,
      monthsShort: months.map((month) => month.substring(0, 3)),
    };
  }

  validateDate(date) {
    // extract year, month, day from date.
    // date can be of type Date, Dayjs or object.
    // if date is object, it should have year, month and day properties.
    // if date is Dayjs, it should have $y, $M and $D properties.
    // if date is Date, it should have getFullYear(), getMonth() and getDate() methods.
    // if date is string, it should be in ISO format.
    // if date is number, it should be in milliseconds.
    // if date is undefined, it should be now.
    // if date is null, it should be now.
    if (date === undefined || date === null) {
      date = new Date();
    } else if (typeof date === "string") {
      date = new Date(date);
    } else if (typeof date === "number") {
      date = new Date(date);
    } else if (date instanceof Date) {
      // do nothing
    } else if (
      date.$y !== undefined &&
      date.$M !== undefined &&
      date.$D !== undefined
    ) {
      date = new Date(
        date.$y,
        date.$M,
        date.$D,
        date.$H,
        date.$m,
        date.$s,
        date.$ms
      );
    } else if (
      date.year !== undefined &&
      date.month !== undefined &&
      date.day !== undefined
    ) {
      date = new Date(date.year, date.month, date.day);
    } else {
      throw new Error("Invalid date");
    }

    return date;
  }

}
