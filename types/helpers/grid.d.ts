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

/** `firstDay` or `locale` is required, and `firstDay` wins. */
export type MonthGridOptions = {
  /** A fixed number of weeks, such as 6. By default, as many as the month needs. */
  weeks?: number;
} & (
  | {
      /** The day on which weeks start, 0 = Sunday. */
      firstDay: number;
      locale?: string;
    }
  | {
      firstDay?: undefined;
      /** A region whose weeks the grid follows, such as "fa-IR". */
      locale: string;
    }
);

/** The weeks of the month of a date, in its calendar. Throws without `firstDay` and `locale`. */
export function getMonthGrid(date: Dayjs, options: MonthGridOptions): GridDay[][];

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
