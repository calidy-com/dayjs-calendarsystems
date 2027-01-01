# Amazigh calendar (Berber)

The agricultural calendar of North Africa. Its year starts with Yennayer, and years count from 950 BCE.

```javascript
import dayjs from 'dayjs';
import calendarSystems from '@calidy/dayjs-calendarsystems';
import AmazighCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/AmazighCalendarSystem';

dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem('amazigh', new AmazighCalendarSystem());

const date = dayjs('2027-01-01').toCalendarSystem('amazigh');
date.format('D MMMM YYYY');                                              // '19 Dujember 2976'

// Yennayer, the new year
dayjs.fromCalendarSystem('amazigh', 2977, 1, 1).format('YYYY-MM-DD');    // '2027-01-14'
```

## Facts

| | |
|---|---|
| Kind | Solar, with the months of the Julian calendar |
| New year | 1 Yennayer, always 14 January here |
| Leap years | A year is leap if the Gregorian year in which it starts is leap |
| Calendar of `Intl` | None, so `formatDate()` throws. `format()` works |
| Source of truth | The rules above |

## Accuracy

No authority publishes this calendar and ICU does not have it, so there is nothing to compare with. The tests check that
every date converts back to itself.

- Algeria celebrates Yennayer on 12 January, and Morocco on 14 January. This calendar uses the 14th.
- The Julian calendar moves away from the Gregorian one by a day in most centuries. This calendar stays at 14 January, so it
  is right from 1901 to 2100 for those who follow the Julian calendar.
