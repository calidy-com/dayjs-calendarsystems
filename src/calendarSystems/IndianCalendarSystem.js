/**
 * Indian National Calendar (Saka calendar)
 *
 * The official civil calendar of India since 22 March 1957 (1 Chaitra 1879), used
 * next to the Gregorian calendar. Years count from 78 CE. Leap years are those of
 * the Gregorian year in which the year starts. The dates equal ICU ("indian").
 *
 * Regional and religious calendars of India, such as Vikram Samvat, are lunisolar
 * and differ from this one.
 *
 * @license see LICENSE file included in the project
 * @author Calidy.com, Amir Moradi (https://calidy.com/)
 * @see https://en.wikipedia.org/wiki/Indian_national_calendar
 */
import { gregorianYearStart } from "../calendarUtils/dayNumbers";
import RuleCalendarSystem from "../calendarUtils/RuleCalendarSystem";

const YEARS_BEHIND = 78;

const isLeapYear = (year) => {
  const gregorianYear = year + YEARS_BEHIND;
  return (
    gregorianYear % 4 === 0 &&
    (gregorianYear % 100 !== 0 || gregorianYear % 400 === 0)
  );
};

const INDIAN = {
  months: 12,
  meanYear: 365.2425,
  isLeapYear,
  // The 81st day of a Gregorian year: 22 March, or 21 March in a leap year
  yearStart: (year) => gregorianYearStart(year + YEARS_BEHIND) + 80,
  monthLength(year, month) {
    if (month === 0) return isLeapYear(year) ? 31 : 30;
    return month < 6 ? 31 : 30;
  },
};

const MONTH_NAMES = [
  "Chaitra",
  "Vaisakha",
  "Jyaistha",
  "Asadha",
  "Sravana",
  "Bhadra",
  "Asvina",
  "Kartika",
  "Agrahayana",
  "Pausa",
  "Magha",
  "Phalguna",
];

export default class IndianCalendarSystem extends RuleCalendarSystem {
  constructor(locale = "en") {
    super(locale, {
      rules: INDIAN,
      intlCalendar: "indian",
      englishNames: MONTH_NAMES,
    });
  }
}
