import { PluginFunc } from 'dayjs';
import CalendarSystemBase from './calendarSystems/CalendarSystemBase';

declare module 'dayjs' {
  interface Dayjs {
    /** The same instant in a registered calendar system. Gregorian by default. */
    toCalendarSystem(calendar?: calendarSystemsPlugin.CalendarSystem): Dayjs;
    isLeapYear(): boolean;
    /** The calendar system of this object, the Gregorian one for a plain object. */
    getCalendarSystem(): CalendarSystemBase;
  }

  export function registerCalendarSystem(name: calendarSystemsPlugin.CalendarSystem, calendarSystem: CalendarSystemBase): void;
  export function getRegisteredCalendarSystem(name: calendarSystemsPlugin.CalendarSystem): CalendarSystemBase;
  /**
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
