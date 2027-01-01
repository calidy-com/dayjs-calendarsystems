/**
 * Dates, names and numerals in any language, from `Intl`. Day.js needs no locale
 * for them, and nothing is bundled.
 *
 * @license see LICENSE file included in the project
 * @author Calidy.com, Amir Moradi (https://calidy.com/)
 */
import { MS_PER_DAY, dayNumberOf, getFormatter, systemOf } from "../calendarUtils/shownDate";

// Their years start again with every era, or are often written with the era.
const CALENDARS_WITH_ERA = ["japanese", "roc"];

/** The calendar of an object for `Intl`. */
const intlCalendarOf = (date) => {
  const system = systemOf(date);
  const isGregorian =
    system === date.toCalendarSystem("gregory").getCalendarSystem();
  if (!isGregorian && system.intlCalendar === "gregory") {
    throw new RangeError("Intl does not know the calendar of this date");
  }
  return system.intlCalendar;
};

/** The date and the time that an object shows, as if it were in UTC. */
const shownTime = (date) =>
  dayNumberOf(date) * MS_PER_DAY +
  ((date.hour() * 60 + date.minute()) * 60 + date.second()) * 1000 +
  date.millisecond();

/** Removes the era and the space before it, or after it if the era comes first. */
const withoutEra = (parts) => {
  const index = parts.findIndex(({ type }) => type === "era");
  if (index < 0) return parts;
  const isSpace = (part) => part?.type === "literal" && !part.value.trim();
  const before = isSpace(parts[index - 1]) ? 1 : 0;
  const after = !before && isSpace(parts[index + 1]) ? 1 : 0;
  return [...parts.slice(0, index - before), ...parts.slice(index + 1 + after)];
};

/**
 * The calendar system that knows where `Intl` is wrong. Only the Chinese one does.
 */
const correctorOf = (date, calendar) => {
  const system = systemOf(date);
  if (system.intlCalendar === calendar || calendar !== "chinese") return system;
  return date.toCalendarSystem(calendar).getCalendarSystem();
};

const PARTS = { relatedYear: "year", yearName: "year" };

/** The parts that `Intl` writes, with the official ones where it is wrong. */
const readParts = (formatter, date, calendar) => {
  const time = shownTime(date);
  const parts = formatter.formatToParts(time);
  const days = correctorOf(date, calendar).daysInIntl?.(dayNumberOf(date));
  if (!days) return parts;
  return parts.map((part) => {
    const day = days[PARTS[part.type] ?? part.type];
    if (day === undefined) return part;
    return formatter
      .formatToParts(day * MS_PER_DAY)
      .find(({ type }) => type === part.type);
  });
};

/** Some languages write Hebrew and Chinese dates in letters, whatever the numerals. */
const writeDigits = (parts, date, calendar, numerals) => {
  ["day", "year"].forEach((type) => {
    const part = parts.find((one) => one.type === type);
    if (!part || /\p{Nd}/u.test(part.value)) return;
    const formatter = getFormatter("en", calendar, numerals, {
      [type]: "numeric",
    });
    const digits = readParts(formatter, date, calendar).find(
      (one) => one.type === type,
    );
    if (digits) part.value = digits.value;
  });
};

/**
 * Writes the date that an object shows, in the order that a language uses.
 *
 * `options`: `locale` ("en"), `calendar` (that of the object), `numerals` (those of the
 * locale), `era` (only for calendars that need it), and the options of
 * `Intl.DateTimeFormat`, such as `dateStyle`, `month` or `hour`.
 */
export function formatDate(date, options = {}) {
  const {
    locale = "en",
    calendar = intlCalendarOf(date),
    numerals,
    era = CALENDARS_WITH_ERA.includes(calendar),
    timeZone,
    timeZoneName,
    ...style
  } = options;
  if (timeZone || timeZoneName) {
    throw new RangeError(
      "formatDate() writes the time that the object shows. Use .tz() for another zone",
    );
  }
  const fields = Object.keys(style).length ? style : { dateStyle: "long" };
  const formatter = getFormatter(locale, calendar, numerals, fields);
  const parts = readParts(formatter, date, calendar);
  if (numerals) writeDigits(parts, date, calendar, numerals);
  return (era ? parts : withoutEra(parts)).map(({ value }) => value).join("");
}

/**
 * Writes a date in two calendars, for example "11 Dey 1405 (1 January 2027)".
 *
 * `options`: those of `formatDate()`, and `calendars`: the first and the second
 * calendar (that of the object and the Gregorian one).
 */
export function formatDualDate(date, { calendars = [], ...options } = {}) {
  const [first, second = "gregory"] = calendars;
  const write = (calendar) =>
    formatDate(date, calendar ? { ...options, calendar } : options);
  return `${write(first)} (${write(second)})`;
}

/** The era of a date and the year in it, for example `{ name: "Reiwa", year: 9 }`. */
export function getEra(date, { locale = "en", style = "long", calendar } = {}) {
  const parts = getFormatter(locale, calendar ?? intlCalendarOf(date), "latn", {
    era: style,
    year: "numeric",
  }).formatToParts(shownTime(date));
  const find = (type) => parts.find((part) => part.type === type)?.value;
  // Japanese writes the first year of an era with a word.
  return { name: find("era"), year: parseInt(find("year"), 10) || 1 };
}

/** Names of the 7 weekdays from Sunday, as `.day()` counts them. */
export function getWeekdayNames(locale = "en", style = "long") {
  const formatter = getFormatter(locale, "gregory", undefined, {
    weekday: style,
  });
  // 1970-01-04 was a Sunday.
  return [3, 4, 5, 6, 7, 8, 9].map((day) => formatter.format(day * MS_PER_DAY));
}

/** Writes the digits 0–9 of a text in a numbering system, such as "arabext". */
export function toNumerals(text, numberingSystem) {
  const formatter = new Intl.NumberFormat(`en-u-nu-${numberingSystem}`, {
    useGrouping: false,
  });
  if (formatter.resolvedOptions().numberingSystem !== numberingSystem) {
    throw new RangeError(
      `Intl does not know the numerals "${numberingSystem}"`,
    );
  }
  return String(text).replace(/[0-9]/g, (digit) => formatter.format(digit));
}
