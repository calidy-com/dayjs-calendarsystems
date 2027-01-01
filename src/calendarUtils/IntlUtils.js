/**
 * @fileoverview This file contains utility functions for working with the Intl API.
 * @license see LICENSE file included in the project
 * @author Calidy.com, Amir Moradi (https://calidy.com/)
 * @description see README.md file included in the project
 *
 */

/**
 * Returns a function that remembers results by key. Locales can come from users,
 * so the number of entries is limited.
 */
export const createCache = (limit) => {
  const entries = new Map();
  return (key, create) => {
    if (!entries.has(key)) {
      const value = create();
      if (entries.size >= limit) entries.clear();
      entries.set(key, value);
    }
    return entries.get(key);
  };
};

// Creating a formatter is slow and uses much memory. They work in UTC, because a
// formatter keeps the time zone that the process had when it was created.
const cachedFormatter = createCache(100);
const cachedMonthNames = createCache(200);
const cachedNamesOfYears = createCache(500);

const monthFormatter = (locale) =>
  cachedFormatter(
    locale,
    () => new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" }),
  );

/** Formats the local calendar day of a `Date`. */
const formatMonth = (locale, date) =>
  monthFormatter(locale).format(
    new Date(0).setUTCFullYear(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
    ),
  );

/**
 * Returns the localized name of a month.
 * @param {number} monthIndex - The index of the month (0 = January, 11 = December).
 * @param {string} locale - The locale to use.
 * @returns {string} The localized name of the month.
 */
export function getLocalizedMonthName(monthIndex, locale = "en") {
  return formatMonth(locale, new Date(2023, monthIndex));
}

/** Name of the month of a local date in a calendar that `Intl` knows. */
export function getMonthName(locale, calendar, date) {
  return formatMonth(`${locale}-u-ca-${calendar}`, date);
}

/**
 * Names of the months that contain some days, given as day numbers, or undefined if
 * this runtime does not know the calendar. `Intl` would use the Gregorian one.
 */
export function getMonthNamesOn(locale, calendar, month, days) {
  const names = cachedMonthNames(`${locale}-${calendar}-${month}`, () => {
    const formatter = new Intl.DateTimeFormat(`${locale}-u-ca-${calendar}`, {
      month,
      timeZone: "UTC",
    });
    return formatter.resolvedOptions().calendar === calendar
      ? days.map((day) => formatter.format(day * 86400000))
      : undefined;
  });
  return names && [...names];
}

/** Month names that depend on the year. `create` makes them if they are not in the cache. */
export function getMonthNamesOfYear(locale, calendar, year, create) {
  return [...cachedNamesOfYears(`${locale}-${calendar}-${year}`, create)];
}

function getMonthNames(locale, calendar = "persian") {
  return cachedMonthNames(`${locale}-${calendar}`, () => {
    const monthNames = [];
    for (let i = 0; i < 12; i++) {
      if (calendar === "amazigh") {
        // Use the function to get localized Amazigh month names
        monthNames.push(getLocalizedAmazighMonthName(i, locale));
      } else {
        // For other calendars, use Intl.DateTimeFormat
        monthNames.push(getMonthName(locale, calendar, new Date(2023, i, 1)));
      }
    }
    return monthNames;
  });
}

/**
 * Enhanced utility functions to include locale-specific Amazigh calendar month names in English, Tamazight and Arabic.
 */
// Define Amazigh month names in Tamazight (Tifinagh script), Arabic, and English.
const amazighMonthNamesByLocale = {
  "tzm": [ // Tamazight in Tifinagh script
    "ⵢⴻⵏⵏⴰⵢⴻⵔ", "ⴼⵓⵔⴰⵔ", "ⵎⴻⵖⵔⴻⵙ", "ⵢⴻⴱⵔⵉⵔ", "ⵎⴰⵢⵢⵓ", "ⵢⵓⵏⵢⵓ",
    "ⵢⵓⵍⵢⵓⵣ", "ⵖⵓⵛⵜ", "ⵙⵓⵜⴻⵏⴱⵉⵔ", "ⴽⵜⵓⴱⵔ", "ⵏⵓⵏⴻⵎⴱⵉⵔ", "ⴷⵓⵊⴻⵎⴱⵉⵔ"
  ],
  "ar": [ // Arabic
    "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
    "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"
  ],
  "default": [ // English and other locales
    "Yennayer", "Furar", "Meghres", "Yebrir", "Mayyu", "Yunyu",
    "Yulyu", "Ghuct", "Cutenber", "Ktuber", "Nunember", "Dujember"
  ]
};

/**
 * Returns the localized name of a month for the Amazigh calendar based on the locale.
 * @param {number} monthIndex - The index of the month (0 = Yennayer, 11 = Dujember).
 * @param {string} locale - The locale code (e.g., "tzm" for Tamazight, "ar" for Arabic).
 * @returns {string} The localized name of the month.
 */
function getLocalizedAmazighMonthName(monthIndex, locale) {
  // Determine which set of month names to use based on the locale
  if (amazighMonthNamesByLocale[locale]) {
    return amazighMonthNamesByLocale[locale][monthIndex];
  } else {
    // Default to English if the locale is not specifically handled
    return amazighMonthNamesByLocale["default"][monthIndex];
  }
}


export function generateMonthNames(
  locale,
  calendar = "persian",
  firstMonthNameInEnglish = "Farvardin"
) {
  // Generate month names in English as the reference
  const monthsInEnglish = getMonthNames("en", calendar);
  const firstMonthIndex = monthsInEnglish.indexOf(firstMonthNameInEnglish);

  // A new array for every caller, who may change it.
  const monthNames = getMonthNames(locale, calendar);
  return [
    ...monthNames.slice(firstMonthIndex),
    ...monthNames.slice(0, firstMonthIndex),
  ];
}
