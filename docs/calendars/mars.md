# Mars Calendar (Darian)

The Darian calendar is a proposal by the aerospace engineer Thomas Gangale for dates on Mars.
This page says what the plugin calculates, what it was checked against and where its limits are.

```javascript
import dayjs from 'dayjs';
import calendarSystems from '@calidy/dayjs-calendarsystems';
import MarsCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/MarsCalendarSystem';

dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem('mars', new MarsCalendarSystem());

// The day on which Perseverance landed
const date = dayjs('2021-02-18').toCalendarSystem('mars');
date.format('D MMMM YYYY');                                   // '13 Sagittarius 0219'
date.startOf('month').format('YYYY-MM-DD');                   // '0219-01-01'
date.toCalendarSystem('gregory').format('YYYY-MM-DD');        // '2021-02-18'

// From Mars to Earth. The month is 1-based here.
dayjs.fromCalendarSystem('mars', 220, 1, 1).format('YYYY-MM-DD'); // '2022-12-25'
```

## Which sol a day has

A Martian solar day, or sol, lasts 24 hours, 39 minutes and 35.244 seconds, so sols and days on
Earth do not match one to one. The Mars date of a day on Earth is **the sol at the prime meridian
of Mars (Airy) at noon of that day**. Noon is in Terrestrial Time, about a minute before noon UTC.

- The time of day does not change the Mars date.
- Every sol belongs to at least one day on Earth. A Mars date converts to Earth and back to itself.
- One day of 37 has the same sol as the day before. That sol converts to the first of its two
  days. `.toCalendarSystem('gregory')` still returns the day from which you started.

`day` and `week` are units of Earth: `.add(1, 'day')` moves one day on Earth, `.diff(date, 'day')`
counts them, and `.day()` and `dddd` are the weekday on Earth. `month` and `year` are units of Mars.
`startOf('isoWeek')` of the Day.js plugin sets the date, so it can be a day off when two days of the week have the same sol.

For the sol at an exact moment, use the Mars Sol Date:

```javascript
const mars = dayjs.getRegisteredCalendarSystem('mars');
const landing = mars.julianDayToMSD(Date.UTC(2021, 1, 18, 20, 55) / 86400000 + 2440587.5);
Math.floor(landing);        // 52304
mars.msdToDarian(landing);  // { year: 219, month: 0, day: 13 }

// Sols between two Mars dates
mars.darianToMSD(219, 0, 13) - mars.darianToMSD(214, 11, 13); // 3035, from Curiosity to Perseverance
```

The formula is that of NASA's Mars24 and takes Terrestrial Time. With UTC, as above, the result is
about a minute early.

## The calendar

- **Year 0** starts on 11 March 1609, at about 18:41 UTC. It is the year of the first observations of Mars with a
  telescope, and the epoch that Gangale chose in 2002.
- **Year**: 668 sols, or 669 in a leap year. A year is leap if it is odd or divisible by 10, but not if
  it is divisible by 100, unless it is divisible by 500. The same rules go on before year 0.
- **Months**: 24. Each has 28 sols, except the 6th, 12th, 18th and 24th, which have 27. The 24th has 28
  in a leap year.
- **Week**: 7 sols that start again every month. `mars.weekdayName(date.date())` returns the name of the sol.

| Month | | Month | | Month | | Month | |
|---|---|---|---|---|---|---|---|
| 1 | Sagittarius | 7 | Pisces | 13 | Gemini | 19 | Virgo |
| 2 | Dhanus | 8 | Mina | 14 | Mithuna | 20 | Kanya |
| 3 | Capricornus | 9 | Aries | 15 | Cancer | 21 | Libra |
| 4 | Makara | 10 | Mesha | 16 | Karka | 22 | Tula |
| 5 | Aquarius | 11 | Taurus | 17 | Leo | 23 | Scorpius |
| 6 | Kumbha | 12 | Rishabha | 18 | Simha | 24 | Vrishika |

Sols of the week: Sol Solis, Sol Lunae, Sol Martis, Sol Mercurii, Sol Jovis, Sol Veneris, Sol Saturni.

In 2006 Gangale proposed other leap years for the far future. They give the same dates until the Mars
year 500 ends, in 2551.

## What it was checked against

- The [important dates in Martian history](https://en.wikipedia.org/wiki/Darian_calendar#Important_dates_in_Martian_history)
  on Wikipedia: 43 of the 45 events have the same Darian date and Mars Sol Date. The other two contradict
  themselves in that table: one repeats the Mars Sol Date of another event, and one has a Darian date that
  is not the one of its own sol number.
- The example of [Date::Darian::Mars](https://metacpan.org/pod/Date::Darian::Mars), an implementation in Perl.
- Every day from 1800 to 2200: no sol is missing, and every date converts back.

There is no time of day on Mars: hours and minutes are those of the Day.js object.

## From version 2

Version 2 counted years from 1873, so 2024 was the year 79. Its dates converted back to Earth one or two
days early, and `startOf('month')` did not return day 1. Convert stored Mars dates again from their date
on Earth.

## References

- Allison, M. and McEwen, M. (2000), "A post-Pathfinder evaluation of areocentric solar coordinates with
  improved timing recipes for Mars seasonal/diurnal climate studies", *Planetary and Space Science* 48
- [Mars24, algorithm and worked examples](https://www.giss.nasa.gov/tools/mars24/help/algorithm.html), NASA GISS
- Gangale, T. (2006), "The Architecture of Time, Part 2: The Darian System for Mars", SAE 2006-01-2249
- [Darian calendar](https://en.wikipedia.org/wiki/Darian_calendar), Wikipedia
