# Your own calendar

Extend `CalendarSystemBase` with two conversions and the names of the months. Everything else, such as `add()`,
`startOf()` and `format()`, follows from them.

```javascript
import dayjs from 'dayjs';
import calendarSystems from '@calidy/dayjs-calendarsystems';
import CalendarSystemBase from '@calidy/dayjs-calendarsystems/calendarSystems/CalendarSystemBase';

class MyCustomCalendarSystem extends CalendarSystemBase {
  /**
   * Convert from your calendar system to Gregorian
   * @param {number} year - Year in your calendar
   * @param {number} month - Month in your calendar (0-indexed)
   * @param {number} day - Day in your calendar
   * @returns {{ year: number, month: number, day: number }}
   */
  convertToGregorian(year, month, day) {
    // Your conversion logic here
    // Must return { year, month, day } in Gregorian

    // Example: offset by 1000 years
    return {
      year: year - 1000,
      month: month,
      day: day
    };
  }

  /**
   * Convert from Gregorian to your calendar system
   * @param {Date} date - JavaScript Date object
   * @returns {{ year: number, month: number, day: number }}
   */
  convertFromGregorian(date) {
    // Your conversion logic here
    // Must return { year, month, day } in your calendar

    // Example: offset by 1000 years
    return {
      year: date.getFullYear() + 1000,
      month: date.getMonth(),
      day: date.getDate()
    };
  }

  /** @returns {string[]} */
  monthNames() {
    return [
      'Month1', 'Month2', 'Month3', 'Month4',
      'Month5', 'Month6', 'Month7', 'Month8',
      'Month9', 'Month10', 'Month11', 'Month12'
    ];
  }

  /**
   * Optional: used by isLeapYear()
   * @param {number} year
   */
  isLeapYear(year) {
    return year % 4 === 0;
  }

  /**
   * Optional: number of months in a year (default: 12). If it varies between years,
   * also implement monthsBefore(year): the months between a fixed point and that year.
   * @param {number} year
   */
  monthsInYear(year) {
    return 12;
  }

  /**
   * Optional: days in a month (0-indexed); derived from convertToGregorian() by default
   * @param {number} year
   * @param {number} month
   */
  daysInMonth(year, month) {
    return 30;
  }
}

dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem('custom', new MyCustomCalendarSystem());
const customDate = dayjs('2027-01-01').toCalendarSystem('custom');
customDate.format('D MMMM YYYY');                 // '1 Month1 3027'
customDate.add(1, 'month').format('D MMMM YYYY');  // '1 Month2 3027'
```

Months count from 0 in all methods.

## Rules

- Both conversions must be exact for every day, and the reverse of each other. Test it in a loop over some centuries.
- Read the date with `getFullYear()`, `getMonth()` and `getDate()`, as above, and not with the UTC methods. The plugin passes
  the day that the object shows.
- Throw a `RangeError` for dates that your calendar does not have. Objects then become invalid.
- If the number of months differs between years, implement `monthsInYear()` and `monthsBefore()`.
- If the year does not start with month 0, as in the Hebrew calendar, define `firstMonth`.

## Calendars with fixed rules

If you can say how long each year and month is, `RuleCalendarSystem` of this package does the conversions. It is what the
[Coptic](../src/calendarSystems/CopticCalendarSystem.js) and [Indian](../src/calendarSystems/IndianCalendarSystem.js)
calendars use, and they are short.

If you think that others need your calendar, please [contribute it](../CONTRIBUTING.md).
