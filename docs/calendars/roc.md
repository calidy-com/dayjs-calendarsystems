# Minguo calendar (ROC)

The calendar of Taiwan: Gregorian months and days, and years since 1912.

```javascript
import dayjs from 'dayjs';
import calendarSystems from '@calidy/dayjs-calendarsystems';
import RocCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/RocCalendarSystem';

dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem('roc', new RocCalendarSystem());

import { formatDate } from '@calidy/dayjs-calendarsystems/helpers/intl';

const date = dayjs('2027-01-01').toCalendarSystem('roc');
date.year();                                                      // 116
formatDate(date, { locale: 'zh-TW' });                            // '民國116年1月1日'
dayjs.fromCalendarSystem('roc', 116, 10, 10).format('YYYY-MM-DD');  // '2027-10-10'
```

## Facts

| | |
|---|---|
| Kind | Solar. The Gregorian year minus 1911 |
| Before 1912 | Years 0, −1 and so on. `Intl` counts them from 1 in another era |
| Calendar of `Intl` | `roc` |
| Source of truth | The rule above |

## Accuracy

Compared with the `roc` calendar of [ICU](https://icu.unicode.org/) for 178,239 days, from 1 January 1912 to 31 December 2399: every day
in both directions, and every month length and leap year. There are no differences.

`format('YYYY')` writes four digits, `0116`. Use `formatDate()` or `date.year()` for text.
