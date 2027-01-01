import CalendarSystemBase from './CalendarSystemBase';

type DateLikeObject = { year: number; month: number; day: number; };
type DayjsLikeObject = { $y: number; $M: number; $D: number; };

/** The Hebrew calendar. Months count from Nisan, and the year starts with Tishri. */
export default class HebrewCalendarSystem extends CalendarSystemBase {
    firstDayOfWeek: number;
    locale: string;
    monthNamesLocalized: string[];

    constructor(locale?: string);

    convertFromGregorian(date: Date | DateLikeObject | DayjsLikeObject | string | number | undefined | null): { year: number; month: number; day: number; };
    convertToGregorian(year: number, month: number, day: number): { year: number; month: number; day: number; };
    convertToJulian(year: number, month: number, day: number, hour?: number, minute?: number, second?: number): number;
    isLeapYear(year?: number | null): boolean;
    daysInMonth(year: number, month: number): number;
    monthNames(locale?: string, calendar?: string, firstMonthName?: string, calendarYear?: number): string[];
    getLocalizedMonthName(monthIndex: number): string;
}
