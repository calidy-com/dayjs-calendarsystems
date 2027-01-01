# Time zones

The examples use the plugins `utc` and `timezone` of Day.js, which you can add in any order.

```javascript
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc.js';
import timezone from 'dayjs/plugin/timezone.js';
import calendarSystems from '@calidy/dayjs-calendarsystems';
import PersianCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/PersianCalendarSystem';

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem('persian', new PersianCalendarSystem());

// The date in the calendar is the date in the zone of the object
const date = dayjs.utc('2024-03-20T20:45').toCalendarSystem('persian');
date.format('YYYY-MM-DD HH:mm');                     // '1403-01-01 20:45'
date.tz('Asia/Tehran').format('YYYY-MM-DD HH:mm');   // '1403-01-02 00:15'
```

In version 2, `tz()`, `utc()`, `utcOffset()` and `local()` returned a Gregorian object. See
[what to change](migration-3.md#time-zones-keep-the-calendar).

## The promise

However Day.js made an object, `date.toCalendarSystem(name)` shows the same hour, minute, second and millisecond as
`date`, and the same civil day in the other calendar. Its `valueOf()` and `toISOString()` return what those of `date`
return. The plugin changes the calendar and never the time.

So a mistake that Day.js makes before is still there after. The plugin cannot know what you meant.

## Which order is exact

**First the calendar, then the zone, then calculate.** The result is that of ICU, whatever the time zone of the server:

```javascript
const first = dayjs('2025-01-10T17:00Z').toCalendarSystem('persian').tz('America/New_York');
first.add(5, 'month').toISOString();                              // '2025-06-11T16:00:00.000Z', which is 12:00 there
```

If Day.js calculates, you get its result in another calendar:

```javascript
const day = dayjs('2025-01-10T17:00Z').tz('America/New_York');
day.add(5, 'month').toCalendarSystem('persian').format('HH:mm Z'); // '12:00 -05:00', but New York is at -04:00 in June
```

The time of day is right, and the instant is an hour off. If you go on from there:

| | `.add(1, 'day')` | `.add(1, 'hour')` |
|---|---|---|
| Day.js | 12:00 -05:00 | 13:00 -05:00 |
| The object with a calendar | 12:00 -04:00 | 14:00 -04:00, the same instant |

Days count from the time shown, and hours from the instant. That instant is 13:00 on the clocks of New York,
so an hour later they show 14:00.

Comparisons without a unit, such as `isBefore(date)`, compare instants. With a unit they use the calendar:
`isSame(date, 'month')` means the same Persian month.

## When clocks change

- If the clock shows a time twice, the first is taken, as in `Date`. For the end of a day or of a longer unit it is the last.
  `startOf()` and `endOf()` of an hour or less, and `set()` of a minute or less, stay in the same one.
- If the clock skips a time, it moves forward. The end of a day moves back, to stay on the day.
- Old offsets have seconds: Tehran was at +03:25:44 until 1935. Times and instants are exact. Only `format('Z')` is
  rounded to the minute.

## What Day.js gets wrong

Near clock changes, objects of the `timezone` plugin can be wrong before this plugin sees them. We compare Day.js with ICU
for 574,914 objects: every hour within two days of each clock change from 1948 to 2037 and a sample of older dates, for 6
zones of the server and 6 zones of the object.

| Number of objects that are wrong | Day.js up to 1.11.21 | Day.js 1.11.22 and later |
|---|---|---|
| `.tz(zone)` shows a time that the zone did not have | 2,683 | 1,690 |
| `valueOf()` after `.tz(zone)` is another instant | 58,677 | 70,012 |
| `.tz(zone)` gives equal objects for two instants | 152 | 3,025 |
| `dayjs.tz(text, zone)` moves a time that exists | 18 | 18 |

These are not rates for usual dates, because almost all of the tested instants are next to a clock change. The cases are listed in
[`dayjsDefects.json`](../scripts/icu-crosscheck/dayjsDefects.json). If Day.js or this plugin changes one, CI fails.

With the server in London, for example:

```javascript TZ=Europe/London
dayjs('2024-03-30T21:45Z').tz('Asia/Tehran').format('HH:mm');   // '02:15', but it is 01:15 in Tehran
```

**What you can do:**

- Run servers in UTC (`TZ=UTC`). Then `.tz(zone)` always shows the right time, and after 1947 its `valueOf()` is right too.
- Convert to the calendar before you call `.tz()`. Objects with a calendar do not have these problems:

```javascript TZ=Europe/London
dayjs('2024-03-30T21:45Z').toCalendarSystem('persian').tz('Asia/Tehran').format('HH:mm');   // '01:15'
```
