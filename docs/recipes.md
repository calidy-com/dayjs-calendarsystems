# Recipes

- [One file for your calendars](#one-file-for-your-calendars)
- [Two calendars in one text](#two-calendars-in-one-text)
- [A date picker](#a-date-picker)
- [A text field for dates](#a-text-field-for-dates)
- [Store dates and query a month](#store-dates-and-query-a-month)
- [Holidays and birthdays](#holidays-and-birthdays)
- [Users in other time zones](#users-in-other-time-zones)
- [Server rendering](#server-rendering)
- [React](#react), [Next.js](#nextjs), [Vue](#vue), [Svelte](#svelte)
- [From moment-jalaali and moment-hijri](#from-moment-jalaali-and-moment-hijri)

## One file for your calendars

Register calendars in one file and import Day.js from there. The other recipes use it.

```javascript
// calendars.js
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc.js';
import timezone from 'dayjs/plugin/timezone.js';
import calendarSystems from '@calidy/dayjs-calendarsystems';
import PersianCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/PersianCalendarSystem';
import HijriCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/HijriCalendarSystem';

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem('persian', new PersianCalendarSystem());
dayjs.registerCalendarSystem('hijri', new HijriCalendarSystem());

export default dayjs;
```

## Two calendars in one text

```javascript
import dayjs from './calendars.js';
import { formatDate, formatDualDate } from '@calidy/dayjs-calendarsystems/helpers/intl';

const date = dayjs('2027-01-01').toCalendarSystem('persian');
formatDualDate(date, { locale: 'en-GB' });   // '11 Dey 1405 (1 January 2027)'
formatDualDate(date, { locale: 'fa' });      // '۱۱ دی ۱۴۰۵ (۱ ژانویهٔ ۲۰۲۷)'

// In another layout
const small = { locale: 'en-GB', day: 'numeric', month: 'short' };
`${formatDate(date, small)} / ${formatDate(date, { ...small, calendar: 'gregory' })}`;   // '11 Dey / 1 Jan'
```

## A date picker

This function has all that a date picker shows. It works for every calendar, also for years of 13 months.

```javascript
// pickerMonth.js
import { getMonthGrid } from '@calidy/dayjs-calendarsystems/helpers/grid';
import { formatDate, getWeekdayNames } from '@calidy/dayjs-calendarsystems/helpers/intl';
import { getWeekInfo } from '@calidy/dayjs-calendarsystems/helpers/weeks';

export default function pickerMonth(date, locale) {
  const { firstDay, weekend } = getWeekInfo(locale);
  const names = getWeekdayNames(locale, 'narrow');
  const longNames = getWeekdayNames(locale);
  return {
    title: formatDate(date, { locale, month: 'long', year: 'numeric' }),
    weekdays: Array.from({ length: 7 }, (_, i) => (firstDay + i) % 7)
      .map((day) => ({ name: names[day], longName: longNames[day] })),
    weeks: getMonthGrid(date, { firstDay, weeks: 6 }).map((week) => week.map((day) => ({
      // What you store: the Gregorian date
      value: day.date.toCalendarSystem('gregory').format('YYYY-MM-DD'),
      text: formatDate(day.date, { locale, day: 'numeric' }),
      label: formatDate(day.date, { locale, dateStyle: 'full' }),
      isInMonth: day.isInMonth,
      isWeekend: weekend.includes(day.date.day()),
    }))),
    previous: date.subtract(1, 'month'),
    next: date.add(1, 'month'),
  };
}
```

```javascript
import pickerMonth from './pickerMonth.js';

const month = pickerMonth(date, 'fa-IR');
month.title;                              // '۱۴۰۵ دی'
month.weekdays[0].longName;               // 'شنبه'
month.weeks[0][3].value;                  // '2026-12-22'
month.weeks[0][3].text;                   // '۱'
month.next.format('MMMM YYYY');           // 'Bahman 1405'
```

`Intl` writes the year first in this title. If your readers expect the month first, join two texts:

```javascript
const monthName = formatDate(date, { locale: 'fa', month: 'long' });
const year = formatDate(date, { locale: 'fa', year: 'numeric' });
`${monthName} ${year}`;   // 'دی ۱۴۰۵'
```

See [React](#react) for a component that uses `pickerMonth()`. Set `dir="rtl"` on it for Persian, Arabic and Hebrew, and the week
starts on the right.

## A text field for dates

```javascript
import { findDateError, parseDate } from '@calidy/dayjs-calendarsystems/helpers/input';

function readField(text, calendar) {
  const system = dayjs.getRegisteredCalendarSystem(calendar);
  const typed = parseDate(text, system);
  if (!typed) return undefined;
  return dayjs.fromCalendarSystem(calendar, typed.year, typed.month, typed.day).format('YYYY-MM-DD');
}

readField('۱۴۰۵/۱۰/۱۱', 'persian');       // '2027-01-01'
readField('1405/12/30', 'persian');      // undefined, because Esfand has 29 days in 1405

// For three fields, this says which one is wrong
findDateError(dayjs.getRegisteredCalendarSystem('persian'), 1405, 12, 30);   // 'day'
```

## Store dates and query a month

Store Gregorian dates or instants, and convert to show them. Databases then sort and compare them correctly,
and a user can change the calendar later.

To find the entries of a Persian month, take its first and last day:

```javascript
const inMonth = (value) => {
  const shown = dayjs(value).toCalendarSystem('persian');
  const iso = (day) => day.toCalendarSystem('gregory').format('YYYY-MM-DD');
  return { from: iso(shown.startOf('month')), to: iso(shown.endOf('month')) };
};

inMonth('2027-01-01');   // { from: '2026-12-22', to: '2027-01-20' }
```

To group a chart by month, use the year and the month of the calendar as a key:

```javascript
const keyOf = (value) => dayjs(value).toCalendarSystem('hijri').format('YYYY-MM');
['2026-12-09', '2026-12-10', '2027-01-08', '2027-01-09'].map(keyOf);   // ['1448-06', '1448-07', '1448-07', '1448-08']
```

## Holidays and birthdays

A holiday with a fixed date in a calendar:

```javascript
const nextDate = (calendar, month, day, after) => {
  const year = dayjs(after).toCalendarSystem(calendar).year();
  const inYear = (one) => dayjs.fromCalendarSystem(calendar, one, month, day);
  return (inYear(year).isBefore(after, 'day') ? inYear(year + 1) : inYear(year)).format('YYYY-MM-DD');
};

nextDate('persian', 1, 1, '2027-01-01');    // '2027-03-21', Nowruz
nextDate('hijri', 10, 1, '2027-01-01');     // '2027-03-09', Eid al-Fitr as calculated for Saudi Arabia
```

The age in years of another calendar. Both dates need the calendar:

```javascript
const ageIn = (calendar, born, on) =>
  dayjs(on).toCalendarSystem(calendar).diff(dayjs(born).toCalendarSystem(calendar), 'year');

ageIn('gregory', '1990-06-15', '2027-01-01');   // 36
ageIn('hijri', '1990-06-15', '2027-01-01');     // 37
```

## Users in other time zones

Keep the calendar, the time zone and the language with the user. Choose the calendar first, then the zone:

```javascript
const show = (instant, user) => {
  const shown = dayjs(instant).toCalendarSystem(user.calendar).tz(user.timeZone);
  return formatDate(shown, { locale: user.locale, dateStyle: 'medium', timeStyle: 'short' });
};

const instant = '2027-01-01T21:00:00Z';
show(instant, { calendar: 'persian', timeZone: 'Asia/Tehran', locale: 'en-GB' });   // '12 Dey 1405, 00:30'
show(instant, { calendar: 'hijri', timeZone: 'Asia/Riyadh', locale: 'en-GB' });     // '24 Raj. 1448, 00:00'
```

There is no default calendar for the whole program, because all users of a server would share it.
[More about time zones](time-zones.md)

## Server rendering

The server and the browser must write the same text, or the framework reports a mismatch. Three things can differ:

- **The time zone.** Pass it explicitly, as above. Without `.tz()`, each side uses its own.
- **The language.** Pass it explicitly. Do not read `navigator.language` while rendering.
- **The version of ICU**, which decides details such as commas and spaces. `format()` with a locale of Day.js gives
  the same text everywhere. If you use `formatDate()`, render it only on the server, or tell the framework to keep the text of the
  server, as `suppressHydrationWarning` does in React.

## React

```jsx
// CalendarDate.jsx
import { formatDate } from '@calidy/dayjs-calendarsystems/helpers/intl';
import dayjs from './calendars.js';

export default function CalendarDate({ value, calendar, timeZone, locale }) {
  const shown = dayjs(value).toCalendarSystem(calendar).tz(timeZone);
  return (
    <time dateTime={value} lang={locale} suppressHydrationWarning>
      {formatDate(shown, { locale })}
    </time>
  );
}
```

It writes:

```html CalendarDate.jsx {"value":"2027-01-01T21:00:00Z","calendar":"persian","timeZone":"Asia/Tehran","locale":"fa"}
<time dateTime="2027-01-01T21:00:00Z" lang="fa">۱۲ دی ۱۴۰۵</time>
```

A date picker with [`pickerMonth.js`](#a-date-picker):

```jsx
// DatePicker.jsx
import { useState } from 'react';
import dayjs from './calendars.js';
import pickerMonth from './pickerMonth.js';

export default function DatePicker({ value, onChange, calendar, locale, dir }) {
  const [date, setDate] = useState(() => dayjs(value).toCalendarSystem(calendar));
  const { title, weekdays, weeks, previous, next } = pickerMonth(date, locale);
  return (
    <div dir={dir} lang={locale}>
      <button type="button" aria-label="Previous month" onClick={() => setDate(previous)}>‹</button>
      <strong aria-live="polite">{title}</strong>
      <button type="button" aria-label="Next month" onClick={() => setDate(next)}>›</button>
      <table>
        <thead>
          <tr>{weekdays.map(({ name, longName }) => <th key={longName} abbr={longName}>{name}</th>)}</tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week[0].value}>
              {week.map((day) => (
                <td key={day.value}>
                  <button
                    type="button"
                    aria-label={day.label}
                    aria-pressed={day.value === value}
                    data-outside={!day.isInMonth}
                    onClick={() => onChange(day.value)}
                  >
                    {day.text}
                  </button>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

```html DatePicker.jsx {"value":"2027-01-01","calendar":"persian","locale":"fa-IR","dir":"rtl"}
<div dir="rtl" lang="fa-IR">…<strong aria-live="polite">۱۴۰۵ دی</strong>…
<button type="button" aria-label="۱۴۰۵ دی ۱۱, جمعه" aria-pressed="true" data-outside="false">۱۱</button>…
```

## Next.js

In the App Router, a server component can write the date, and the browser does not load any calendar:

```jsx
// page.jsx
import CalendarDate from './CalendarDate.jsx';

export default async function Page() {
  // From the profile of the user
  const user = { calendar: 'hijri', timeZone: 'Asia/Riyadh', locale: 'ar-SA' };
  return (
    <p>
      <CalendarDate value="2027-01-01T21:00:00Z" {...user} />
    </p>
  );
}
```

```html page.jsx {}
<p><time dateTime="2027-01-01T21:00:00Z" lang="ar-SA">٢٤ رجب ١٤٤٨</time></p>
```

`DatePicker.jsx` has state, so its file must start with `'use client'`. In the Pages Router, both work as in React.

## Vue

```vue
<!-- CalendarDate.vue -->
<script setup>
import { computed } from 'vue';
import { formatDate } from '@calidy/dayjs-calendarsystems/helpers/intl';
import dayjs from './calendars.js';

const props = defineProps(['value', 'calendar', 'timeZone', 'locale']);
const text = computed(() => formatDate(
  dayjs(props.value).toCalendarSystem(props.calendar).tz(props.timeZone),
  { locale: props.locale },
));
</script>

<template>
  <time :datetime="value" :lang="locale">{{ text }}</time>
</template>
```

```html CalendarDate.vue {"value":"2027-01-01T21:00:00Z","calendar":"persian","timeZone":"Asia/Tehran","locale":"fa"}
<time datetime="2027-01-01T21:00:00Z" lang="fa">۱۲ دی ۱۴۰۵</time>
```

Do not put a Day.js object into `reactive()` or `ref()`, whose proxies are slow for it. Use the text, as above, or `shallowRef()`.

## Svelte

```svelte
<!-- CalendarDate.svelte -->
<script>
  import { formatDate } from '@calidy/dayjs-calendarsystems/helpers/intl';
  import dayjs from './calendars.js';

  const { value, calendar, timeZone, locale } = $props();
  const text = $derived(formatDate(
    dayjs(value).toCalendarSystem(calendar).tz(timeZone),
    { locale },
  ));
</script>

<time datetime={value} lang={locale}>{text}</time>
```

```html CalendarDate.svelte {"value":"2027-01-01T21:00:00Z","calendar":"persian","timeZone":"Asia/Tehran","locale":"fa"}
<time datetime="2027-01-01T21:00:00Z" lang="fa">۱۲ دی ۱۴۰۵</time>
```

## From moment-jalaali and moment-hijri

| Before | After |
|---|---|
| `moment('1405/10/11', 'jYYYY/jMM/jDD')` | `dayjs.fromCalendarSystem('persian', 1405, 10, 11)` |
| `moment('1448/07/23', 'iYYYY/iMM/iDD')` | `dayjs.fromCalendarSystem('hijri', 1448, 7, 23)` |
| `m.format('jYYYY/jM/jD')` | `date.toCalendarSystem('persian').format('YYYY/M/D')` |
| `m.jYear()`, `m.jMonth()`, `m.jDate()` | `.year()`, `.month()`, `.date()` of the object with the calendar |
| `m.add(1, 'jMonth')` | `date.add(1, 'month')` of the object with the calendar |
| `moment.jIsLeapYear(1403)` | `dayjs.getRegisteredCalendarSystem('persian').isLeapYear(1403)` |

```javascript
dayjs.fromCalendarSystem('persian', 1405, 10, 11).format('YYYY-MM-DD');        // '2027-01-01'
dayjs.fromCalendarSystem('hijri', 1448, 7, 23).format('YYYY-MM-DD');           // '2027-01-01'
dayjs.getRegisteredCalendarSystem('persian').isLeapYear(1403);                 // true
```

The tokens have no `j` or `i`: the object knows its calendar.
