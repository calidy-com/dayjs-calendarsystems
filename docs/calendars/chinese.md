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
| Source of truth | ICU, which the code reads through `Intl`. Without that data it throws |

## Accuracy

Months come from ICU. The comparison covers the arithmetic around them, for 73,767 days from 10 February 1899
to 28 January 2101, in both directions. There are no differences.

ICU calculates the moon and the sun. Its results can change with its version for years in which a new moon is close to
midnight, mostly far from today. A server and a browser with different versions can then differ.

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
