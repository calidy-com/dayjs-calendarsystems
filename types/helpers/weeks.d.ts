import { Dayjs } from 'dayjs';

export interface WeekInfo {
  /** 0 = Sunday, as `.day()`. */
  firstDay: number;
  /** The days of the weekend, 0 = Sunday. */
  weekend: number[];
}

/** The first day of the week and the weekend of a region, such as "fa-IR", from CLDR. */
export function getWeekInfo(locale: string): WeekInfo;

/** The same from the table of this package, which `getWeekInfo()` uses if `Intl` has none. */
export function getBundledWeekInfo(locale: string): WeekInfo;

/** Start of the week of a date, as weeks start in the region. */
export function startOfWeek(date: Dayjs, locale: string): Dayjs;

/** Last millisecond of the week of a date, as weeks start in the region. */
export function endOfWeek(date: Dayjs, locale: string): Dayjs;

/** Whether a date is on the weekend of the region. */
export function isWeekend(date: Dayjs, locale: string): boolean;
