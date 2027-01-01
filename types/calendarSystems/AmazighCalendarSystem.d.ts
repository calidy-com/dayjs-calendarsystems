import CalendarSystemBase from './CalendarSystemBase';

type DateLikeObject = { year: number; month: number; day: number; };
type DayjsLikeObject = { $y: number; $M: number; $D: number; };

/** The Amazigh (Berber) calendar. Its year starts on 14 January. */
export default class AmazighCalendarSystem extends CalendarSystemBase {
    firstDayOfWeek: number;
    locale: string;
    monthNamesLocalized: string[];

    constructor(locale?: string)

    convertFromGregorian(date: Date | DateLikeObject | DayjsLikeObject | string | number | undefined | null): { year: number; month: number; day: number; };
    convertToGregorian(amazighYear: number, amazighMonth: number, amazighDay: number): { year: number; month: number; day: number; };
    convertToJulian(year: number, month: number, day: number, hour?: number, minute?: number, second?: number): number;
    isLeapYear(year?: number | null): boolean;
    daysInMonth(year: number, month: number): number;
    monthNames(locale?: string, calendar?: string, firstMonthName?: string): string[];
    getLocalizedMonthName(monthIndex: number): string;
}
