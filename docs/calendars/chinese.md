# Chinese calendar

The traditional calendar behind the Chinese New Year, the Mid-Autumn Festival and the zodiac.

```javascript
import dayjs from 'dayjs';
import calendarSystems from '@calidy/dayjs-calendarsystems';
import ChineseCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/ChineseCalendarSystem';

dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem('chinese', new ChineseCalendarSystem());

const date = dayjs('2027-01-01').toCalendarSystem('chinese');
date.format('D MMMM YYYY');                                            // '24 Eleventh Month 2026'

// Chinese New Year
dayjs.fromCalendarSystem('chinese', 2027, 1, 1).format('YYYY-MM-DD');  // '2027-02-06'

const system = date.getCalendarSystem();
system.getZodiacAnimal(2027);                                          // 'Goat'
system.getSexagenaryCycle(2027).cycleName;                             // 'Dīng-Wèi'
```

## Facts

| | |
|---|---|
| Kind | Lunisolar. 12 months, or 13 in a leap year |
| Numbers of years | The Gregorian year in which the year starts, as `relatedYear` of `Intl` |
| Numbers of months | By position. After a leap month they are one higher than the name |
| Range | Gregorian years 2 to 4000 |
| Calendar of `Intl` | `chinese` |
| Source of truth | ICU, which the code reads through `Intl`, and the official calendar [where that is wrong](#corrected-months). Without the data of ICU it throws |

## Accuracy

Months come from ICU. The comparison with it covers the arithmetic around them, for 73,767 days from 10 February 1899
to 28 January 2101, in both directions. There are no differences, except for the corrections below.

### Corrected months

ICU calculates the moon less exactly than the official calendar, and a new moon close to midnight can fall on the other day.
From 1901 to 2100 this calendar has the right dates in these months:

| | |
|---|---|
| ICU starts the month a day late | 3 February 1954, 22 February 1955, 17 January 1999, 17 August 2012, **6 February 2027**, 12 March 2070 |
| ICU starts the month a day early | 8 November 2018, 3 February 2030 |
| ICU takes the month after the right one for the leap month | 1917, 1922, 1987 |

**The browser's own `Intl` shows a different day in these months.** For Chinese New Year 2027 it says 7 February:

```javascript
import { formatDate } from '@calidy/dayjs-calendarsystems/helpers/intl';

const newYear = dayjs('2027-02-06');
const fields = { month: 'long', day: 'numeric' };
newYear.toCalendarSystem('chinese').format('MMMM D');                      // 'First Month 1'
formatDate(newYear, { calendar: 'chinese', ...fields });                   // 'First Month 1'
new Intl.DateTimeFormat('en-u-ca-chinese', fields).format(newYear.toDate());  // 'Twelfth Month 30'
```

To get the dates of ICU everywhere, for example because other parts of your program use `Intl`:

```javascript
dayjs.registerCalendarSystem('chinese of ICU', new ChineseCalendarSystem('en', { useIcuMonths: true }));
newYear.toCalendarSystem('chinese of ICU').format('MMMM D');               // 'Twelfth Month 30'
```

**Where the corrections come from.** They are calculated with the rules of the Chinese standard GB/T 33661-2017, and the positions of
the sun and the moon from [Astronomy Engine](https://github.com/cosinekitty/astronomy) (MIT licence). The calculation is
[part of the tests](../../test/support/chineseFromEphemeris.js), which also check that there are no other months, and fail if a new
version of ICU changes one.

On 1 January 2027 we compared this calendar with the tables that the
[Hong Kong Observatory](https://www.hko.gov.hk/en/gts/time/conversion.htm) publishes for 1901 to 2100. They agree, except for
September 2057: the new moon is less than a minute from midnight, the Observatory starts the month on the 28th, and the calculation and
ICU on the 29th. This calendar has the 29th. The [tables of ytliu0](https://ytliu0.github.io/ChineseCalendar/), calculated with the
ephemeris DE441, confirm all corrections too. This package contains no data from either.

- Before 1901 and after 2100 all months are those of ICU. We have not compared them with anything.
- `formatDate()` with `calendar: 'chinese'` needs the calendar registered as `chinese`, and throws otherwise.

## Leap months

2025 has a second sixth month, so the seventh month is at position 8:

```javascript
system.monthsInYear(2025);                                     // 13
const leap = dayjs.fromCalendarSystem('chinese', 2025, 7, 1);
leap.format('YYYY-MM-DD');                                     // '2025-07-25'
leap.toCalendarSystem('chinese').format('MMMM');               // 'Sixth Monthbis', as ICU calls a leap month
leap.toCalendarSystem('chinese').add(1, 'month').format('MMMM [at position] M');  // 'Seventh Month at position 8'
```

To find a festival, look for the name of the month or count from the leap month, and do not use a fixed position.
