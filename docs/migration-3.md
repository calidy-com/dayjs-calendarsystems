# From version 2 to 3

Version 3 corrects wrong dates, and gives every object its own calendar instead of changing Day.js for the whole program. Most
programs need no change in their code. They need a look at **time zones of calendar objects** and at **dates that they stored**.

## Checklist

1. Do you call `.tz()`, `.utc()`, `.utcOffset()` or `.local()` on a date with a calendar? They
   [keep the calendar now](#time-zones-keep-the-calendar), without an error or a warning.
2. Do you store converted dates? [Convert them again](#dates-that-were-wrong).
3. Search for `setDefault`, `dayjs.toCalendarSystem` and `.day(` with an argument.
4. Do you use Chinese, Mars or Hebrew dates? Their [numbers of years or months](#numbers-of-years-and-months) changed.
5. Do you import files that the documentation does not name? See [imports](#imports).

The examples use this setup:

```javascript
import dayjs from 'dayjs';
import timezone from 'dayjs/plugin/timezone.js';
import utc from 'dayjs/plugin/utc.js';
import calendarSystems from '@calidy/dayjs-calendarsystems';
import AmazighCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/AmazighCalendarSystem';
import ChineseCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/ChineseCalendarSystem';
import HebrewCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/HebrewCalendarSystem';
import MarsCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/MarsCalendarSystem';
import PersianCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/PersianCalendarSystem';

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem('amazigh', new AmazighCalendarSystem());
dayjs.registerCalendarSystem('chinese', new ChineseCalendarSystem());
dayjs.registerCalendarSystem('hebrew', new HebrewCalendarSystem());
dayjs.registerCalendarSystem('mars', new MarsCalendarSystem());
dayjs.registerCalendarSystem('persian', new PersianCalendarSystem());

const date = dayjs('2027-01-01T18:30').toCalendarSystem('persian');
```

## Time zones keep the calendar

In version 2, `.tz()`, `.utc()`, `.utcOffset()` and `.local()` returned a Gregorian object. Now they return one in the same
calendar. The code runs as before, and **the text and the numbers are different**:

```javascript
const persianDate = dayjs('2024-10-15T12:00:00Z').toCalendarSystem('persian');
```

| | Version 2 | Version 3 |
|---|---|---|
| `persianDate.tz('Asia/Tehran').format('YYYY-MM-DD')` | `2024-10-15` | `1403-07-24` |
| `persianDate.utc().format('YYYY-MM-DD')` | `2024-10-15` | `1403-07-24` |
| `persianDate.utcOffset(210).format('YYYY-MM-DD')` | `2024-10-15` | `1403-07-24` |
| `persianDate.local().format('YYYY-MM-DD')` | `2024-10-15` | `1403-07-24` |
| `persianDate.tz('Asia/Tehran').year()` | `2024` | `1403` |

This matters most where such a text goes to a database or an API. To get a Gregorian date, say so:

```javascript
persianDate.tz('Asia/Tehran').format('YYYY-MM-DD');                                // '1403-07-24'
persianDate.utc().format('YYYY-MM-DD');                                            // '1403-07-24'
persianDate.utcOffset(210).format('YYYY-MM-DD');                                   // '1403-07-24'
persianDate.local().format('YYYY-MM-DD');                                          // '1403-07-24'
persianDate.tz('Asia/Tehran').year();                                              // 1403
persianDate.tz('Asia/Tehran').toCalendarSystem('gregory').format('YYYY-MM-DD');    // '2024-10-15'
```

`.toISOString()`, `.valueOf()`, `.unix()` and `.toDate()` do not depend on the calendar, and did not change.

## Dates that were wrong

| | Version 2 | Version 3 |
|---|---|---|
| Hijri, Persian, Ethiopian | Could be wrong, mostly when converting to Gregorian | Equal ICU |
| Chinese | Approximate | Equal the official calendar from 1901 to 2100, and otherwise ICU. [Some months differ](calendars/chinese.md#corrected-months) from `Intl` |
| Mars | Converted back one or two days early | Convert back to the same date |
| Amazigh | Two rules for leap years that disagreed | A year is leap if the Gregorian year in which it starts is leap. Dates after the second month can move by a day |
| `dayjs.fromCalendarSystem()` | Could be a day off, and ignored the time | Exact, with the time |

If you stored Gregorian dates and converted them only to show them, there is nothing to do. If you stored dates of another calendar, convert
them again from their Gregorian date.

```javascript
dayjs.fromCalendarSystem('persian', 1405, 10, 11, 18, 30).format('YYYY-MM-DD HH:mm');   // '2027-01-01 18:30'
```

## One calendar for each object

| Version 2 | Version 3 |
|---|---|
| `dayjs.toCalendarSystem.setDefault('persian')` set the calendar of `.toCalendarSystem()` for the whole program | Throws |
| `dayjs.toCalendarSystem('persian')` had no effect | Throws |
| `.toCalendarSystem()` used that default | It returns a Gregorian object |
| `add()`, `startOf()`, `clone()`, `locale()`, `date()` and others were replaced for all objects | Objects without a calendar use the code of Day.js |
| `.locale()` changed the names of the months for all objects with that locale | It changes only its object |

Keep the calendar in a setting, and pass it:

```javascript
const calendar = 'persian';
dayjs('2027-01-01').toCalendarSystem(calendar).format('D MMMM YYYY');   // '11 Dey 1405'
dayjs('2027-01-01').format('D MMMM YYYY');                              // '1 January 2027'
dayjs.toCalendarSystem.setDefault('persian');                           // throws Error
```

## Calculations as in Day.js

| | Version 2 | Version 3 |
|---|---|---|
| `day(n)` | Set the day of the month | Sets the weekday. `date(n)` sets the day of the month |
| `add(n, 'day')`, `add(n, 'week')` | Went to midnight | Keep the time of day |
| With `tz()` and `utc()` | The date was that of the time zone of the server | It is that of the time zone of the object |
| Impossible values | Wrong dates, `NaN`, or a loop without end | Conversions throw a `RangeError`, objects become invalid |

```javascript
date.day(6).format('dddd, D MMMM');                      // 'Saturday, 12 Dey'
date.date(6).format('dddd, D MMMM');                     // 'Sunday, 6 Dey'
date.add(1, 'day').format('D MMMM, HH:mm');              // '12 Dey, 18:30'
date.add(NaN, 'day').isValid();                          // false
dayjs.fromCalendarSystem('persian', 1405.5, 1, 1);       // throws RangeError
```

## Numbers of years and months

| | Version 2 | Version 3 |
|---|---|---|
| Chinese years | Counted from 2637 BCE: 4662 | The Gregorian year in which they start: 2025 |
| Chinese months | 1 to 12 | By position. After a leap month they are one higher, and a year can have 13 |
| Mars years | Counted from 1873: 2024 was 79 | Counted from 1609: 2024 is 220 |
| `dddd` on Mars | Name of the sol | Weekday on Earth. `weekdayName()` has the name of the sol |
| Start of the Hebrew year | 1 Nisan | 1 Tishri. Months still count from Nisan, so Tishri is `month()` 6 |

```javascript
dayjs('2025-08-01').toCalendarSystem('chinese').format('YYYY-MM-DD');        // '2025-07-08'
dayjs('2025-08-01').toCalendarSystem('chinese').format('MMMM');              // 'Sixth Monthbis', as ICU calls the leap month
dayjs('2024-06-01').toCalendarSystem('mars').year();                         // 220
dayjs('2027-01-01').toCalendarSystem('hebrew').startOf('year').format('D MMMM YYYY, M');   // '1 Tishri 5787, 7'
dayjs.getRegisteredCalendarSystem('chinese').getSexagenaryCycle(2025).cycleName;           // 'Yǐ-Sì'
```

## Imports

- The package now has an `exports` map, and every path in the documentation works with and without `.js`. Other files, such as those in
  `types/`, can no longer be imported.
- In TypeScript, `CalendarSystemBase` was a named export that did not exist in JavaScript. It is the default export:

```typescript
import CalendarSystemBase from '@calidy/dayjs-calendarsystems/calendarSystems/CalendarSystemBase';

const system: CalendarSystemBase = new PersianCalendarSystem();
system.daysInMonth(1405, 11);   // 29
```

## New

[Eight more calendars](calendars/README.md) — Korean, Indian, Japanese, Buddhist, Minguo, Coptic and two Islamic ones — and the
Amete Alem years of Ethiopia, [helpers](helpers.md) for languages, date pickers, weeks and input, and ES modules
that bundlers can shake.
