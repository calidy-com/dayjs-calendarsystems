type DateLikeObject = { year: number; month: number; day: number; };
type DayjsLikeObject = { $y: number; $M: number; $D: number; };

export default abstract class CalendarSystemBase {
    locale: string;
    /** The calendar of `Intl`, or "gregory" if `Intl` does not have it. */
    intlCalendar: string;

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
    /** Months between a fixed point and the start of the year. Override it if `monthsInYear()` varies. */
    monthsBefore(year: number): number;
    normalizeMonth(year: number, position: number): { year: number; position: number; };
    /** `month` is 0-based. Throws a RangeError if the year does not have it. */
    daysInMonth(year: number, month: number): number;
}
