import { PluginFunc } from 'dayjs';
import CalendarSystemBase from './calendarSystems/CalendarSystemBase';

declare module 'dayjs' {
  interface Dayjs {
    /**
     * The same instant and the same time in a registered calendar. Without an argument, a
     * plain Gregorian object. Throws if the calendar is not registered.
     */
    toCalendarSystem(calendar?: calendarSystemsPlugin.CalendarSystem): Dayjs;
    /** Whether the year of this object is a leap year in its calendar. */
    isLeapYear(): boolean;
    /** The calendar system of this object, the Gregorian one for a plain object. */
    getCalendarSystem(): CalendarSystemBase;
  }

  /** Makes a calendar available under a name. Call it once, when your program starts. */
  export function registerCalendarSystem(name: calendarSystemsPlugin.CalendarSystem, calendarSystem: CalendarSystemBase): void;
  /** The calendar that was registered under a name. Throws if there is none. */
  export function getRegisteredCalendarSystem(name: calendarSystemsPlugin.CalendarSystem): CalendarSystemBase;
  /**
   * A plain Day.js object from a date in a calendar, in the time zone of the process.
   * `month` is 1-based: `fromCalendarSystem('persian', 1403, 1, 1)` is 1 Farvardin 1403.
   * Text must be a whole number in ASCII digits. Throws a RangeError for other values.
   */
  export function fromCalendarSystem(name: calendarSystemsPlugin.CalendarSystem, year: number | string, month: number | string, day: number | string, hour?: number, minute?: number, second?: number, millisecond?: number): Dayjs;
}

declare const calendarSystemsPlugin: PluginFunc;
declare namespace calendarSystemsPlugin {
  /** The name a calendar system was registered with. */
  type CalendarSystem =
    | 'amazigh'
    | 'buddhist'
    | 'chinese'
    | 'coptic'
    | 'dangi'
    | 'ethiopian'
    | 'ethiopian-amete-alem'
    | 'gregory'
    | 'hebrew'
    | 'hijri'
    | 'indian'
    | 'islamic-civil'
    | 'islamic-tabular'
    | 'japanese'
    | 'mars'
    | 'persian'
    | 'roc'
    | (string & {});
}
export = calendarSystemsPlugin;
