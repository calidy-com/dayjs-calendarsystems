# Coptic calendar

The calendar of the Coptic Orthodox Church. Years count from 284, the era of the martyrs.

```javascript
import dayjs from 'dayjs';
import calendarSystems from '@calidy/dayjs-calendarsystems';
import CopticCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/CopticCalendarSystem';

dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem('coptic', new CopticCalendarSystem());

const date = dayjs('2027-01-01').toCalendarSystem('coptic');
date.format('D MMMM YYYY');                                           // '23 Kiahk 1743'

// Nayrouz, the new year
dayjs.fromCalendarSystem('coptic', 1744, 1, 1).format('YYYY-MM-DD');  // '2027-09-12'
```

## Facts

| | |
|---|---|
| Kind | Solar. 12 months of 30 days, and Nasie with 5 or 6 |
| New year | 1 Tout, 11 or 12 September in this century |
| Leap years | Every fourth: 1739, 1743, 1747 |
| Calendar of `Intl` | `coptic` |
| Source of truth | The rules above |

## Accuracy

Compared with the `coptic` calendar of [ICU](https://icu.unicode.org/) for 255,675 days, from 9 September 1700 to 13 September 2400: every day
in both directions, and every month length and leap year. There are no differences.
