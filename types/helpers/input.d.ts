import CalendarSystemBase from '../calendarSystems/CalendarSystemBase';

/** Replaces the digits of any script by 0–9: "۱۴۰۵" becomes "1405". */
export function toAsciiDigits(text: string | number): string;

/** What is wrong with a date, or undefined if it exists. The month is 1-based. */
export function findDateError(system: CalendarSystemBase, year: number, month: number, day: number): 'year' | 'month' | 'day' | undefined;

/** Whether a date exists in a calendar. The month is 1-based. */
export function isValidDate(system: CalendarSystemBase, year: number, month: number, day: number): boolean;

export interface ParseDateOptions {
  /** The order of the numbers, "YMD" by default. It is never guessed. */
  order?: 'YMD' | 'DMY' | 'MDY';
  /**
   * What a year of one or two digits means, such as `(year) => 1400 + year`. Without it,
   * a date with such a year gives null.
   */
  expandYear?: (year: number) => number;
}

/**
 * Reads a date of three numbers, such as "۱۴۰۵/۱۰/۱۱", with `/`, `-`, `.` or a space between
 * them, the same both times. The month is 1-based. Returns null if the text has any other
 * form or the date does not exist.
 */
export function parseDate(text: string, system: CalendarSystemBase, options?: ParseDateOptions): { year: number; month: number; day: number; } | null;
