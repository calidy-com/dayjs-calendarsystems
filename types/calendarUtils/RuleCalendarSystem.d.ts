import CalendarSystemBase from '../calendarSystems/CalendarSystemBase';

type DateLikeObject = { year: number; month: number; day: number; };
type DayjsLikeObject = { $y: number; $M: number; $D: number; };

export interface CalendarRules {
    /** Number of months in every year. */
    months: number;
    /** Mean length of a year in days. */
    meanYear: number;
    isLeapYear(year: number): boolean;
    /** Day on which a year starts, in days since 1970-01-01. */
    yearStart(year: number): number;
    monthLength(year: number, month: number): number;
}

/** A calendar with fixed rules. Months are 0-based. */
export default abstract class RuleCalendarSystem extends CalendarSystemBase {
    monthNamesLocalized: string[];

    /** The English names are for runtimes whose `Intl` does not know the calendar. */
    constructor(locale: string, options: { rules: CalendarRules; intlCalendar: string; englishNames: string[] });

    convertFromGregorian(date: Date | DateLikeObject | DayjsLikeObject | string | number | undefined | null): { year: number; month: number; day: number; };
    convertToGregorian(year: number, month: number, day: number): { year: number; month: number; day: number; };
    convertFromJulian(julianDay: number): [ number, number, number ];
    convertToJulian(year: number, month: number, day: number, hour?: number, minute?: number, second?: number): number;
    isLeapYear(year: number): boolean;
    daysInMonth(year: number, month: number): number;
    monthNames(locale?: string, calendar?: string, firstMonthName?: string): string[];
}
