import { Dayjs } from 'dayjs';

export interface GridDay {
  date: Dayjs;
  year: number;
  /** 0-based, as `.month()`. */
  month: number;
  day: number;
  /** False for the days of the months before and after. */
  isInMonth: boolean;
}

export interface MonthGridOptions {
  /** The day on which weeks start, 0 = Sunday (the default). */
  firstDay?: number;
  /** A fixed number of weeks, such as 6. By default, as many as the month needs. */
  weeks?: number;
}

/** The weeks of the month of a date, in its calendar. */
export function getMonthGrid(date: Dayjs, options?: MonthGridOptions): GridDay[][];

export interface YearMonth {
  /** The first day of the month. */
  date: Dayjs;
  /** 0-based, as `.month()`. */
  month: number;
  name: string;
  days: number;
}

/** The months of the year of a date, in their order, in its calendar. */
export function getYearMonths(date: Dayjs, options?: { locale?: string }): YearMonth[];
