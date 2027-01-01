type DateLikeObject = { year: number; month: number; day: number; };
type DayjsLikeObject = { $y: number; $M: number; $D: number; };

export declare abstract class CalendarSystemBase {
    locale: string;

    constructor(locale?: string);

    abstract convertFromGregorian(date: Date | DateLikeObject | DayjsLikeObject | string | number | undefined | null): { year: number; month: number; day: number; } | void;
    abstract convertToGregorian(year: number, month: number, day: number): { year: number; month: number; day: number; } | void;
    convertFromJulian(julianDay: number): [ number, number, number ];
    convertToJulian(year: number, month: number, day: number, hour?: number, minute?: number, second?: number): number;
    /** `calendarYear` is passed for calendars whose month names depend on the year. */
    abstract monthNames(locale?: string, calendar?: string, firstMonthName?: string, calendarYear?: number): string[];
    getLocalizedMonthName(monthIndex: number): string;
    localeOverride(locale: string, calendarYear?: number): object;
    validateDate(date: Date | DateLikeObject | DayjsLikeObject | string | number | undefined | null): Date;
    isLeapYear?(year?: number | null): boolean;
    /** 0-based index of the month that starts the year. */
    readonly firstMonth: number;
    monthsInYear(year: number): number;
    /** `month` is 0-based. */
    daysInMonth(year: number, month: number): number;
}
