# Documentation

Start with [the first example](../README.md#in-60-seconds). Then:

| | |
|---|---|
| [Calendars](calendars/README.md) | A page for each calendar: rules, source of truth, range, accuracy |
| [Helpers](helpers.md) | Dates in any language, numerals, eras, grids for date pickers, weeks, input |
| [Recipes](recipes.md) | Date picker, two calendars, server rendering, React, Vue, Svelte, Next.js |
| [Time zones](time-zones.md) | Which order is exact, clock changes, and what Day.js gets wrong |
| [Your own calendar](custom-calendars.md) | What to implement |
| [From version 2 to 3](migration-3.md) | Every breaking change, before and after |
| [Reference](api.md) | All functions and types |
| [Examples](../examples/README.md) | A script, and a page that converts a date to every calendar |

## Good to know

- **Months count from 0** in `month()` and `set('month', n)`, as in Day.js. They count from 1 in
  `dayjs.fromCalendarSystem()` and in `helpers/input`, where people write them.
- **`add(1, 'month')` keeps the day**, or takes the last day of a shorter month.
- **Weeks and days are the same in all calendars.** Only months and years differ.
- **A plain object stays plain.** `dayjs('2027-01-01')` has no calendar until you call
  `.toCalendarSystem()`, and there is no default calendar for the whole program.
- **For `diff()` in months or years, the object on the left needs the calendar.** Day.js compares the
  numbers of the months, and the plugin does not change Day.js:

```javascript
import dayjs from 'dayjs';
import calendarSystems from '@calidy/dayjs-calendarsystems';
import PersianCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/PersianCalendarSystem';

dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem('persian', new PersianCalendarSystem());

const from = dayjs('2024-01-01');
const to = dayjs('2025-01-01').toCalendarSystem('persian');

to.diff(from, 'month');                              // 12, Persian months
from.toCalendarSystem('persian').diff(to, 'month');  // -12, Persian months
from.diff(to.toCalendarSystem(), 'month');           // -12, Gregorian months
from.diff(to, 'day');                                // -366, days are always right
from.diff(to, 'month');                              // Meaningless: no calendar on the left
```
