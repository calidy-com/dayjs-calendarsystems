# Korean calendar (Dangi)

The traditional calendar of Korea, for Seollal and Chuseok. It works like the [Chinese calendar](chinese.md),
and is calculated for the time in Korea. In some years a month starts on another day.

```javascript
import dayjs from 'dayjs';
import calendarSystems from '@calidy/dayjs-calendarsystems';
import DangiCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/DangiCalendarSystem';

dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem('dangi', new DangiCalendarSystem());

const date = dayjs('2027-01-01').toCalendarSystem('dangi');
date.format('D MMMM YYYY');                                           // '24 Eleventh Month 2026'

// Seollal, the new year
dayjs.fromCalendarSystem('dangi', 2027, 1, 1).format('YYYY-MM-DD');   // '2027-02-07'
```

## Facts

| | |
|---|---|
| Kind | Lunisolar. 12 months, or 13 in a leap year |
| Numbers of years | The Gregorian year in which the year starts, as `relatedYear` of `Intl` |
| Numbers of months | By position. After a leap month they are one higher than the name |
| Range | Gregorian years 2 to 4000 |
| Calendar of `Intl` | `dangi` |
| Source of truth | ICU, which the code reads through `Intl`. Without that data it throws |

## Accuracy

Months come from ICU. The comparison covers the arithmetic around them, for 73,767 days from 10 February 1899
to 28 January 2101, in both directions. There are no differences.

These dates are not verified against an official table. ICU is [wrong in some months](chinese.md#corrected-months) of the Chinese
calendar, and can be wrong here in the same way, when a new moon is close to midnight in Korea.

## Years

`year()` is the Gregorian year in which the year starts. For the Dangi era, add 2333: 2027 is the year 4360.
