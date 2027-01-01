# Helpers

Functions for what people build with calendars. Each file is an import of its own. They read names, numerals and rules from
`Intl`, so they work in every language and need no locale of Day.js.

The examples continue this one:

```javascript
import dayjs from 'dayjs';
import calendarSystems from '@calidy/dayjs-calendarsystems';
import PersianCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/PersianCalendarSystem';

dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem('persian', new PersianCalendarSystem());

const date = dayjs('2027-01-01T18:30').toCalendarSystem('persian');
```

## Dates in any language

```javascript
import {
  formatDate, formatDualDate, getEra, getWeekdayNames, toNumerals,
} from '@calidy/dayjs-calendarsystems/helpers/intl';

formatDate(date);                                                 // 'Dey 11, 1405'
formatDate(date, { locale: 'fa' });                               // '۱۱ دی ۱۴۰۵'
formatDate(date, { locale: 'en-GB', month: 'long', day: 'numeric' }); // '11 Dey'
formatDate(date, { locale: 'en-GB', dateStyle: 'short' });        // '11/10/1405'
```

`formatDate()` takes the options of
[`Intl.DateTimeFormat`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat/DateTimeFormat#options)
and these:

| Option | Meaning | Default |
|---|---|---|
| `locale` | A language | `"en"` |
| `calendar` | A calendar of `Intl` | That of the object |
| `numerals` | `"latn"`, `"arab"`, `"arabext"`, `"deva"` … | Those of the language |
| `era` | Whether to write the era | Only for `japanese` and `roc` |

It writes the date and time that the object shows. For another time zone, use `.tz()` first. The exact text comes from the
version of ICU in the runtime, so use it to show dates and not to store them.

It throws a `RangeError` if `Intl` does not know the calendar, as for Mars and Amazigh, because `Intl` would write a
Gregorian date without a warning. `calendar: 'chinese'` needs the [Chinese calendar](calendars/chinese.md#corrected-months)
registered as `chinese`, which corrects some months of `Intl`.

### Two calendars

```javascript
formatDualDate(date, { locale: 'en-GB' });      // '11 Dey 1405 (1 January 2027)'
formatDualDate(date, { locale: 'fa' });         // '۱۱ دی ۱۴۰۵ (۱ ژانویهٔ ۲۰۲۷)'

const calendars = ['gregory', 'islamic-umalqura'];
formatDualDate(date, { locale: 'en-GB', calendars });   // '1 January 2027 (23 Rajab 1448)'
```

### Numerals, eras and names of weekdays

```javascript
toNumerals(date.format('YYYY/MM/DD'), 'arabext');   // '۱۴۰۵/۱۰/۱۱'
toNumerals(25, 'deva');                             // '२५'

getEra(date);                                       // { name: 'AP', year: 1405 }
getEra(dayjs('2027-01-01'), { calendar: 'japanese' }); // { name: 'Reiwa', year: 9 }

getWeekdayNames('en', 'short');                     // ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
getWeekdayNames('fa', 'narrow');                    // ['ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش']
```

### With `format()`

`format()` has the tokens of Day.js, and they work in every calendar:

| Token | Result |
|---|---|
| `YYYY`, `YY` | Year of the calendar |
| `M`, `MM` | Number of the month |
| `MMM`, `MMMM` | Name of the month |
| `D`, `DD` | Day of the month |
| `d`, `dd`, `ddd`, `dddd` | Weekday |
| `H`, `h`, `m`, `s`, `SSS`, `A`, `Z` | Time, as without a calendar |

Names are in the language of `.locale()`, which you must load. Digits are always 0–9. For another language or
other digits, use `formatDate()` and `toNumerals()`.

## Date pickers

```javascript
import { getMonthGrid, getYearMonths } from '@calidy/dayjs-calendarsystems/helpers/grid';

const weeks = getMonthGrid(date, { locale: 'fa-IR' });  // weeks start on Saturday
weeks.length;                                // 5
weeks[0].map(({ day }) => day);              // [28, 29, 30, 1, 2, 3, 4]
weeks[0].map(({ isInMonth }) => isInMonth);  // [false, false, false, true, true, true, true]
weeks[0][3].date.format('D MMMM YYYY');      // '1 Dey 1405'

const months = getYearMonths(date, { locale: 'fa' });
months.length;                               // 12, and 13 in some years of other calendars
months[9].name;                              // 'دی'
months[9].days;                              // 30
```

Weeks start on the first day of the region in `locale`, or on `firstDay`, where 0 is Sunday. Without either of them
`getMonthGrid()` throws, because there is no first day that is right everywhere:

```javascript
getMonthGrid(date, { firstDay: 0 })[0].map(({ day }) => day);   // [29, 30, 1, 2, 3, 4, 5]
getMonthGrid(date);                                             // throws TypeError
```

A grid has as many weeks as the month needs. With `weeks: 6` it always has six, so that its height does not change.
The [recipe](recipes.md#a-date-picker) has a whole date picker.

## Weeks

The first day of the week and the weekend depend on the region and not on the calendar.

```javascript
import {
  getWeekInfo, startOfWeek, endOfWeek, isWeekend,
} from '@calidy/dayjs-calendarsystems/helpers/weeks';

getWeekInfo('fa-IR');                                        // { firstDay: 6, weekend: [5] }
getWeekInfo('ar-SA');                                        // { firstDay: 0, weekend: [5, 6] }
getWeekInfo('fr');                                           // { firstDay: 1, weekend: [6, 0] }

startOfWeek(date, 'fa-IR').format('dddd, D MMMM');           // 'Saturday, 5 Dey'
endOfWeek(date, 'fa-IR').format('dddd, D MMMM');             // 'Friday, 11 Dey'
isWeekend(date, 'fa-IR');                                    // true
isWeekend(date, 'en-GB');                                    // false
```

`startOf('week')` still follows the locale of Day.js, as without this plugin.

The data comes from `Intl`. In runtimes without `getWeekInfo()`, such as Firefox before version 153, a table of
the package is used, which is a copy of CLDR.

## What users type

```javascript
import {
  parseDate, findDateError, isValidDate, toAsciiDigits,
} from '@calidy/dayjs-calendarsystems/helpers/input';

const persian = date.getCalendarSystem();

parseDate('۱۴۰۵/۱۰/۱۱', persian);              // { year: 1405, month: 10, day: 11 }
parseDate('11-10-1405', persian, { order: 'DMY' });  // { year: 1405, month: 10, day: 11 }
parseDate('1405/10/31', persian);             // null, because Dey has 30 days
parseDate('1405/-1/5', persian);              // null

findDateError(persian, 1405, 10, 31);         // 'day'
findDateError(persian, 1405, 13, 1);          // 'month'
isValidDate(persian, 1404, 12, 30);           // false, 1404 is not a leap year
toAsciiDigits('۱۴۰۵');                         // '1405'
```

Months count from 1 here. `parseDate()` reads exactly this form, and returns `null` for everything else:

- three numbers, in digits of any script: a year of up to 6 digits, and a month and a day of 1 or 2
- between them `/`, `-`, `.` or one space, the same both times
- white space before and after, and the invisible marks of the writing direction, are ignored

You say in which order the fields are. It is never guessed, because `01/02/1405` has two meanings. A year of one or two digits
is not guessed either. Say what it means, or the result is `null`:

```javascript
parseDate('05/10/11', persian);                                             // null
parseDate('05/10/11', persian, { expandYear: (year) => 1400 + year });      // { year: 1405, month: 10, day: 11 }
```

To get a Day.js object:

```javascript
const typed = parseDate('۱۴۰۵/۱۰/۱۱', persian);
dayjs.fromCalendarSystem('persian', typed.year, typed.month, typed.day).format('YYYY-MM-DD');  // '2027-01-01'
```

## A list of all calendars

For a menu, without importing the calendars:

```javascript
import { supportedCalendars } from '@calidy/dayjs-calendarsystems/helpers/calendars';

supportedCalendars().length;                  // 17, with the Gregorian one
supportedCalendars().find(({ name }) => name === 'hijri');
// → name, className: HijriCalendarSystem, intlCalendar: islamic-umalqura

// Names for the menu, in the language of the reader
const names = new Intl.DisplayNames('en', { type: 'calendar' });
names.of('persian');                          // 'Persian Calendar'
```
