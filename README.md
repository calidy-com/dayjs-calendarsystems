<p align="center">
  <a href="https://calidy.com/engineering">
    <img src="https://calidy.com/wp-content/uploads/sites/14/2023/05/dayjs-calendarsystems-plugin-logo.png" alt="Dayjs Calendar Systems Plugin - Support for Persian, Hijri, Hebrew, Ethiopian, Chinese, Mars and more" width="448px" style="max-width:100%;"/>
  </a>
</p>

<h1 align="center">Day.js Calendar Systems</h1>

<p align="center">
  <strong>Persian, Hijri, Hebrew, Ethiopian, Chinese and 11 more calendars for <a href="https://day.js.org">Day.js</a></strong>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@calidy/dayjs-calendarsystems"><img src="https://img.shields.io/npm/v/@calidy/dayjs-calendarsystems.svg?style=flat-square" alt="npm version"></a>
  <a href="https://www.npmjs.com/package/@calidy/dayjs-calendarsystems"><img src="https://img.shields.io/npm/dm/@calidy/dayjs-calendarsystems.svg?style=flat-square" alt="npm downloads"></a>
  <a href="https://github.com/calidy-com/dayjs-calendarsystems/blob/main/LICENSE.md"><img src="https://img.shields.io/badge/license-Dual%20License-blue.svg?style=flat-square" alt="license"></a>
  <a href="https://github.com/calidy-com/dayjs-calendarsystems/actions"><img src="https://img.shields.io/github/actions/workflow/status/calidy-com/dayjs-calendarsystems/ci.yml?branch=main&style=flat-square" alt="build status"></a>
  <a href="https://bundlephobia.com/package/@calidy/dayjs-calendarsystems"><img src="https://img.shields.io/bundlephobia/minzip/@calidy/dayjs-calendarsystems?style=flat-square" alt="bundle size"></a>
  <a href="https://github.com/calidy-com/dayjs-calendarsystems"><img src="https://img.shields.io/github/stars/calidy-com/dayjs-calendarsystems?style=social" alt="GitHub stars"></a>
</p>

<p align="center">
  <a href="#install">Install</a> •
  <a href="#in-60-seconds">In 60 seconds</a> •
  <a href="#calendars">Calendars</a> •
  <a href="docs/README.md"><b>Documentation</b></a> •
  <a href="docs/recipes.md">Recipes</a> •
  <a href="docs/migration-3.md">From version 2</a>
</p>

---

Most of the world plans its life with more than one calendar. This plugin gives Day.js objects
another calendar, and you keep the API that you know: `format()`, `add()`, `startOf()`, `diff()`.

