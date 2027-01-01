import { Dayjs } from 'dayjs';

export interface FormatDateOptions extends Omit<Intl.DateTimeFormatOptions, 'calendar' | 'era' | 'numberingSystem' | 'timeZone' | 'timeZoneName'> {
  /** A language of `Intl`, "en" by default. Day.js does not need to have loaded it. */
  locale?: string;
  /**
   * A calendar of `Intl`, such as "islamic-umalqura". By default, that of the object.
   * "chinese" must be registered under this name, because some months of `Intl` are corrected.
   */
  calendar?: string;
  /** A numbering system of `Intl`, such as "latn", "arab" or "arabext". */
  numerals?: string;
  /** Whether to write the era. By default, only for the calendars "japanese" and "roc". */
  era?: boolean;
}

/** Writes the date that an object shows, in the order that a language uses. */
export function formatDate(date: Dayjs, options?: FormatDateOptions): string;

export interface FormatDualDateOptions extends Omit<FormatDateOptions, 'calendar'> {
  /** By default, the calendar of the object and "gregory". */
  calendars?: [first?: string, second?: string];
}

/** Writes a date in two calendars, for example "11 Dey 1405 (1 January 2027)". */
export function formatDualDate(date: Dayjs, options?: FormatDualDateOptions): string;

/** The era of a date and the year in it, for example `{ name: "Reiwa", year: 9 }`. */
export function getEra(date: Dayjs, options?: { locale?: string; style?: 'long' | 'short' | 'narrow'; calendar?: string }): { name: string; year: number; };

/** Names of the 7 weekdays from Sunday, as `.day()` counts them. */
export function getWeekdayNames(locale?: string, style?: 'long' | 'short' | 'narrow'): string[];

/** Writes the digits 0–9 of a text in a numbering system of `Intl`, such as "arabext". */
export function toNumerals(text: string | number, numberingSystem: string): string;
