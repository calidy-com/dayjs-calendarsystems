import CalendarSystemBase from '../calendarSystems/CalendarSystemBase';

/** Replaces the digits of any script by 0–9: "۱۴۰۵" becomes "1405". */
export function toAsciiDigits(text: string | number): string;

/** What is wrong with a date, or undefined if it exists. The month is 1-based. */
export function findDateError(system: CalendarSystemBase, year: number, month: number, day: number): 'year' | 'month' | 'day' | undefined;

/** Whether a date exists in a calendar. The month is 1-based. */
export function isValidDate(system: CalendarSystemBase, year: number, month: number, day: number): boolean;

/**
 * Reads a date of three numbers, such as "۱۴۰۵/۱۰/۱۱". The month is 1-based. Returns null
 * if the text has another form or the date does not exist.
 */
export function parseDate(text: string, system: CalendarSystemBase, order?: 'YMD' | 'DMY' | 'MDY'): { year: number; month: number; day: number; } | null;
