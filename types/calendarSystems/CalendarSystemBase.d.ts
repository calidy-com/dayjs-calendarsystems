type DateLikeObject = { year: number; month: number; day: number; };
type DayjsLikeObject = { $y: number; $M: number; $D: number; };

/** What every calendar has. Months are 0-based in all methods. */
export default abstract class CalendarSystemBase {
    /** The language of the names, if an object has none. */
    locale: string;
    /** The calendar of `Intl`, or "gregory" if `Intl` does not have it. */
    intlCalendar: string;

    constructor(locale?: string);

    /** The date in this calendar. Of a `Date`, the local fields count. */
    abstract convertFromGregorian(date: Date | DateLikeObject | DayjsLikeObject | string | number | undefined | null): { year: number; month: number; day: number; } | void;
    /** The Gregorian date of a date in this calendar. Throws a RangeError for impossible values. */
    abstract convertToGregorian(year: number, month: number, day: number): { year: number; month: number; day: number; } | void;
    /** `[year, month, day]` of a Julian Day. */
    convertFromJulian(julianDay: number): [ number, number, number ];
    /** The Julian Day of a date and time in this calendar. */
    convertToJulian(year: number, month: number, day: number, hour?: number, minute?: number, second?: number): number;
    /** `calendarYear` is passed for calendars whose month names depend on the year. */
    abstract monthNames(locale?: string, calendar?: string, firstMonthName?: string, calendarYear?: number): string[];
    /** The name of a month in the language of this calendar. */
    getLocalizedMonthName(monthIndex: number): string;
    /** What `format()` uses in place of the names of the Day.js locale. */
    localeOverride(locale: string, calendarYear?: number): object;
    /** Any accepted value as a `Date`. */
    validateDate(date: Date | DateLikeObject | DayjsLikeObject | string | number | undefined | null): Date;
    /** Whether a year is a leap year. */
    isLeapYear?(year?: number | null): boolean;
    /** 0-based index of the month that starts the year. */
    readonly firstMonth: number;
    /** Number of months in a year. */
    monthsInYear(year: number): number;
    /** Months between a fixed point and the start of the year. Override it if `monthsInYear()` varies. */
    monthsBefore(year: number): number;
    /** Moves a month outside its year, such as month 12 of a year of 12, to the right year. */
    normalizeMonth(year: number, position: number): { year: number; position: number; };
    /** Number of days in a month. Throws a RangeError if the year does not have it. */
    daysInMonth(year: number, month: number): number;
}
