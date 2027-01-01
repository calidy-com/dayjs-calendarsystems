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
dayjs.fromCalendarSystem('chinese', 2028, 1, 1).format('YYYY-MM-DD');  // '2028-01-26'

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
| Source of truth | ICU, which the code reads through `Intl`. Without that data it throws |

## Accuracy

Months come from ICU. The comparison covers the arithmetic around them, for 73,767 days from 10 February 1899
to 28 January 2101, in both directions. There are no differences.

**ICU itself is wrong for a few months.** It calculates the moon less exactly than the official calendar, and a new moon close to
midnight can fall on the other day. So every browser shows Chinese New Year 2027 on 7 February, and it is on 6 February.
From 1901 to 2100 these months are different:

| | |
|---|---|
| ICU starts the month a day late | 3 February 1954, 22 February 1955, 17 January 1999, 17 August 2012, **6 February 2027**, 12 March 2070 |
| ICU starts the month a day early | 8 November 2018, 3 February 2030 |
| ICU takes the month after the right one for the leap month | 1917, 1922, 1987 |

The dates are the right ones. In the months that start on the wrong day, all days are off by one.

The reference is a calculation: the rules of the Chinese standard GB/T 33661-2017, with the positions of the sun and the moon
from [Astronomy Engine](https://github.com/cosinekitty/astronomy) (MIT licence). It is
[part of the tests](../../test/support/chineseFromEphemeris.js). A test has the whole list, checks that there
are no others, and fails if a new version of ICU changes one.

On 1 January 2027 we compared the corrected months with the tables that the
[Hong Kong Observatory](https://www.hko.gov.hk/en/gts/time/conversion.htm) publishes for 1901 to 2100. They agree, except for
September 2057: the new moon is less than a minute from midnight, the Observatory starts the month on the 28th, and the calculation and
ICU on the 29th. The [tables of ytliu0](https://ytliu0.github.io/ChineseCalendar/), calculated with the ephemeris DE441, also have the
29th. This package contains no data from either.

Before 1901 and after 2100 we have not compared anything.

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
