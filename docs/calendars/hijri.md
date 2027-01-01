# Hijri calendar (Umm al-Qura)

The calendar of Saudi Arabia, which many apps also use for religious dates. It is a calculated lunar
calendar: the months are published years ahead.

```javascript
import dayjs from 'dayjs';
import calendarSystems from '@calidy/dayjs-calendarsystems';
import HijriCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/HijriCalendarSystem';

dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem('hijri', new HijriCalendarSystem());

const date = dayjs('2027-01-01').toCalendarSystem('hijri');
date.format('D MMMM YYYY');                                          // '23 Rajab 1448'

// Ramadan is the ninth month
const ramadan = dayjs.fromCalendarSystem('hijri', 1448, 9, 1);
ramadan.format('YYYY-MM-DD');                                        // '2027-02-08'
ramadan.toCalendarSystem('hijri').daysInMonth();                     // 29
ramadan.toCalendarSystem('hijri').month();                           // 8, because months count from 0
```

## Facts

| | |
|---|---|
| Kind | Lunar. 12 months of 29 or 30 days, 354 or 355 days in a year |
| New year | 1 Muharram, 10 or 11 days earlier every solar year |
| Calendar of `Intl` | `islamic-umalqura` |
| Source of truth | The table of ICU for AH 1300 to 1600 (12 November 1882 to 25 November 2174). It is part of the code |
| Outside the table | The [civil calendar](islamic-civil.md), as in ICU |

## Accuracy

Compared with the `islamic-umalqura` calendar of [ICU](https://icu.unicode.org/) for 127,572 days, from 6 November 1850 to 15 February 2200: every day
in both directions, and every month length and leap year. There are no differences.

The table was not compared with what Saudi Arabia publishes, and for future years that can still change.

## Which Islamic calendar?

There is no single one, so the package never chooses for you.

| You need | Use |
|---|---|
| Dates as in Saudi Arabia | `HijriCalendarSystem` |
| A fixed rule that gives the same dates everywhere | [`IslamicCivilCalendarSystem`](islamic-civil.md) or [`IslamicTabularCalendarSystem`](islamic-tabular.md) |
| The day on which a country starts Ramadan | No calculation. Many countries decide when the moon is seen, and differ by a day or two |

If your users need such a correction, let them set it, and add it before you convert:

```javascript
const shown = (day, correction) => dayjs(day).add(correction, 'day').toCalendarSystem('hijri');
shown('2027-01-01', 0).format('D MMMM');     // '23 Rajab'
shown('2027-01-01', -1).format('D MMMM');    // '22 Rajab'
```
