# Buddhist calendar

The calendar of Thailand: Gregorian months and days, and years that are 543 higher.

```javascript
import dayjs from 'dayjs';
import calendarSystems from '@calidy/dayjs-calendarsystems';
import BuddhistCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/BuddhistCalendarSystem';

dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem('buddhist', new BuddhistCalendarSystem());

import { formatDate } from '@calidy/dayjs-calendarsystems/helpers/intl';

const date = dayjs('2027-01-01').toCalendarSystem('buddhist');
date.format('D MMMM YYYY');                                             // '1 January 2570'
formatDate(date, { locale: 'th' });                                     // '1 มกราคม 2570'
dayjs.fromCalendarSystem('buddhist', 2570, 4, 13).format('YYYY-MM-DD'); // '2027-04-13'
```

## Facts

| | |
|---|---|
| Kind | Solar. The Gregorian year plus 543 |
| New year | 1 January. In Thailand that is so since 1941. From 1889 to 1940 it was 1 April |
| Calendar of `Intl` | `buddhist` |
| Source of truth | The rule above |

## Accuracy

Compared with the `buddhist` calendar of [ICU](https://icu.unicode.org/) for 255,669 days, from 1 January 1700 to 31 December 2399: every day
in both directions, and every month length and leap year. There are no differences.

Before 15 October 1582 ICU changes to Julian months. This calendar stays Gregorian, as `Date` does.
