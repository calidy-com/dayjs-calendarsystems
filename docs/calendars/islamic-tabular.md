# Islamic calendar, tabular

An Islamic calendar with a fixed rule instead of observations or a table. Its first day was a Thursday,
so its dates are always one day ahead of the [civil](islamic-civil.md) calendar.

```javascript
import dayjs from 'dayjs';
import calendarSystems from '@calidy/dayjs-calendarsystems';
import IslamicTabularCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/IslamicTabularCalendarSystem';

dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem('islamic-tabular', new IslamicTabularCalendarSystem());

const date = dayjs('2027-01-01').toCalendarSystem('islamic-tabular');
date.format('D MMMM YYYY');       // '23 Rajab 1448'
date.isLeapYear();                // false
date.daysInMonth();               // 30
```

## Facts

| | |
|---|---|
| Kind | Lunar. Months of 30 and 29 days in turn. The last has 30 in a leap year |
| Leap years | 11 in 30 years: the years 2, 5, 7, 10, 13, 16, 18, 21, 24, 26 and 29 of the cycle |
| First day | 15 July 622 in the Julian calendar |
| Calendar of `Intl` | `islamic-tbla` |
| Source of truth | The rule above |

## Accuracy

Compared with the `islamic-tbla` calendar of [ICU](https://icu.unicode.org/) for 255,853 days, from 17 June 1700 to 16 December 2400: every day
in both directions, and every month length and leap year. There are no differences.

Dates that depend on seeing the moon can differ by a day or two.
[Which Islamic calendar?](hijri.md#which-islamic-calendar)
