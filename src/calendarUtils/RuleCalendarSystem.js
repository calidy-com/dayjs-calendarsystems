/**
 * Base for calendars that follow fixed rules and whose month names `Intl` knows.
 *
 * A subclass passes its rules: those of `nativeToDay()`, and `isLeapYear(year)`.
 * Dates do not need `Intl`. In a runtime without the calendar, only the month
 * names differ: they are the English ones of the subclass.
 *
 * @license see LICENSE file included in the project
 * @author Calidy.com, Amir Moradi (https://calidy.com/)
 */
import CalendarSystemBase from "../calendarSystems/CalendarSystemBase";
import {
  dayToGregorian,
  dayToJulian,
  dayToNative,
  gregorianToDay,
  julianToDay,
  nativeToDay,
} from "./dayNumbers";
import { checkMonth, checkValid, checkYear } from "./guards";
import { generateMonthNames, getMonthNamesOn } from "./IntlUtils";

export default class RuleCalendarSystem extends CalendarSystemBase {
  constructor(locale, { rules, intlCalendar, englishNames }) {
    super();
    this.locale = locale;
    this.rules = rules;
    this.englishNames = englishNames;
    this.intlCalendar = intlCalendar;
    [this.firstMonthNameEnglish] = englishNames;
    this.monthNamesLocalized = this.monthNames(locale);
  }

  monthsInYear() {
    return this.rules.months;
  }

  isLeapYear(year) {
    checkYear(year);
    return this.rules.isLeapYear(year);
  }

  /** Number of days in a month (0-based). */
  daysInMonth(year, month) {
    checkMonth(year, month, this.rules.months);
    return this.rules.monthLength(year, month);
  }

  /** Julian Day of a wall-clock time. The month is 0-based. */
  convertToJulian(year, month, day, hour = 0, minute = 0, second = 0) {
    return dayToJulian(
      nativeToDay(this.rules, year, month, day),
      hour,
      minute,
      second,
    );
  }

  /** `[year, month, day]` with a 0-based month. */
  convertFromJulian(julianDay) {
    const { year, month, day } = dayToNative(
      this.rules,
      julianToDay(julianDay),
    );
    return [year, month, day];
  }

  /** Native `{ year, month, day }` of a local date, with a 0-based month. */
  convertFromGregorian(date) {
    date = checkValid(this.validateDate(date));
    return dayToNative(
      this.rules,
      gregorianToDay(date.getFullYear(), date.getMonth(), date.getDate()),
    );
  }

  /** Gregorian `{ year, month, day }`. Months are 0-based and may overflow. */
  convertToGregorian(year, month, day) {
    return dayToGregorian(nativeToDay(this.rules, year, month, day));
  }

  /** Month names of a style of `Intl`: "long" or "short". */
  namesOfMonths(locale, style) {
    const { year } = this.convertFromGregorian(new Date(2023, 6, 1));
    const days = this.englishNames.map((_, month) =>
      nativeToDay(this.rules, year, month, 2),
    );
    return (
      getMonthNamesOn(locale, this.intlCalendar, style, days) || [
        ...this.englishNames,
      ]
    );
  }

  monthNames(
    locale = this.locale,
    calendar = this.intlCalendar,
    firstMonthName = "January",
  ) {
    return calendar === this.intlCalendar
      ? this.namesOfMonths(locale, "long")
      : generateMonthNames(locale, calendar, firstMonthName);
  }

  localeOverride(locale) {
    return {
      gregorianMonths: this.monthNames(locale, "gregory"),
      months: this.monthNames(locale),
      monthsShort: this.namesOfMonths(locale, "short"),
    };
  }
}
