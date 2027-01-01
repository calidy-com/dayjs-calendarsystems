import CalendarSystemBase from '../calendarSystems/CalendarSystemBase';

type DateLikeObject = { year: number; month: number; day: number; };
type DayjsLikeObject = { $y: number; $M: number; $D: number; };

/** A calendar with fixed rules. Months are 0-based. */
export default abstract class RuleCalendarSystem extends CalendarSystemBase {
    monthNamesLocalized: string[];

    convertFromGregorian(date: Date | DateLikeObject | DayjsLikeObject | string | number | undefined | null): { year: number; month: number; day: number; };
    convertToGregorian(year: number, month: number, day: number): { year: number; month: number; day: number; };
    convertFromJulian(julianDay: number): [ number, number, number ];
    convertToJulian(year: number, month: number, day: number, hour?: number, minute?: number, second?: number): number;
    isLeapYear(year: number): boolean;
    daysInMonth(year: number, month: number): number;
    monthNames(locale?: string, calendar?: string, firstMonthName?: string): string[];
}
