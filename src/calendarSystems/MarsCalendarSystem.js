/**
 * Mars Calendar System (Darian Calendar)
 *
 * @file MarsCalendarSystem.js
 * @project dayjs-calendarsystems
 * @license see LICENSE file included in the project
 * @author Calidy.com, Amir Moradi (https://calidy.com/)
 * @description Implementation of the Darian Calendar for Mars
 *
 * The Darian calendar is a proposed calendar for Mars, created by aerospace
 * engineer Thomas Gangale in 1985. It counts Martian solar days (sols) in Martian
 * years that start close to the northward equinox.
 *
 * - 1 sol = 24h 39m 35.244s = 1.0274912517 Earth days
 * - 24 months per year. Every 6th month has 27 sols, the others have 28. The last
 *   month of a leap year has 28.
 * - Year 0 starts in the evening of 11 March 1609, UTC. It is the year of the first observations of Mars with
 *   a telescope (the "Telescopic Epoch" of 2002)
 *
 * A Mars date belongs to a day on Earth: it is the sol at Airy (the prime meridian of
 * Mars) at noon of that day, Terrestrial Time, which is about a minute before noon
 * UTC. A sol is longer than a day. So every sol has a day, and one day of 37 has the
 * same sol as the day before. Such a sol converts back to the first of its two days.
 *
 * References:
 * - Allison, M. and McEwen, M. (2000), the Mars Sol Date. NASA Mars24 uses it.
 * - Gangale, T. (2006), "The Architecture of Time, Part 2: The Darian System for Mars"
 * - https://en.wikipedia.org/wiki/Darian_calendar
 */

import CalendarSystemBase from "./CalendarSystemBase";
import { dayToGregorian, gregorianToDay } from "../calendarUtils/dayNumbers";
import {
  checkDate,
  checkMonth,
  checkValid,
} from "../calendarUtils/guards";

// Constants for Mars timekeeping
const SECONDS_PER_SOL = 88775.244; // 24h 39m 35.244s
const EARTH_DAYS_PER_SOL = 1.0274912517;

// Mars Sol Date (MSD) 0 is December 29, 1873 12:09 UTC, JD 2405522.0 in
// Terrestrial Time. These are the constants of NASA's formula.
const MSD_JULIAN_OFFSET = 2451549.5;
const MSD_BASE_OFFSET = 44796.0;
const MSD_CORRECTION = 0.0009626;

// Mars Sol Date of 1 Sagittarius 0
const DARIAN_EPOCH = -94129;

// A Julian Day starts at noon, so a whole number is the noon of a day.
const JULIAN_DAY_OF_1970 = 2440588;

// Month definitions for the Darian calendar
// Alternates between Latin and Sanskrit names of zodiac constellations
const MONTH_NAMES_LATIN = [
  "Sagittarius", "Dhanus",
  "Capricornus", "Makara",
  "Aquarius", "Kumbha",
  "Pisces", "Mina",
  "Aries", "Mesha",
  "Taurus", "Rishabha",
  "Gemini", "Mithuna",
  "Cancer", "Karka",
  "Leo", "Simha",
  "Virgo", "Kanya",
  "Libra", "Tula",
  "Scorpius", "Vrishika"
];

// The week of 7 sols. The last one is left out in a month of 27.
const SOL_NAMES = [
  "Sol Solis", "Sol Lunae", "Sol Martis", "Sol Mercurii", "Sol Jovis", "Sol Veneris", "Sol Saturni"
];

// Number of sols in each month (0-indexed)
// Months 5, 11, 17, 23 (6th, 12th, 18th, 24th) have 27 sols
// Month 23 (Vrishika) has 28 sols in leap years
const SOLS_PER_MONTH = [
  28, 28, 28, 28, 28, 27, // Sagittarius through Kumbha
  28, 28, 28, 28, 28, 27, // Pisces through Rishabha
  28, 28, 28, 28, 28, 27, // Gemini through Simha
  28, 28, 28, 28, 28, 27  // Virgo through Vrishika
];

