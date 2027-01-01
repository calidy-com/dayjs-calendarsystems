# Reference

<!-- Written by `npm run docs:api` from the files in types/. Change those. -->

For explanations and examples, see [the other pages](README.md).

## Plugin

```ts
import calendarSystems from '@calidy/dayjs-calendarsystems';
```

Pass it to `dayjs.extend()`. It adds these functions to `dayjs`:

### `dayjs.registerCalendarSystem()`

Makes a calendar available under a name. Call it once, when your program starts.

```ts
function registerCalendarSystem(name: calendarSystemsPlugin.CalendarSystem, calendarSystem: CalendarSystemBase): void;
```

### `dayjs.getRegisteredCalendarSystem()`

The calendar that was registered under a name. Throws if there is none.

```ts
function getRegisteredCalendarSystem(name: calendarSystemsPlugin.CalendarSystem): CalendarSystemBase;
```

### `dayjs.fromCalendarSystem()`

A plain Day.js object from a date in a calendar, in the time zone of the process.
`month` is 1-based: `fromCalendarSystem('persian', 1403, 1, 1)` is 1 Farvardin 1403.
Text must be a whole number in ASCII digits. Throws a RangeError for other values.

```ts
function fromCalendarSystem(name: calendarSystemsPlugin.CalendarSystem, year: number | string, month: number | string, day: number | string, hour?: number, minute?: number, second?: number, millisecond?: number): Dayjs;
```

And these methods to its objects:

### `.toCalendarSystem()`

The same instant and the same time in a registered calendar. Without an argument, a
plain Gregorian object. Throws if the calendar is not registered.

```ts
toCalendarSystem(calendar?: calendarSystemsPlugin.CalendarSystem): Dayjs;
```

### `.isLeapYear()`

Whether the year of this object is a leap year in its calendar.

```ts
isLeapYear(): boolean;
```

### `.getCalendarSystem()`

The calendar system of this object, the Gregorian one for a plain object.

```ts
getCalendarSystem(): CalendarSystemBase;
```

### Types

The name a calendar system was registered with.

```ts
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
```

## helpers/calendars

`import { … } from '@calidy/dayjs-calendarsystems/helpers/calendars';`

```ts
interface SupportedCalendar {
  /** The name to register it with. */
  name: string;
  /** The class, which is the file name in `calendarSystems/`. */
  className: string;
  /** The calendar of `Intl`, or undefined if `Intl` does not have it. */
  intlCalendar: string | undefined;
}
```

### `supportedCalendars()`

The calendars of this package. It imports none of them.

```ts
function supportedCalendars(): SupportedCalendar[];
```

## helpers/grid

`import { … } from '@calidy/dayjs-calendarsystems/helpers/grid';`

```ts
interface GridDay {
  date: Dayjs;
  year: number;
  /** 0-based, as `.month()`. */
  month: number;
  day: number;
  /** False for the days of the months before and after. */
  isInMonth: boolean;
}
```

### `getMonthGrid()`

The weeks of the month of a date, in its calendar. Throws without `firstDay` and `locale`.

```ts
function getMonthGrid(date: Dayjs, options: MonthGridOptions): GridDay[][];
```

```ts
interface YearMonth {
  /** The first day of the month. */
  date: Dayjs;
  /** 0-based, as `.month()`. */
  month: number;
  name: string;
  days: number;
}
```

### `getYearMonths()`

The months of the year of a date, in their order, in its calendar.

```ts
function getYearMonths(date: Dayjs, options?: { locale?: string }): YearMonth[];
```

## helpers/input

`import { … } from '@calidy/dayjs-calendarsystems/helpers/input';`

### `toAsciiDigits()`

Replaces the digits of any script by 0–9: "۱۴۰۵" becomes "1405".

```ts
function toAsciiDigits(text: string | number): string;
```

### `findDateError()`

What is wrong with a date, or undefined if it exists. The month is 1-based.

```ts
function findDateError(system: CalendarSystemBase, year: number, month: number, day: number): 'year' | 'month' | 'day' | undefined;
```

### `isValidDate()`

Whether a date exists in a calendar. The month is 1-based.

```ts
function isValidDate(system: CalendarSystemBase, year: number, month: number, day: number): boolean;
```

```ts
interface ParseDateOptions {
  /** The order of the numbers, "YMD" by default. It is never guessed. */
  order?: 'YMD' | 'DMY' | 'MDY';
  /**
   * What a year of one or two digits means, such as `(year) => 1400 + year`. Without it,
   * a date with such a year gives null.
   */
  expandYear?: (year: number) => number;
}
```

### `parseDate()`

Reads a date of three numbers, such as "۱۴۰۵/۱۰/۱۱", with `/`, `-`, `.` or a space between
them, the same both times. The month is 1-based. Returns null if the text has any other
form or the date does not exist.

