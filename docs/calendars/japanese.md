# Japanese calendar

Gregorian months and days, with years that count from the start of an era, such as Reiwa.

```javascript
import dayjs from 'dayjs';
import calendarSystems from '@calidy/dayjs-calendarsystems';
import JapaneseCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/JapaneseCalendarSystem';

dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem('japanese', new JapaneseCalendarSystem());

import { formatDate, getEra } from '@calidy/dayjs-calendarsystems/helpers/intl';

const date = dayjs('2027-01-01').toCalendarSystem('japanese');
formatDate(date, { locale: 'ja' });               // '令和9年1月1日'
getEra(date);                                     // { name: 'Reiwa', year: 9 }
getEra(date, { locale: 'ja' });                   // { name: '令和', year: 9 }

// An era can start on any day
getEra(dayjs('2019-04-30'), { calendar: 'japanese' });   // { name: 'Heisei', year: 31 }
getEra(dayjs('2019-05-01'), { calendar: 'japanese' });   // { name: 'Reiwa', year: 1 }

date.year();                                      // 2027, the Gregorian year
```

## Facts

| | |
|---|---|
| Kind | Solar, the same as the Gregorian calendar |
| `year()` and `YYYY` | The Gregorian year. A year within an era cannot be compared or added to |
| Eras | `getEra()` and `formatDate()` |
| Calendar of `Intl` | `japanese` |
| Source of truth | ICU for the eras |

## Accuracy

Compared with the `japanese` calendar of [ICU](https://icu.unicode.org/) for 192,482 days, from 1 January 1873 to 31 December 2399: every day
in both directions, and every month length and leap year. There are no differences.

Japan used another calendar before 1873, which this one does not show. A new era needs a new version of ICU in the runtime.