- **Exact.** 14 calendars are compared with [ICU](https://icu.unicode.org/), the library behind `Intl`,
  day by day and in both directions. [See the numbers](docs/calendars/README.md#accuracy).
- **Safe in a library or on a server.** A calendar belongs to one object. Nothing else that uses Day.js changes.
- **Small.** The plugin is less than 6 kB, and you import only the calendars that you use.
- **Complete.** Month names in every language of `Intl`, two calendars in one text, grids for date
  pickers, weeks by region, and checks for what users type.
- ES modules, CommonJS and TypeScript, without dependencies.

## Install

```bash
npm install dayjs @calidy/dayjs-calendarsystems
```

`yarn add` and `pnpm add` work the same way. Day.js 1.11.12 or later.

## In 60 seconds

```javascript
import dayjs from 'dayjs';
import calendarSystems from '@calidy/dayjs-calendarsystems';
import PersianCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/PersianCalendarSystem';

// Once, when your program starts
dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem('persian', new PersianCalendarSystem());

// To another calendar
const date = dayjs('2027-01-01').toCalendarSystem('persian');
date.format('D MMMM YYYY');                       // '11 Dey 1405'
date.year();                                      // 1405
date.month();                                     // 9, because months count from 0 as in Day.js

// Calculate in it
date.add(1, 'month').format('D MMMM YYYY');       // '11 Bahman 1405'
date.endOf('year').format('D MMMM YYYY');         // '29 Esfand 1405'
date.isLeapYear();                                // false

// And back
date.toCalendarSystem('gregory').format('YYYY-MM-DD');                  // '2027-01-01'

// From a date in the calendar. Months count from 1 here
dayjs.fromCalendarSystem('persian', 1406, 1, 1).format('YYYY-MM-DD');   // '2027-03-21'
```

In the language of the reader:

```javascript
import { formatDate, formatDualDate } from '@calidy/dayjs-calendarsystems/helpers/intl';

formatDate(date, { locale: 'fa' });               // '۱۱ دی ۱۴۰۵'
formatDualDate(date, { locale: 'en-GB' });        // '11 Dey 1405 (1 January 2027)'
```

## Calendars

| Calendar | Used in | Import |
|---|---|---|
| [Persian](docs/calendars/persian.md) (Jalali, Shamsi) | Iran, Afghanistan | `PersianCalendarSystem` |
| [Hijri](docs/calendars/hijri.md) (Umm al-Qura) | Saudi Arabia, and religious dates in many countries | `HijriCalendarSystem` |
| [Islamic, civil](docs/calendars/islamic-civil.md) | Calculated dates, from a Friday | `IslamicCivilCalendarSystem` |
| [Islamic, tabular](docs/calendars/islamic-tabular.md) | Calculated dates, from a Thursday | `IslamicTabularCalendarSystem` |
| [Hebrew](docs/calendars/hebrew.md) | Israel, and Jewish communities | `HebrewCalendarSystem` |
| [Ethiopian](docs/calendars/ethiopian.md) | Ethiopia | `EthiopianCalendarSystem` |
| [Ethiopian, Amete Alem](docs/calendars/ethiopian-amete-alem.md) | The same, with the older count of years | `EthiopianAmeteAlemCalendarSystem` |
| [Coptic](docs/calendars/coptic.md) | The Coptic Orthodox Church | `CopticCalendarSystem` |
| [Chinese](docs/calendars/chinese.md) | Traditional dates in China and elsewhere | `ChineseCalendarSystem` |
| [Korean](docs/calendars/dangi.md) (Dangi) | Traditional dates in Korea | `DangiCalendarSystem` |
| [Japanese](docs/calendars/japanese.md) | Japan, with eras | `JapaneseCalendarSystem` |
| [Minguo](docs/calendars/roc.md) (ROC) | Taiwan | `RocCalendarSystem` |
| [Buddhist](docs/calendars/buddhist.md) | Thailand | `BuddhistCalendarSystem` |
| [Indian](docs/calendars/indian.md) (Saka) | India, civil dates | `IndianCalendarSystem` |
| [Amazigh](docs/calendars/amazigh.md) (Berber) | North Africa | `AmazighCalendarSystem` |
| [Mars](docs/calendars/mars.md) (Darian) | Mars | `MarsCalendarSystem` |

Yours is missing? [Write it](docs/custom-calendars.md) in a few lines, or
[open an issue](https://github.com/calidy-com/dayjs-calendarsystems/issues).

## What it promises

**The plugin changes the calendar and never the time.** However Day.js made an object,
`date.toCalendarSystem(name)` shows the same time of day and the same civil day as `date`, and its
`valueOf()` and `toISOString()` return what those of `date` return.

**Calculations in a time zone are exact in one order**: first the calendar, then the zone, then
calculate. The result does not depend on the time zone of the server.

```javascript
import utc from 'dayjs/plugin/utc.js';
import timezone from 'dayjs/plugin/timezone.js';

dayjs.extend(utc);
dayjs.extend(timezone);

const meeting = dayjs('2025-01-10T17:00Z').toCalendarSystem('persian').tz('America/New_York');
meeting.format('D MMMM YYYY, HH:mm Z');                  // '21 Dey 1403, 12:00 -05:00'
meeting.add(5, 'month').format('D MMMM YYYY, HH:mm Z');  // '21 Khordad 1404, 12:00 -04:00'
```

If Day.js calculates first, you get what Day.js calculates. It makes mistakes near clock changes. We
counted them and [list them](docs/time-zones.md#what-dayjs-gets-wrong), because the plugin cannot correct them.

**Impossible values end in an explicit error.** Conversions throw a `RangeError`, and calculations give
an object whose `isValid()` is false.

## From version 2 to 3

Version 3 corrects wrong dates, and no longer changes Day.js for the whole program. Before you update, read the
[migration guide](docs/migration-3.md). Look first at `tz()`, `utc()`, `utcOffset()` and `local()`: they
[keep the calendar now](docs/migration-3.md#time-zones-keep-the-calendar), and no error tells you.

## Documentation

| | |
|---|---|
| [Calendars](docs/calendars/README.md) | A page for each: rules, source of truth, range, accuracy |
| [Helpers](docs/helpers.md) | Languages, numerals, eras, date pickers, weeks, input |
| [Recipes](docs/recipes.md) | Date picker, two calendars, server rendering, React, Vue, Svelte, Next.js |
| [Time zones](docs/time-zones.md) | Which order is exact, clock changes, limits of Day.js |
| [Your own calendar](docs/custom-calendars.md) | What to implement |
| [From version 2 to 3](docs/migration-3.md) | Every breaking change, before and after |
| [Reference](docs/api.md) | All functions and types |
| [Examples](examples/README.md) | A script, and a page that converts a date to every calendar |

CI runs every sample in these pages and compares the results in the comments.

## Contributing

Bug reports, calendars and corrections are welcome. Read the [guide](CONTRIBUTING.md) and the
[code of conduct](CODE_OF_CONDUCT.md). A date that you believe is wrong is the most useful report: say which
source disagrees.

## Acknowledgements

This project wouldn't be possible without:

- **[Day.js](https://day.js.org)** - The amazing 2KB immutable date library
- **[Dayjs-Jalali-Plugin](https://github.com/zoomit-org/Dayjs-Jalali-Plugin)** - Inspiration for Persian calendar integration
- **[Jalaliday Plugin](https://github.com/alibaba-aero/jalaliday)** - Additional Persian calendar insights
- **All contributors** who have helped improve this project

Special thanks to the calendar system experts and communities who provided accurate conversion algorithms and cultural context.


## License

This project is **DUAL LICENSED**:

### For Non-Commercial Use
- **License**: Creative Commons Attribution-NonCommercial 4.0 International (CC BY-NC 4.0)
- **Free to use** for personal projects, education, and non-profit organizations

### For Commercial Use
- A valid commercial license is required when you or your company earns revenue directly or indirectly using this project
- **[Contact us for commercial licensing](https://calidy.com/engineering)**

**See [LICENSE.md](LICENSE.md) for complete details.**

---

<p align="center">
  Made by <a href="https://calidy.com">Calidy</a>
</p>
