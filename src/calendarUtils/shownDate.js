/**
 * What the helpers need to know about a Day.js object.
 *
 * @license see LICENSE file included in the project
 * @author Calidy.com, Amir Moradi (https://calidy.com/)
 */
import { gregorianToDay } from "./dayNumbers";
import { createCache } from "./IntlUtils";

export const MS_PER_DAY = 86400000;

/** The calendar system of a Day.js object. */
export const systemOf = (date) => {
  if (!date.getCalendarSystem) {
    throw new Error("Add the plugin first: dayjs.extend(calendarSystems)");
  }
  return date.getCalendarSystem();
};

/** The date that an object shows, as a day number: days since 1970-01-01. */
export const dayNumberOf = (date) => {
  if (!date.isValid()) throw new RangeError("Invalid date");
  const gregorian = date.toCalendarSystem("gregory");
  return gregorianToDay(gregorian.year(), gregorian.month(), gregorian.date());
};

const formatters = createCache(100);

/** An `Intl.DateTimeFormat` in UTC, which must know the calendar. */
export const getFormatter = (locale, calendar, numerals, options) => {
  const extension = `-u-ca-${calendar}${numerals ? `-nu-${numerals}` : ""}`;
  // An extension of the caller would make the locale invalid.
  const tag = new Intl.Locale(locale).baseName + extension;
  return formatters(tag + JSON.stringify(options), () => {
    const formatter = new Intl.DateTimeFormat(tag, {
      ...options,
      timeZone: "UTC",
    });
    const used = formatter.resolvedOptions();
    // `Intl` takes the Gregorian calendar and the usual digits for unknown ones.
    if (used.calendar !== calendar) {
      throw new RangeError(`Intl does not know the calendar "${calendar}"`);
    }
    if (numerals && used.numberingSystem !== numerals) {
      throw new RangeError(`Intl does not know the numerals "${numerals}"`);
    }
    return formatter;
  });
};
