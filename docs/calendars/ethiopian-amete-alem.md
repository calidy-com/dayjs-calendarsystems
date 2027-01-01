# Ethiopian calendar, Amete Alem

The [Ethiopian calendar](ethiopian.md) with the older count of years, since the creation of the world.
Months and days are the same, and years are 5500 higher.

```javascript
import dayjs from 'dayjs';
import calendarSystems from '@calidy/dayjs-calendarsystems';
import EthiopianAmeteAlemCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/EthiopianAmeteAlemCalendarSystem';

dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem('ethiopian-amete-alem', new EthiopianAmeteAlemCalendarSystem());

const date = dayjs('2027-01-01').toCalendarSystem('ethiopian-amete-alem');
date.format('D MMMM YYYY');       // '23 Tahsas 7519'
date.isLeapYear();                // true
```

## Facts

| | |
|---|---|
| Kind | Solar. 12 months of 30 days, and Pagumen with 5 or 6 |
| Calendar of `Intl` | `ethioaa`, also called `ethiopic-amete-alem` |
| Source of truth | The rules of the Ethiopian calendar |

## Accuracy

Compared with the `ethioaa` calendar of [ICU](https://icu.unicode.org/) for 255,675 days, from 9 September 1700 to 13 September 2400: every day
in both directions, and every month length and leap year. There are no differences.
