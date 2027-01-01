# Ethiopian calendar

The calendar of Ethiopia. It has 13 months, and its years are 7 or 8 behind.

```javascript
import dayjs from 'dayjs';
import calendarSystems from '@calidy/dayjs-calendarsystems';
import EthiopianCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/EthiopianCalendarSystem';

dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem('ethiopian', new EthiopianCalendarSystem());

const date = dayjs('2027-01-01').toCalendarSystem('ethiopian');
date.format('D MMMM YYYY');                                              // '23 Tahsas 2019'

// Enkutatash, the new year
dayjs.fromCalendarSystem('ethiopian', 2020, 1, 1).format('YYYY-MM-DD');  // '2027-09-12'

// The 13th month
date.endOf('year').format('D MMMM YYYY');                                // '6 Pagumen 2019'
```

## Facts

| | |
|---|---|
| Kind | Solar. 12 months of 30 days, and Pagumen with 5 or 6 |
| New year | 1 Meskerem, 11 or 12 September in this century |
| Leap years | Every fourth: 2015, 2019, 2023 |
| Hours | Those of Day.js. Many people in Ethiopia count them from 6 in the morning |
| Calendar of `Intl` | `ethiopic` |
| Source of truth | The rules above |

## Accuracy

Compared with the `ethiopic` calendar of [ICU](https://icu.unicode.org/) for 73,780 days, from 11 September 1899 to 11 September 2101: every day
in both directions, and every month length and leap year. There are no differences.

For years since the creation of the world, use [Amete Alem](ethiopian-amete-alem.md).
