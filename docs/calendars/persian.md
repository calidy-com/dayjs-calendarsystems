# Persian calendar

The calendar of Iran and Afghanistan, also called Jalali or Shamsi. The year starts on the day of the
spring equinox, Nowruz.

```javascript
import dayjs from 'dayjs';
import calendarSystems from '@calidy/dayjs-calendarsystems';
import PersianCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/PersianCalendarSystem';

dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem('persian', new PersianCalendarSystem());

const date = dayjs('2027-01-01').toCalendarSystem('persian');
date.format('D MMMM YYYY');                                            // '11 Dey 1405'
date.daysInMonth();                                                    // 30

// The next Nowruz
dayjs.fromCalendarSystem('persian', 1406, 1, 1).format('YYYY-MM-DD');  // '2027-03-21'

// Esfand has 30 days in a leap year
const system = date.getCalendarSystem();
[1403, 1404, 1408].map((year) => system.daysInMonth(year, 11));        // [30, 29, 30]
```

## Facts

| | |
|---|---|
| Kind | Solar. 6 months of 31 days, 5 of 30, and Esfand with 29 or 30 |
| New year | 1 Farvardin, 20 or 21 March in this century |
| Calendar of `Intl` | `persian` |
| Source of truth | The leap years of ICU. The code has the rules, so it does not need `Intl` to convert |

## Accuracy

Compared with the `persian` calendar of [ICU](https://icu.unicode.org/) for 73,779 days, from 21 March 1899 to 20 March 2101: every day
in both directions, and every month length and leap year. There are no differences.

Outside these years the same calculation goes on. The equinox decides in Iran, so for the far future an
official calendar can differ by a day.

## Names in Persian

`formatDate()` needs no locale of Day.js. `format()` uses it if you load it:

```javascript
import 'dayjs/locale/fa.js';
import { formatDate } from '@calidy/dayjs-calendarsystems/helpers/intl';

formatDate(date, { locale: 'fa', dateStyle: 'full' });   // '۱۴۰۵ دی ۱۱, جمعه'
date.locale('fa').format('D MMMM YYYY');                 // '11 دی 1405'
```
