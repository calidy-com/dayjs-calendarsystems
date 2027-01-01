# Indian National Calendar

The civil calendar of India since 1957, also called Saka. The government uses it next to the Gregorian one.

```javascript
import dayjs from 'dayjs';
import calendarSystems from '@calidy/dayjs-calendarsystems';
import IndianCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/IndianCalendarSystem';

dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem('indian', new IndianCalendarSystem());

const date = dayjs('2027-01-01').toCalendarSystem('indian');
date.format('D MMMM YYYY');                                            // '11 Pausa 1948'

// The new year
dayjs.fromCalendarSystem('indian', 1949, 1, 1).format('YYYY-MM-DD');   // '2027-03-22'
```

## Facts

| | |
|---|---|
| Kind | Solar. 365 or 366 days in 12 months of 30 or 31 |
| New year | 1 Chaitra, 22 March, or 21 March in a leap year |
| Leap years | Those of the Gregorian year in which the year starts |
| Calendar of `Intl` | `indian` |
| Source of truth | The rules of the calendar reform |

## Accuracy

Compared with the `indian` calendar of [ICU](https://icu.unicode.org/) for 255,669 days, from 22 March 1700 to 20 March 2400: every day
in both directions, and every month length and leap year. There are no differences.

It is not a calendar of Hindu festivals. Those follow lunisolar calendars that differ by region.