export default class MarsCalendarSystem extends CalendarSystemBase {
  constructor(locale = "en") {
    super();
    this.locale = locale;
    this.intlCalendar = "gregory"; // No Intl support for Mars calendar yet
    this.firstMonthNameEnglish = "Sagittarius";
    this.monthNamesLocalized = [...MONTH_NAMES_LATIN];
    this.solsPerMonth = [...SOLS_PER_MONTH];
  }

  /**
   * Calculate Mars Sol Date (MSD) from Julian Day
   * MSD is the number of sols since the epoch
   *
   * Formula: MSD = (JD − 2451549.5) / 1.0274912517 + 44796.0 − 0.0009626
   *
   * @param {number} julianDay - Julian Day Number
   * @returns {number} Mars Sol Date
   */
  julianDayToMSD(julianDay) {
    return (julianDay - MSD_JULIAN_OFFSET) / EARTH_DAYS_PER_SOL + MSD_BASE_OFFSET - MSD_CORRECTION;
  }

  /**
   * Calculate Julian Day from Mars Sol Date
   *
   * @param {number} msd - Mars Sol Date
   * @returns {number} Julian Day Number
   */
  msdToJulianDay(msd) {
    return (msd - MSD_BASE_OFFSET + MSD_CORRECTION) * EARTH_DAYS_PER_SOL + MSD_JULIAN_OFFSET;
  }

  /**
   * Determine if a Mars year is a leap year
   *
   * Leap year rules:
   * - Odd-numbered years are leap years
   * - OR years divisible by 10 are leap years
   * - EXCEPT years divisible by 100 (unless also divisible by 500)
   *
   * @param {number} year - Mars year. The rules go on before year 0.
   * @returns {boolean} True if leap year
   */
  isLeapYear(year) {
    // Check exception: divisible by 100 but not 500
    if (year % 100 === 0 && year % 500 !== 0) {
      return false;
    }

    // Odd-numbered years OR divisible by 10
    return year % 2 !== 0 || year % 10 === 0;
  }

  monthsInYear() {
    return SOLS_PER_MONTH.length;
  }

  /**
   * Get the number of sols in a Mars year
   *
   * @param {number} year - Mars year
   * @returns {number} Number of sols (668 or 669)
   */
  solsInYear(year) {
    return this.isLeapYear(year) ? 669 : 668;
  }

  /** Number of sols between the epoch and the start of a Mars year. */
  solsBefore(year) {
    const multiplesOf = (n) => Math.ceil(year / n); // from 0 to year - 1
    return (
      668 * year +
      Math.floor(year / 2) + // odd years
      multiplesOf(10) -
      multiplesOf(100) +
      multiplesOf(500)
    );
  }

  /**
   * Get the number of sols in a specific month
   *
   * @param {number} year - Mars year
   * @param {number} month - Month (0-based, 0 = Sagittarius)
   * @returns {number} Number of sols in the month
   */
  daysInMonth(year, month) {
    checkMonth(year, month, this.monthsInYear(year));
    // Vrishika (month 23, index 23) has 28 sols in leap years
    if (month === 23 && this.isLeapYear(year)) {
      return 28;
    }
    return SOLS_PER_MONTH[month];
  }

  /**
   * Convert Mars Sol Date to Darian calendar date
   *
   * @param {number} msd - Mars Sol Date
   * @returns {object} {year, month, day} - 0-based month
   */
  msdToDarian(msd) {
    if (!(Math.abs(msd) <= 2e8)) throw new RangeError(`Invalid Mars Sol Date: ${msd}`);

    // Estimate the year from its mean length, then correct the estimate
    const sols = Math.floor(msd) - DARIAN_EPOCH;
    let year = Math.floor(sols / 668.592);
    while (this.solsBefore(year) > sols) year -= 1;
    while (this.solsBefore(year + 1) <= sols) year += 1;

    // Calculate remaining sols in current year
    const solsInCurrentYear = sols - this.solsBefore(year);

    // Find month and day
    let month = 0;
    let dayOfMonth = solsInCurrentYear + 1; // 1-based day

    let solsInPreviousMonths = 0;
    for (let m = 0; m < 24; m++) {
      const solsInThisMonth = this.daysInMonth(year, m);
      if (solsInPreviousMonths + solsInThisMonth > solsInCurrentYear) {
        month = m;
        dayOfMonth = solsInCurrentYear - solsInPreviousMonths + 1;
        break;
      }
      solsInPreviousMonths += solsInThisMonth;
    }

    return {
      year: year,
      month: month, // 0-based
      day: Math.floor(dayOfMonth)
    };
  }

