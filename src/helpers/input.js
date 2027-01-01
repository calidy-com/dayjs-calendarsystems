/**
 * Dates that people type.
 *
 * @license see LICENSE file included in the project
 * @author Calidy.com, Amir Moradi (https://calidy.com/)
 */
import { checkYear } from "../calendarUtils/guards";
import { createCache } from "../calendarUtils/IntlUtils";

const isDigit = (codePoint) => /\p{Nd}/u.test(String.fromCodePoint(codePoint));
const ORDERS = ["YMD", "DMY", "MDY"];

const digitValues = createCache(1000);

/** Unicode has the digits of a script in a row, from 0 to 9, 10 by 10. */
const valueOfDigit = (character) =>
  digitValues(character, () => {
    const codePoint = character.codePointAt(0);
    let first = codePoint;
    while (isDigit(first - 1)) first -= 1;
    return (codePoint - first) % 10;
  });

/** Replaces the digits of any script by 0–9: "۱۴۰۵" becomes "1405". */
export const toAsciiDigits = (text) =>
  String(text).replace(/\p{Nd}/gu, valueOfDigit);

/**
 * Why a date does not exist in a calendar: "year", "month" or "day", or undefined if
 * it exists. `system` is a calendar system, and the month is 1-based, as in
 * `dayjs.fromCalendarSystem()`, which takes 31 Mehr for 1 Aban.
 */
export function findDateError(system, year, month, day) {
  let length;
  try {
    checkYear(year);
    system.convertToGregorian(year, system.firstMonth, 1);
  } catch {
    return "year";
  }
  try {
    length = system.daysInMonth(year, month - 1);
  } catch {
    return "month";
  }
  return Number.isInteger(day) && day >= 1 && day <= length ? undefined : "day";
}

/** Whether a date exists in a calendar. The month is 1-based. */
export const isValidDate = (system, year, month, day) =>
  findDateError(system, year, month, day) === undefined;

/**
 * Reads three numbers, in digits of any script, with anything but digits between
 * them: "۱۴۰۵/۱۰/۱۱" or "11-10-1405". Returns `{ year, month, day }` with a 1-based
 * month, or `null` if the text has another form or the date does not exist.
 *
 * `order` is "YMD", "DMY" or "MDY". It is never guessed.
 */
export function parseDate(text, system, order = "YMD") {
  if (!ORDERS.includes(order)) throw new RangeError(`Invalid order: ${order}`);
  const match = /^\s*(\d{1,6})\D+(\d{1,6})\D+(\d{1,6})\s*$/.exec(
    toAsciiDigits(text).replace(/[\u200e\u200f\u061c\u2066-\u2069]/g, ""),
  );
  if (!match) return null;
  const [year, month, day] = [..."YMD"].map((field) =>
    Number(match[order.indexOf(field) + 1]),
  );
  return isValidDate(system, year, month, day) ? { year, month, day } : null;
}
