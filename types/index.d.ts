import { PluginFunc, Dayjs } from 'dayjs';
import { ILocale } from 'dayjs/locale';

import { CalendarSystemBase } from './calendarSystems/CalendarSystemBase';
// All Calendar Systems known to Intl API (alphabetical order)
// 'buddhist' | 'chinese' | 'coptic' | 'dangi' | 'ethioaa' | 'ethiopic' | 'gregory' | 'hebrew' | 'indian' | 'islamic' | 'islamic-civil' | 'islamic-rgsa' | 'islamic-tbla' | 'islamic-umalqura' | 'islamicc' | 'iso8601' | 'japanese' | 'persian' | 'roc'
// Our supported Calendar Systems (alphabetical order)
// ! Note that we use the default "islamic-umalqura" calendar system for "islamic" calendar system
export type CalendarSystem =  'amazigh' | 'ethiopic' | 'gregory' | 'hebrew' | 'islamic' | 'persian';

declare module 'dayjs' {
  interface Dayjs {
    clone(): Dayjs;
    startOf(units: OpUnitType, startOf?: boolean): Dayjs;
    $set(units: OpUnitType, int: number): Dayjs;
    add(number: number, units: OpUnitType): Dayjs;
    date(input?: number): Dayjs | number;
    toCalendarSystem(calendar: CalendarSystem): Dayjs;
    locale(): string
    locale(preset: string | ILocale, object?: Partial<ILocale>): Dayjs
  }
  interface DayjsConstructor {
    registerCalendarSystem(name: CalendarSystem, calendarSystem: CalendarSystemBase): void;
    getRegisteredCalendarSystem(name: string): CalendarSystemBase;
    toCalendarSystem(calendar: CalendarSystem): DayjsConstructor;
    /** `month` is 1-based: `fromCalendarSystem('persian', 1403, 1, 1)` is 1 Farvardin 1403. */
    fromCalendarSystem(name: CalendarSystem, year: number, month: number, day: number, hour?: number, minute?: number, second?: number, millisecond?: number): Dayjs;
    locale(preset?: string | ILocale, object?: Partial<ILocale>, isLocal?: boolean): string
    setDefault(timezone?: string): void
  }
  const registerCalendarSystem: DayjsConstructor["registerCalendarSystem"];
  const getRegisteredCalendarSystem: DayjsConstructor["getRegisteredCalendarSystem"];
  const toCalendarSystem: DayjsConstructor["toCalendarSystem"];
  const fromCalendarSystem: DayjsConstructor["fromCalendarSystem"];
  const locale: DayjsConstructor["locale"];
  const setDefault: DayjsConstructor["setDefault"];
}

declare const calendarSystemsPlugin: PluginFunc;
export = calendarSystemsPlugin;