  /**
   * Convert Darian calendar date to Mars Sol Date
   *
   * @param {number} year - Mars year (0-based from epoch)
   * @param {number} month - Month (0-based)
   * @param {number} day - Day of month (1-based)
   * @returns {number} Mars Sol Date at which the sol starts
   */
  darianToMSD(year, month, day) {
    checkMonth(year, month, this.monthsInYear(year));
    checkDate(year, month, day);
    let msd = DARIAN_EPOCH + this.solsBefore(year);

    // Add sols from previous months in current year
    for (let m = 0; m < month; m++) {
      msd += this.daysInMonth(year, m);
    }

    // Add days in current month (subtract 1 because day is 1-based)
    msd += day - 1;

    return msd;
  }

  /** Mars Sol Date of the sol at noon of a day, as a whole number. */
  solOfDay(dayNumber) {
    return Math.floor(this.julianDayToMSD(dayNumber + JULIAN_DAY_OF_1970));
  }

  /**
   * Convert from Gregorian date to Mars Darian calendar
   *
   * @param {Date} date - JavaScript Date object. Its time of day does not count.
   * @returns {object} {year, month, day} - Mars calendar date
   */
  convertFromGregorian(date) {
    date = checkValid(this.validateDate(date));
    return this.msdToDarian(
      this.solOfDay(
        gregorianToDay(date.getFullYear(), date.getMonth(), date.getDate())
      )
    );
  }

  /**
   * Convert from Mars Darian calendar to Gregorian date
   *
   * @param {number} year - Mars year
   * @param {number} month - Month (0-based)
   * @param {number} day - Day of month (1-based)
   * @returns {object} {year, month, day} - The first Gregorian date with this sol
   */
  convertToGregorian(year, month, day) {
    const sol = this.darianToMSD(year, month, day);
    let dayNumber = Math.round(this.msdToJulianDay(sol)) - JULIAN_DAY_OF_1970;
    // The sol starts less than half a day before or after that noon.
    if (this.solOfDay(dayNumber) < sol) dayNumber += 1;
    return dayToGregorian(dayNumber);
  }

  /**
   * Convert Mars date to Julian Day
   *
   * @param {number} year - Mars year
   * @param {number} month - Month (0-based)
   * @param {number} day - Day of month (1-based)
   * @param {number} hour - Hour
   * @param {number} minute - Minute
   * @param {number} second - Second
   * @returns {number} Julian Day Number
   */
  convertToJulian(year, month, day, hour = 0, minute = 0, second = 0) {
    const msd = this.darianToMSD(year, month, day);
    const timeInSeconds = second + 60 * (minute + 60 * hour);
    const fractionalSol = timeInSeconds / SECONDS_PER_SOL;
    return this.msdToJulianDay(msd + fractionalSol);
  }

  /**
   * Get month names
   *
   * @returns {Array<string>} Array of month names
   */
  monthNames() {
    return [...MONTH_NAMES_LATIN];
  }

  /**
   * Get localized month name
   *
   * @param {number} monthIndex - Month index (0-based)
   * @returns {string} Month name
   */
  getLocalizedMonthName(monthIndex) {
    if (monthIndex < 0 || monthIndex >= 24) {
      throw new Error("Invalid month index. Mars has 24 months (0-23).");
    }
    return this.monthNamesLocalized[monthIndex];
  }

  /**
   * Name of a sol in the week of Mars, which starts again every month. `day()` and
   * `format("dddd")` of an instance are about the week on Earth.
   *
   * @param {number} day - Day of month (1-based)
   * @returns {string} Name of the sol, such as "Sol Solis"
   */
  weekdayName(day) {
    checkDate(0, 0, day);
    return SOL_NAMES[(day - 1) % 7];
  }

  /** Month names. They are the same in every locale. */
  localeOverride() {
    const months = this.monthNames();
    return {
      gregorianMonths: months,
      months,
      monthsShort: months.map((month) => month.substring(0, 4)),
    };
  }
}