```ts
function parseDate(text: string, system: CalendarSystemBase, options?: ParseDateOptions): { year: number; month: number; day: number; } | null;
```

## helpers/intl

`import { … } from '@calidy/dayjs-calendarsystems/helpers/intl';`

```ts
interface FormatDateOptions extends Omit<Intl.DateTimeFormatOptions, 'calendar' | 'era' | 'numberingSystem' | 'timeZone' | 'timeZoneName'> {
  /** A language of `Intl`, "en" by default. Day.js does not need to have loaded it. */
  locale?: string;
  /**
   * A calendar of `Intl`, such as "islamic-umalqura". By default, that of the object.
   * "chinese" must be registered under this name, because some months of `Intl` are corrected.
   */
  calendar?: string;
  /** A numbering system of `Intl`, such as "latn", "arab" or "arabext". */
  numerals?: string;
  /** Whether to write the era. By default, only for the calendars "japanese" and "roc". */
  era?: boolean;
}
```

### `formatDate()`

Writes the date that an object shows, in the order that a language uses.

```ts
function formatDate(date: Dayjs, options?: FormatDateOptions): string;
```

```ts
interface FormatDualDateOptions extends Omit<FormatDateOptions, 'calendar'> {
  /** By default, the calendar of the object and "gregory". */
  calendars?: [first?: string, second?: string];
}
```

### `formatDualDate()`

Writes a date in two calendars, for example "11 Dey 1405 (1 January 2027)".

```ts
function formatDualDate(date: Dayjs, options?: FormatDualDateOptions): string;
```

### `getEra()`

The era of a date and the year in it, for example `{ name: "Reiwa", year: 9 }`.

```ts
function getEra(date: Dayjs, options?: { locale?: string; style?: 'long' | 'short' | 'narrow'; calendar?: string }): { name: string; year: number; };
```

### `getWeekdayNames()`

Names of the 7 weekdays from Sunday, as `.day()` counts them.

```ts
function getWeekdayNames(locale?: string, style?: 'long' | 'short' | 'narrow'): string[];
```

### `toNumerals()`

Writes the digits 0–9 of a text in a numbering system of `Intl`, such as "arabext".

```ts
function toNumerals(text: string | number, numberingSystem: string): string;
```

## helpers/weeks

`import { … } from '@calidy/dayjs-calendarsystems/helpers/weeks';`

```ts
interface WeekInfo {
  /** 0 = Sunday, as `.day()`. */
  firstDay: number;
  /** The days of the weekend, 0 = Sunday. */
  weekend: number[];
}
```

### `getWeekInfo()`

The first day of the week and the weekend of a region, such as "fa-IR", from CLDR.

```ts
function getWeekInfo(locale: string): WeekInfo;
```

### `startOfWeek()`

Start of the week of a date, as weeks start in the region.

```ts
function startOfWeek(date: Dayjs, locale: string): Dayjs;
```

### `endOfWeek()`

Last millisecond of the week of a date, as weeks start in the region.

```ts
function endOfWeek(date: Dayjs, locale: string): Dayjs;
```

### `isWeekend()`

Whether a date is on the weekend of the region.

```ts
function isWeekend(date: Dayjs, locale: string): boolean;
```

## Calendars

`import PersianCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/PersianCalendarSystem';`

Each is a class whose constructor takes a language for the names, `"en"` by default. They share these members of `@calidy/dayjs-calendarsystems/calendarSystems/CalendarSystemBase`:

### `locale`

The language of the names, if an object has none.

```ts
locale: string;
```

### `intlCalendar`

The calendar of `Intl`, or "gregory" if `Intl` does not have it.

```ts
intlCalendar: string;
```

### `convertFromGregorian()`

The date in this calendar. Of a `Date`, the local fields count.

```ts
convertFromGregorian(date: Date | DateLikeObject | DayjsLikeObject | string | number | undefined | null): { year: number; month: number; day: number; } | void;
```

### `convertToGregorian()`

The Gregorian date of a date in this calendar. Throws a RangeError for impossible values.

```ts
convertToGregorian(year: number, month: number, day: number): { year: number; month: number; day: number; } | void;
```

### `convertFromJulian()`

`[year, month, day]` of a Julian Day.

```ts
convertFromJulian(julianDay: number): [ number, number, number ];
```

### `convertToJulian()`

The Julian Day of a date and time in this calendar.

```ts
convertToJulian(year: number, month: number, day: number, hour?: number, minute?: number, second?: number): number;
```

### `monthNames()`

`calendarYear` is passed for calendars whose month names depend on the year.

```ts
monthNames(locale?: string, calendar?: string, firstMonthName?: string, calendarYear?: number): string[];
```

### `getLocalizedMonthName()`

