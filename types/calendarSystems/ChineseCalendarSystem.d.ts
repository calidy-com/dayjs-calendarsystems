import CalendarSystemBase from './CalendarSystemBase';

type DateLikeObject = { year: number; month: number; day: number; };
type DayjsLikeObject = { $y: number; $M: number; $D: number; };

export interface SexagenaryCycle {
    stem: string;
    branch: string;
    animal: string;
    cycleName: string;
}

/** The Chinese calendar. Its months come from the ICU data of `Intl`. */
export default class ChineseCalendarSystem extends CalendarSystemBase {
    firstDayOfWeek: number;
    locale: string;
    monthNamesLocalized: string[];

    constructor(locale?: string, intlCalendar?: string);

    convertFromGregorian(date: Date | DateLikeObject | DayjsLikeObject | string | number | undefined | null): { year: number; month: number; day: number; };
    /** `year` is the Gregorian year in which the year starts, `month` a 0-based position. */
    convertToGregorian(year: number, month: number, day: number): { year: number; month: number; day: number; };
    convertFromJulian(julianDay: number): [ number, number, number ];
    convertToJulian(year: number, month: number, day: number, hour?: number, minute?: number, second?: number): number;
    isLeapYear(year?: number | null): boolean;
    daysInMonth(year: number, month: number): number;
    /** The place of a year in the cycle of 60, for example `{ cycleName: "Dīng-Wèi", … }` for 2027. */
    getSexagenaryCycle(year: number): SexagenaryCycle;
    /** The animal of a year in English, for example "Goat" for 2027. */
    getZodiacAnimal(year: number): string;
    monthNames(locale?: string, calendar?: string, firstMonthName?: string, calendarYear?: number): string[];
    getLocalizedMonthName(monthIndex: number): string;
}
