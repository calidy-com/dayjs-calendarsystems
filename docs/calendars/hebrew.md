# Hebrew calendar

The calendar of Jewish holidays, and an official calendar of Israel. Months follow the moon, and a 13th month
in 7 of 19 years keeps them in their season.

```javascript
import dayjs from 'dayjs';
import calendarSystems from '@calidy/dayjs-calendarsystems';
import HebrewCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/HebrewCalendarSystem';

dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem('hebrew', new HebrewCalendarSystem());

const date = dayjs('2027-01-01').toCalendarSystem('hebrew');
date.format('D MMMM YYYY');                                          // '22 Tevet 5787'
date.isLeapYear();                                                   // true, it has Adar I and Adar II

// Months count from Nisan, so Passover is 15 of month 1, and the year starts with month 7
dayjs.fromCalendarSystem('hebrew', 5787, 1, 15).format('YYYY-MM-DD');  // '2027-04-22'
dayjs.fromCalendarSystem('hebrew', 5788, 7, 1).format('YYYY-MM-DD');   // '2027-10-02'
date.startOf('year').format('D MMMM YYYY');                            // '1 Tishri 5787'
```

## Facts

| | |
|---|---|
| Kind | Lunisolar. 12 or 13 months, 353 to 385 days |
| New year | 1 Tishri, in September or October |
| Numbers of months | Nisan is 1, and Tishri is 7 (`month()` 6). ICU counts from Tishri |
| Start of a day | Midnight, as in Day.js. In the tradition it is the sunset before |
| Calendar of `Intl` | `hebrew` |
| Source of truth | The fixed arithmetic rules of the calendar |

## Accuracy

Compared with the `hebrew` calendar of [ICU](https://icu.unicode.org/) for 73,798 days, from 5 September 1899 to 23 September 2101: every day
in both directions, and every month length and leap year. There are no differences.

## Hebrew numerals

```javascript
import { formatDate } from '@calidy/dayjs-calendarsystems/helpers/intl';

formatDate(date, { locale: 'he' });                       // 'כ״ב בטבת תשפ״ז'
formatDate(date, { locale: 'he', numerals: 'latn' });     // '22 בטבת 5787'
```