The name of a month in the language of this calendar.

```ts
getLocalizedMonthName(monthIndex: number): string;
```

### `localeOverride()`

What `format()` uses in place of the names of the Day.js locale.

```ts
localeOverride(locale: string, calendarYear?: number): object;
```

### `validateDate()`

Any accepted value as a `Date`.

```ts
validateDate(date: Date | DateLikeObject | DayjsLikeObject | string | number | undefined | null): Date;
```

### `isLeapYear()`

Whether a year is a leap year.

```ts
isLeapYear?(year?: number | null): boolean;
```

### `firstMonth`

0-based index of the month that starts the year.

```ts
readonly firstMonth: number;
```

### `monthsInYear()`

Number of months in a year.

```ts
monthsInYear(year: number): number;
```

### `monthsBefore()`

Months between a fixed point and the start of the year. Override it if `monthsInYear()` varies.

```ts
monthsBefore(year: number): number;
```

### `normalizeMonth()`

Moves a month outside its year, such as month 12 of a year of 12, to the right year.

```ts
normalizeMonth(year: number, position: number): { year: number; position: number; };
```

### `daysInMonth()`

Number of days in a month. Throws a RangeError if the year does not have it.

```ts
daysInMonth(year: number, month: number): number;
```

### All classes

| Class | |
|---|---|
| `AmazighCalendarSystem` | The Amazigh (Berber) calendar. Its year starts on 14 January. |
| `BuddhistCalendarSystem` | The Thai Buddhist calendar: Gregorian months, and years that are 543 higher. |
| `CalendarSystemBase` | What every calendar has. Months are 0-based in all methods. |
| `ChineseCalendarSystem` | The Chinese calendar. Its months come from `Intl`, and from the official calendar where that is wrong. |
| `CopticCalendarSystem` | The Coptic calendar, with 13 months from Tout. |
| `DangiCalendarSystem` | The Korean calendar. It works like the Chinese one, with the months of ICU. |
| `EthiopianAmeteAlemCalendarSystem` | The Ethiopian calendar with years since the creation of the world, which are 5500 higher. |
| `EthiopianCalendarSystem` | The Ethiopian calendar, with 13 months. |
| `GregoryCalendarSystem` | The Gregorian calendar. The plugin registers it as "gregory". |
| `HebrewCalendarSystem` | The Hebrew calendar. Months count from Nisan, and the year starts with Tishri. |
| `HijriCalendarSystem` | The Umm al-Qura calendar of Saudi Arabia. |
| `IndianCalendarSystem` | The Indian National Calendar (Saka calendar), from Chaitra. |
| `IslamicCivilCalendarSystem` | The tabular Islamic calendar that starts on a Friday (civil epoch). |
| `IslamicTabularCalendarSystem` | The tabular Islamic calendar that starts on a Thursday (astronomical epoch), a day ahead of the civil one. |
| `JapaneseCalendarSystem` | The Japanese calendar. `year()` is the Gregorian year; `getEra()` of `helpers/intl` has the era. |
| `MarsCalendarSystem` | Mars Calendar System implementing the Darian calendar |
| `PersianCalendarSystem` | The Persian (Jalali) calendar. |
| `RocCalendarSystem` | The calendar of the Republic of China (Minguo): Gregorian months, and 1912 is the year 1. |

### Only in `ChineseCalendarSystem`

#### `getSexagenaryCycle()`

The place of a year in the cycle of 60, for example `{ cycleName: "Dīng-Wèi", … }` for 2027.

```ts
getSexagenaryCycle(year: number): SexagenaryCycle;
```

#### `getZodiacAnimal()`

The animal of a year in English, for example "Goat" for 2027.

```ts
getZodiacAnimal(year: number): string;
```

### Only in `MarsCalendarSystem`

#### `julianDayToMSD()`

Convert Julian Day to Mars Sol Date (MSD)

MSD is the number of sols since December 29, 1873. NASA uses it.

```ts
julianDayToMSD(julianDay: number): number;
```

#### `msdToJulianDay()`

Convert Mars Sol Date to Julian Day

```ts
msdToJulianDay(msd: number): number;
```

#### `solsInYear()`

Get the number of sols in a Mars year

```ts
solsInYear(year: number): number;
```

#### `msdToDarian()`

Convert Mars Sol Date to Darian calendar date

```ts
msdToDarian(msd: number): {
  year: number;
  month: number;
  day: number;
};
```

#### `darianToMSD()`

Convert Darian calendar date to Mars Sol Date

```ts
darianToMSD(year: number, month: number, day: number): number;
```

#### `weekdayName()`

Name of a sol in the week of Mars, which starts again every month.
`day()` and `format("dddd")` are about the week on Earth.

```ts
weekdayName(day: number): string;
```
