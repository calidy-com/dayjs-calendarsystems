<p align="center">
  <a href="https://calidy.com/engineering">
    <img src="https://calidy.com/wp-content/uploads/sites/14/2023/05/dayjs-calendarsystems-plugin-logo.png" alt="Dayjs Calendar Systems Plugin - Support for Persian, Hijri, Hebrew, Ethiopian, Chinese, Mars and more" width="448px" style="max-width:100%;"/>
  </a>
</p>

<h1 align="center">Day.js Calendar Systems Plugin</h1>

<p align="center">
  <strong>Unlock 200+ million users worldwide with non-Gregorian calendar support for Day.js</strong>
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
  <a href="#-quick-start"><b>Quick Start</b></a> •
  <a href="#-supported-calendars"><b>Calendars</b></a> •
  <a href="#-features"><b>Features</b></a> •
  <a href="#-documentation"><b>Docs</b></a> •
  <a href="#-contributing"><b>Contributing</b></a> •
  <a href="LICENSE.md"><b>License</b></a>
</p>

---

## 🌍 Why This Plugin?

Extend [Day.js](https://day.js.org) to work seamlessly with **non-Gregorian calendar systems** used by millions worldwide. Whether you're building apps for Persian New Year (Nowruz), Islamic holidays (Ramadan, Eid), Jewish festivals (Passover, Hanukkah), or even planning missions to Mars, this plugin has you covered.

### Perfect For:
- 🌐 **International applications** serving diverse user bases
- 📱 **Cultural apps** displaying local calendar systems
- 🕌 **Religious applications** for Islamic, Jewish, Ethiopian Orthodox communities
- 🚀 **Space tech** and Mars mission planning
- 📊 **Historical research** with accurate date conversions
- 🎉 **Event planning** across different calendar systems

---

## ⚡ Quick Start

### Installation

```bash
# npm
npm install @calidy/dayjs-calendarsystems dayjs

# yarn
yarn add @calidy/dayjs-calendarsystems dayjs

# pnpm
pnpm add @calidy/dayjs-calendarsystems dayjs
```

### Basic Usage

```javascript
import dayjs from 'dayjs';
import calendarSystems from '@calidy/dayjs-calendarsystems';
import PersianCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/PersianCalendarSystem';

// Extend Day.js with calendar systems support
dayjs.extend(calendarSystems);

// Register the Persian calendar
dayjs.registerCalendarSystem('persian', new PersianCalendarSystem());

// Convert current date to Persian calendar
const persianDate = dayjs().toCalendarSystem('persian');
console.log(persianDate.format('YYYY-MM-DD')); // Example: "1403-08-15"

// Create a date from Persian calendar
const nowruz = dayjs.fromCalendarSystem('persian', 1403, 1, 1);
console.log(nowruz.format('YYYY-MM-DD')); // "2024-03-20"
```

**That's it!** You're now working with Persian dates using the familiar Day.js API. 🎉

---

## 📅 Supported Calendars

| Calendar System | Region/Users | Status | Import Path |
|----------------|--------------|--------|-------------|
| **Gregorian** 🌍 | Worldwide (default) | ✅ Built-in | Default |
| **Persian** (Jalali) 🇮🇷 | Iran, Afghanistan (~100M) | ✅ Production | `PersianCalendarSystem` |
| **Islamic** (Hijri) 🕌 | Muslim world (~1.8B) | ✅ Production | `HijriCalendarSystem` |
| **Hebrew** (Jewish) 🕎 | Jewish communities (~15M) | ✅ Production | `HebrewCalendarSystem` |
| **Ethiopian** 🇪🇹 | Ethiopia, Eritrea (~120M) | ✅ Production | `EthiopianCalendarSystem` |
| **Chinese** 🇨🇳 | East Asia (~1.5B) | ✅ Production | `ChineseCalendarSystem` |
| **Korean** (Dangi) 🇰🇷 | Korea | ✅ Production | `DangiCalendarSystem` |
| **Amazigh** (Berber) ⵣ | North Africa (~30M) | ✅ Production | `AmazighCalendarSystem` |
| **Mars** (Darian) 🔴 | Future Mars settlers 🚀 | ✅ Production | `MarsCalendarSystem` |
| **Indian** (Saka) 🇮🇳 | India, civil calendar | ✅ Production | `IndianCalendarSystem` |
| **Buddhist** 🇹🇭 | Thailand | ✅ Production | `BuddhistCalendarSystem` |
| **Japanese** 🇯🇵 | Japan, with eras | ✅ Production | `JapaneseCalendarSystem` |
| **Minguo** (ROC) 🇹🇼 | Taiwan | ✅ Production | `RocCalendarSystem` |
| **Coptic** | Coptic Orthodox Church | ✅ Production | `CopticCalendarSystem` |
| **Ethiopian**, Amete Alem era | Ethiopia | ✅ Production | `EthiopianAmeteAlemCalendarSystem` |
| **Islamic**, civil | Tabular, from a Friday | ✅ Production | `IslamicCivilCalendarSystem` |
| **Islamic**, tabular | Tabular, from a Thursday | ✅ Production | `IslamicTabularCalendarSystem` |

**Total reach: 3.5+ billion potential users worldwide!**

---

## ✨ Features

### Core Features
- ✅ **16 calendar systems**, and Gregorian
- ✅ **Full Day.js API compatibility** - use all methods you know and love
- ✅ **Bidirectional conversions** - convert between any calendar systems
- ✅ **TypeScript support** with complete type definitions
- ✅ **Lightweight** - minimal bundle size impact (~4KB minified)
- ✅ **Zero dependencies** (except Day.js peer dependency)
- ✅ **Immutable** - follows Day.js immutability principles
- ✅ **Locale support** - proper month/weekday names for each calendar
- ✅ **Custom calendars** - easily add your own calendar systems

### Advanced Features
- 🔄 **Accurate conversions** with leap year support
- 🌙 **Lunar calendars** (Hijri) with Umm al-Qura calculations
- 🌞 **Solar calendars** (Persian, Ethiopian, Gregorian)
- 🌗 **Lunisolar calendars** (Hebrew, Chinese) with leap month support
- 🧮 **Historical accuracy** tested against known historical dates
- 📊 **60-year sexagenary cycle** for Chinese calendar
- 🐉 **Zodiac animals** for Chinese calendar
- 🔴 **Mars Sol Date** calculations for Darian calendar
- ⚡ **Optimized performance** with efficient conversion algorithms

---

## 📖 Documentation

### Table of Contents
- [Quick Examples](#-quick-examples)
- [Supported Calendars](#-supported-calendars)
  - [Persian Calendar](#1-persian-calendar-jalali-shamsi)
  - [Islamic Calendar](#2-islamic-calendar-hijri)
  - [Hebrew Calendar](#3-hebrew-calendar-jewish)
  - [Ethiopian Calendar](#4-ethiopian-calendar)
  - [Chinese Calendar](#5-chinese-calendar)
  - [Amazigh Calendar](#6-amazigh-calendar-berber)
  - [Mars Calendar](#7-mars-calendar-darian)
  - [Indian National Calendar](#8-indian-national-calendar-saka)
  - [Calendars with fixed rules](#9-calendars-with-fixed-rules)
- [Helpers](#-helpers)
- [API Reference](#-api-reference)
- [Advanced Usage](#-advanced-usage)
- [Custom Calendar Systems](#-creating-custom-calendar-systems)
- [Best Practices](#-best-practices)
- [Migration Guide](#-migration-guide)

---

## 🚀 Quick Examples

### Example 1: Persian New Year (Nowruz)
```javascript
import dayjs from 'dayjs';
import calendarSystems from '@calidy/dayjs-calendarsystems';
import PersianCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/PersianCalendarSystem';

dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem('persian', new PersianCalendarSystem());

// Find when Nowruz 1404 will be
const nowruz1404 = dayjs.fromCalendarSystem('persian', 1404, 1, 1);
console.log(`Nowruz 1404: ${nowruz1404.format('MMMM D, YYYY')}`);
// Output: "March 21, 2025"
```

### Example 2: Ramadan Start Date
```javascript
import HijriCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/HijriCalendarSystem';

dayjs.registerCalendarSystem('hijri', new HijriCalendarSystem());

// Convert today to Hijri to check if it's Ramadan
const today = dayjs().toCalendarSystem('hijri');
const isRamadan = today.month() === 8; // Ramadan is the 9th month (0-indexed)
console.log(`Is Ramadan: ${isRamadan}`);
```

### Example 3: Chinese New Year
```javascript
import ChineseCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/ChineseCalendarSystem';

dayjs.registerCalendarSystem('chinese', new ChineseCalendarSystem());

// Find the zodiac animal for current year
const calendar = new ChineseCalendarSystem();
const chineseDate = dayjs().toCalendarSystem('chinese');
const zodiac = calendar.getZodiacAnimal(chineseDate.year());
console.log(`Current year zodiac: ${zodiac}`);
```

### Example 4: Multi-Calendar Display
```javascript
// Show the same date across multiple calendars
const today = dayjs();

const calendars = [
  { name: 'Gregorian', system: 'gregory' },
  { name: 'Persian', system: 'persian' },
  { name: 'Hijri', system: 'hijri' },
  { name: 'Hebrew', system: 'hebrew' },
  { name: 'Ethiopian', system: 'ethiopian' },
  { name: 'Chinese', system: 'chinese' },
];

calendars.forEach(({ name, system }) => {
  const date = today.toCalendarSystem(system);
  console.log(`${name}: ${date.format('YYYY-MM-DD')}`);
});
```

---

### Accuracy

The Hijri (Umm al-Qura), Persian, Hebrew, Ethiopian, Chinese, Korean and Indian calendars are checked
against [ICU](https://icu.unicode.org/), the library behind `Intl`, in both directions: every
day from 1900 to 2100, for Hijri every day of AH 1300–1600, and for Indian every day from 1700 to 2400. The
calendars with fixed rules are checked for every day from 1700 to 2400, Japanese from 1873 and Minguo from 1912. Conversions do not
need `Intl`, so they give the same dates in runtimes without full ICU data, except for the
Chinese and Korean calendars, which read their months from it.

```bash
npm run test:icu                      # source, in the current time zone (TZ=Asia/Tehran npm run test:icu)
npm run build && npm run crosscheck   # built package, in eight time zones, with counts
npm run test:matrix                   # clock changes, in 36 pairs of time zones
```

`npm test` checks 1 of 397 instants near clock changes. CI checks all of them, in 36 pairs
of time zones and with two versions of Day.js (`MATRIX_EVERY=1 npm run test:matrix`). What
Day.js itself gets wrong there is listed in `scripts/icu-crosscheck/dayjsDefects.json`; one
case more or less fails the test.

---

## 📚 Supported Calendars

### 1. Persian Calendar (Jalali, Shamsi)

The Persian calendar (also known as Jalali or Shamsi calendar) is one of the most accurate solar calendars in use today. It's the official calendar of Iran and Afghanistan.

```javascript
import PersianCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/PersianCalendarSystem';

dayjs.registerCalendarSystem('persian', new PersianCalendarSystem());

const persianDate = dayjs().toCalendarSystem('persian');
console.log(persianDate.format('YYYY/MM/DD')); // e.g., "1403/08/15"
```

**Key Features:**
- 🌞 Solar calendar aligned with vernal equinox
- 📅 12 months: 6 × 31 days, 5 × 30 days, 1 × 29/30 days
- 🎊 New Year (Nowruz) on March 20/21
- 🔢 Year 1403 (as of 2024 CE)
- ⚖️ One of the most astronomically accurate calendars

**Common Use Cases:**
- Iranian business applications
- Afghan government systems
- Nowruz celebration planning
- Persian cultural events

---

### 2. Islamic Calendar (Hijri)

The Islamic calendar (Hijri) is a purely lunar calendar used by Muslims worldwide to determine religious observances.

```javascript
import HijriCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/HijriCalendarSystem';

dayjs.registerCalendarSystem('hijri', new HijriCalendarSystem());

const hijriDate = dayjs().toCalendarSystem('hijri');
console.log(hijriDate.format('YYYY-MM-DD')); // e.g., "1446-03-15"
```

**Key Features:**
- 🌙 Lunar calendar (12 lunar months)
- 📅 354 or 355 days per year (10-11 days shorter than solar year)
- 🕌 Based on Umm al-Qura calculations (official Saudi system)
- 📍 Year 1 = 622 CE (Hijra of Prophet Muhammad)
- 🎉 Used for Ramadan, Eid, Hajj dates

**Range:** the month lengths for **AH 1300–1600** (November 1882 to November 2174) are the
table in ICU, the library behind `Intl`. They were not compared with the calendar that
Saudi Arabia publishes, and for future years that calendar can still change. Outside that
range the library continues with the civil (tabular) Islamic calendar, as ICU does. Those
dates can differ by a day or two from what an authority would announce.

**Common Use Cases:**
- Islamic prayer time apps
- Ramadan and Eid date calculators
- Islamic event planning
- Religious calendar displays

---

### 3. Hebrew Calendar (Jewish)

The Hebrew calendar is a lunisolar calendar used predominantly for Jewish religious observances.

```javascript
import HebrewCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/HebrewCalendarSystem';

dayjs.registerCalendarSystem('hebrew', new HebrewCalendarSystem());

const hebrewDate = dayjs().toCalendarSystem('hebrew');
console.log(hebrewDate.format('YYYY-MM-DD')); // e.g., "5785-03-15"
```

**Key Features:**
- 🌗 Lunisolar calendar (lunar months + solar year alignment)
- 📅 12 or 13 months (leap year has extra month Adar I)
- 🔢 7 leap years every 19 years (Metonic cycle)
- 📍 Year 1 = 3761 BCE (traditional creation date)
- 🕍 Used for Jewish holidays (Rosh Hashanah, Passover, Hanukkah)

**Common Use Cases:**
- Jewish holiday planning apps
- Synagogue calendar systems
- Hebrew date displays
- Bar/Bat Mitzvah date calculations

---

### 4. Ethiopian Calendar

The Ethiopian calendar (Ge'ez calendar) is the principal calendar used in Ethiopia and Eritrea, approximately 7-8 years behind the Gregorian calendar.

```javascript
import EthiopianCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/EthiopianCalendarSystem';

dayjs.registerCalendarSystem('ethiopian', new EthiopianCalendarSystem());

const ethiopianDate = dayjs().toCalendarSystem('ethiopian');
console.log(ethiopianDate.format('YYYY-MM-DD')); // e.g., "2017-03-15"
```

**Key Features:**
- 🌞 Solar calendar based on Coptic calendar
- 📅 13 months: 12 × 30 days + Pagumen (5-6 days)
- 🎊 New Year (Enkutatash) on September 11
- 🔢 Currently year ~2017 (when Gregorian is 2024)
- ⛪ Official calendar of Ethiopia and Ethiopian Orthodox Church

**Common Use Cases:**
- Ethiopian business applications
- Orthodox church calendars
- Ethiopian government systems
- Cultural event planning

---

### 5. Chinese Calendar

The Chinese calendar is a lunisolar calendar with a rich cultural heritage spanning over 2000 years, used throughout East Asia.

```javascript
import ChineseCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/ChineseCalendarSystem';

dayjs.registerCalendarSystem('chinese', new ChineseCalendarSystem());

const chineseDate = dayjs().toCalendarSystem('chinese');
console.log(chineseDate.format('YYYY-MM-DD')); // e.g., "2025-11-15"

// Get zodiac animal
const calendar = new ChineseCalendarSystem();
const zodiac = calendar.getZodiacAnimal(2025);
console.log(`Zodiac: ${zodiac}`); // e.g., "Snake"

// Get sexagenary cycle
const cycle = calendar.getSexagenaryCycle(2025);
console.log(`Cycle: ${cycle.cycleName}`); // e.g., "Yǐ-Sì"
```

Years are numbered by the Gregorian year in which they start, as in `Intl`, and months
by their position. 2025 has a leap sixth month, so it has 13 months and the seventh month
is at position 8 (`month()` 7). `format('MMMM')` names the leap month.

The Korean calendar (Dangi) works the same way, with `DangiCalendarSystem`. Both need the
ICU data of the runtime, which browsers and Node.js include; without it they throw. They
cover the Gregorian years 2 to 4000.

**Key Features:**
- 🌗 Lunisolar calendar (lunar months with solar year alignment)
- 📅 12 or 13 months per year (leap month ~7 times in 19 years)
- 🐉 12 zodiac animals rotating each year
- 🔄 60-year sexagenary cycle (Heavenly Stems + Earthly Branches)
- 🎊 New Year (Spring Festival) between Jan 21 - Feb 20
- 🌾 24 solar terms for agriculture

**Common Use Cases:**
- Chinese New Year date calculations
- Zodiac animal determination
- Traditional festival planning
- East Asian cultural applications
- Fortune telling and astrology apps

---

### 6. Amazigh Calendar (Berber)

The Amazigh calendar (Berber calendar) is used by Berber communities across North Africa, with year 1 corresponding to 950 BCE.

```javascript
import AmazighCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/AmazighCalendarSystem';

dayjs.registerCalendarSystem('amazigh', new AmazighCalendarSystem());

const amazighDate = dayjs().toCalendarSystem('amazigh');
console.log(amazighDate.format('YYYY-MM-DD')); // e.g., "2974-03-15"
```

**Key Features:**
- 🌞 Solar calendar based on Julian calendar
- 📅 12 months following agricultural seasons
- 🎊 New Year (Yennayer) on January 12-14
- 🔢 Year 2974 (as of 2024 CE)
- 🏛️ Year 1 = 950 BCE (Shoshenq I became Pharaoh)

**Common Use Cases:**
- North African cultural applications
- Berber community apps
- Cultural heritage preservation
- Amazigh New Year celebrations

---

### 7. Mars Calendar (Darian)

The Darian calendar is a proposal for dates on Mars. The Mars date of a day on Earth is the sol
(solar day) at the prime meridian of Mars at noon of that day.

```javascript
import MarsCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/MarsCalendarSystem';

dayjs.registerCalendarSystem('mars', new MarsCalendarSystem());

// The day on which Perseverance landed
const landing = dayjs('2021-02-18').toCalendarSystem('mars');
console.log(landing.format('D MMMM YYYY')); // "13 Sagittarius 0219"
```

- 24 months of 27 or 28 sols, and 668 or 669 sols per year. Year 0 starts in March 1609
- A sol is 40 minutes longer than a day, so one day of 37 has the same date as the day before
- `day` and `week` are units of Earth, `month` and `year` are units of Mars
- Checked against 43 published dates of Mars missions

**📖 [Complete Mars Calendar Documentation](MARS_CALENDAR.md)**

---

### 8. Indian National Calendar (Saka)

The official civil calendar of India since 1957, used next to the Gregorian calendar.

```javascript
import IndianCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/IndianCalendarSystem';

dayjs.registerCalendarSystem('indian', new IndianCalendarSystem());

// The day on which India adopted it
const date = dayjs('1957-03-22').toCalendarSystem('indian');
console.log(date.format('D MMMM YYYY')); // "1 Chaitra 1879"
```

- 12 months. Years count from 78 CE and start on 22 March, or on 21 March in a Gregorian leap year
- Month names come from `Intl`, for example in Hindi, Bengali or Tamil
- Regional and religious calendars of India, such as Vikram Samvat, are lunisolar and not included

---

### 9. Calendars with fixed rules

```javascript
import IslamicCivilCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/IslamicCivilCalendarSystem';

dayjs.registerCalendarSystem('islamic-civil', new IslamicCivilCalendarSystem());
```

| Class | What it is |
|---|---|
| `BuddhistCalendarSystem` | Gregorian months, years 543 higher. The year always starts in January |
| `RocCalendarSystem` | Gregorian months, 1912 is the year 1 |
| `JapaneseCalendarSystem` | Gregorian months. `year()` is the Gregorian year, because an era can start on any day. `getEra()` has the era |
| `CopticCalendarSystem` | 13 months, counted from 284 CE |
| `EthiopianAmeteAlemCalendarSystem` | The Ethiopian calendar, with years 5500 higher |
| `IslamicCivilCalendarSystem`, `IslamicTabularCalendarSystem` | A fixed cycle of 30 years. The second is always one day ahead |

There is no single Islamic calendar, so the package never chooses one. `HijriCalendarSystem` is the
Umm al-Qura calendar of Saudi Arabia. Dates that depend on seeing the new moon can differ from all
three by a day or two, and no calculation can know them.

---

## 🧰 Helpers

Each is an import of its own, so a bundle has only what it uses.

```javascript
import { formatDate, formatDualDate, getEra, toNumerals } from '@calidy/dayjs-calendarsystems/helpers/intl';
import { getMonthGrid, getYearMonths } from '@calidy/dayjs-calendarsystems/helpers/grid';
import { getWeekInfo, startOfWeek, isWeekend } from '@calidy/dayjs-calendarsystems/helpers/weeks';
import { parseDate, findDateError } from '@calidy/dayjs-calendarsystems/helpers/input';
import { supportedCalendars } from '@calidy/dayjs-calendarsystems/helpers/calendars';

const date = dayjs('2027-01-01').toCalendarSystem('persian');

// In any language, without a Day.js locale
formatDate(date, { locale: 'fa' });                       // '۱۱ دی ۱۴۰۵'
formatDate(date, { locale: 'fa', numerals: 'latn' });     // '11 دی 1405'
formatDualDate(date, { locale: 'en-GB' });                // '11 Dey 1405 (1 January 2027)'
toNumerals(date.format('YYYY/MM/DD'), 'arabext');         // '۱۴۰۵/۱۰/۱۱'

// For a date picker
const { firstDay } = getWeekInfo('fa-IR');                // 6, Saturday
getMonthGrid(date, { firstDay, weeks: 6 });               // 6 weeks of { date, year, month, day, isInMonth }
getYearMonths(date, { locale: 'fa' });                    // 12 of { date, month, name, days }
startOfWeek(date, 'fa-IR');                               // Saturday, 26 December 2026
isWeekend(date, 'fa-IR');                                 // true, a Friday

// For a text field. The order of the fields is never guessed
const persian = date.getCalendarSystem();
parseDate('۱۴۰۵/۱۰/۱۱', persian);                          // { year: 1405, month: 10, day: 11 }
parseDate('1405/10/31', persian);                         // null, Dey has 30 days
findDateError(persian, 1405, 10, 31);                     // 'day'

supportedCalendars();                                     // [{ name, className, intlCalendar }, …]
```

`formatDate()` takes the options of `Intl.DateTimeFormat`. It throws if `Intl` does not know the
calendar, as for Mars and Amazigh, and never writes a Gregorian date instead.

---

## 🔧 API Reference

### Plugin Registration

```javascript
import dayjs from 'dayjs';
import calendarSystems from '@calidy/dayjs-calendarsystems';

// Extend Day.js (do this once, before using calendar systems)
dayjs.extend(calendarSystems);
```

### Register Calendar System

```javascript
import PersianCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/PersianCalendarSystem';

// Register a calendar system with a unique identifier
dayjs.registerCalendarSystem('persian', new PersianCalendarSystem());

// You can also use a different identifier
dayjs.registerCalendarSystem('jalali', new PersianCalendarSystem());
```

### Convert TO a Calendar System

```javascript
// Convert current Day.js instance to another calendar
const gregorianDate = dayjs('2024-03-20');
const persianDate = gregorianDate.toCalendarSystem('persian');

console.log(persianDate.format('YYYY-MM-DD')); // "1403-01-01"

// All Day.js methods work on the converted instance
console.log(persianDate.year());     // 1403
console.log(persianDate.month());    // 0 (Farvardin, 0-indexed)
console.log(persianDate.date());     // 1
console.log(persianDate.day());      // Day of week
```

### Create FROM a Calendar System

```javascript
// Create a Day.js instance from a date in a calendar system.
// The month is 1-based here (1 = Farvardin), unlike `.month()`, which is 0-based.
const persianNewYear = dayjs.fromCalendarSystem('persian', 1403, 1, 1);

// The result is a standard (Gregorian) Day.js instance
console.log(persianNewYear.format('YYYY-MM-DD')); // "2024-03-20"

// Convert it to work in the calendar
const persianDate = persianNewYear.toCalendarSystem('persian');
console.log(persianDate.format('YYYY-MM-DD')); // "1403-01-01"

// Hour, minute, second and millisecond are optional
dayjs.fromCalendarSystem('persian', 1403, 1, 1, 14, 30);

// Year, month and day can be text, for example from a form, if they are whole numbers
// in ASCII digits. Anything else that is not a whole number throws a RangeError.
dayjs.fromCalendarSystem('persian', '1403', '01', '01');
```

### One Calendar per Instance

A calendar belongs to one Day.js instance. Every other Day.js object, in your code or
in a library that shares your copy of Day.js, behaves as if the plugin were not there:
the plugin adds methods to Day.js but replaces none, and never changes a locale.

There is no default calendar, because it would be shared by everything in the process,
for example by all users of a server. Keep the calendar with the user instead:

```javascript
const forUser = (user, date) =>
  dayjs(date).toCalendarSystem(user.calendar).tz(user.timeZone).locale(user.locale);
```

### Time Zones

With the `utc` and `timezone` plugins, in any order, the native date is the date in the
zone of the instance:

```javascript
const date = dayjs.utc('2024-03-20T20:45').toCalendarSystem('persian');
date.format('YYYY-MM-DD HH:mm');                     // "1403-01-01 20:45"
date.tz('Asia/Tehran').format('YYYY-MM-DD HH:mm');   // "1403-01-02 00:15"
```

The plugin changes the calendar and never the time: however Day.js made an object,
`date.toCalendarSystem(name)` shows the same time of day and the same civil day as `date`.
Its `valueOf()` and `toISOString()` return what those of `date` return.

For exact arithmetic in a time zone, choose the calendar first, then the zone, then
calculate. The result does not depend on the time zone of the server:

```javascript
dayjs(date).toCalendarSystem('persian').tz('America/New_York').add(5, 'month');   // exact
dayjs(date).tz('America/New_York').add(5, 'month').toCalendarSystem('persian');   // as Day.js
```

In the second line Day.js calculates. It keeps the offset from before a clock change, so the
time of day is right but the instant can be an hour off. For 10 January 2025 at 12:00 in New
York, both lines show 12:00, but Day.js prints `12:00 -05:00` in June, when New York is at
-04:00. If you go on from there:

| | `.add(1, 'day')` | `.add(1, 'hour')` |
|---|---|---|
| Day.js | 12:00 -05:00 | 13:00 -05:00 |
| The object with a calendar | 12:00 -04:00 | 14:00 -04:00, the same instant |

Days count from the time shown, and hours from the instant. That instant is 13:00 on the
clocks of New York, so an hour later they show 14:00.

Close to clock changes of the server, `.tz(zone)` of Day.js can also show or report another
hour, and the calendar then does the same. With the server in London:

| | Day.js and the calendar | Right |
|---|---|---|
| `dayjs('2024-03-30T21:45Z').tz('Asia/Tehran')` shows | 02:15 | 01:15 |
| `dayjs('2023-10-29T01:00Z').tz('UTC').toISOString()`, before Day.js 1.11.22 | 02:00Z | 01:00Z |

For dates since 1970, servers that run in UTC do not have this problem.

Comparisons without a unit (`isSame(date)`, `isBefore(date)`) compare instants, whatever the
calendar. With a unit, they use the units of the calendar: `isSame(date, 'month')` means the
same Persian month.

When clocks change in the zone of the instance:

- Of a time that the clock shows twice, the first is taken, as in `Date`, and the last for
  the end of a day or a longer unit. `startOf` and `endOf` of an hour or less, and `set` of a
  minute or less, stay in the same one.
- A time that the clock skips moves forward. The end of a day moves back, to stay on the day.
- Old offsets have seconds (Tehran was at +03:25:44 until 1935). Times and instants are
  exact; only `format('Z')` is rounded to the minute.

### Impossible Dates

Values from users are safe to pass on. Whole numbers can be text (`"1403"`). Fractions, `NaN`, infinite and huge numbers end at
once, in an explicit error:

- `add`, `subtract`, `set`, `startOf` and `endOf` give an invalid object, as in Day.js.
  Check it with `isValid()`.
- `dayjs.fromCalendarSystem()` and the methods of the calendar systems throw a `RangeError`.

Days may overflow, as in `new Date()`: day 31 of a month of 30 days is the first of the next.

### Get Registered Calendar System

```javascript
// Retrieve a registered calendar system instance
const persianCalendar = dayjs.getRegisteredCalendarSystem('persian');

// Access calendar-specific methods
const monthNames = persianCalendar.monthNames();
console.log(monthNames); // ['Farvardin', 'Ordibehesht', ...]
```

### All Day.js Methods Work!

Once you have a calendar-system-aware Day.js instance, all standard methods work:

```javascript
const persianDate = dayjs().toCalendarSystem('persian');

// Formatting
persianDate.format('YYYY-MM-DD');
persianDate.format('YYYY/MM/DD HH:mm:ss');
persianDate.format('dddd, MMMM D, YYYY');

// Manipulation
persianDate.add(1, 'month');
persianDate.subtract(1, 'year');
persianDate.startOf('month');
persianDate.endOf('year');

// Display
persianDate.year();
persianDate.month();
persianDate.date();
persianDate.day();
persianDate.hour();
persianDate.minute();

// Query
persianDate.isBefore(otherDate);
persianDate.isAfter(otherDate);
persianDate.isSame(otherDate);
persianDate.isLeapYear();
persianDate.daysInMonth();

// Compare
persianDate.diff(otherDate, 'day');
persianDate.diff(otherDate, 'month');
```

Months and years are native ones:

- `add` and `set` keep the day of the month, or take the last day of a shorter month.
- `month()` is 0-based. Hebrew months count from Nisan, so the Hebrew year starts with
  month 6 (Tishri); `startOf('year')` is 1 Tishri.
- Weeks start on the `weekStart` of the locale, as in Day.js.

**Limit of `diff`:** the object on the left must have the calendar if you count months or
years. Day.js compares month numbers, and the plugin does not change Day.js. A date without
a calendar therefore gives a wrong number, without an error, when the other date has one:

```javascript
const from = dayjs('2024-01-01');
const to = dayjs('2025-01-01').toCalendarSystem('persian');

from.diff(to, 'month');                              // ❌ meaningless
from.toCalendarSystem('persian').diff(to, 'month');  // ✅ Persian months
from.diff(to.toCalendarSystem(), 'month');           // ✅ Gregorian months
from.diff(to, 'day');                                // ✅ weeks, days and shorter are always right
```

---

## 🎓 Advanced Usage

### Multi-Calendar Applications

Build apps that display the same date across multiple calendars:

```javascript
function displayInAllCalendars(date) {
  const systems = ['gregory', 'persian', 'hijri', 'hebrew', 'ethiopian', 'chinese'];

  return systems.map(system => ({
    calendar: system,
    date: date.toCalendarSystem(system).format('YYYY-MM-DD')
  }));
}

const today = dayjs();
console.table(displayInAllCalendars(today));
```

### Calendar System Chaining

Convert between multiple calendar systems:

```javascript
const date = dayjs('2024-01-01')           // Start with Gregorian
  .toCalendarSystem('persian')              // Convert to Persian
  .add(1, 'month')                          // Add 1 Persian month
  .toCalendarSystem('hijri')                // Convert to Hijri
  .subtract(5, 'day')                       // Subtract 5 days
  .toCalendarSystem('gregory');             // Convert back to Gregorian

console.log(date.format('YYYY-MM-DD'));
```

### Holiday Calculations

```javascript
// Find Persian New Year (Nowruz) for next 5 years
function getNextNowruzDates(count = 5) {
  const currentYear = dayjs().toCalendarSystem('persian').year();

  return Array.from({ length: count }, (_, i) => {
    const persianYear = currentYear + i;
    const nowruz = dayjs.fromCalendarSystem('persian', persianYear, 1, 1);
    return {
      persianYear,
      gregorianDate: nowruz.toCalendarSystem('gregory').format('YYYY-MM-DD'),
      dayOfWeek: nowruz.format('dddd')
    };
  });
}

console.table(getNextNowruzDates());
```

### Leap Year Across Calendars

```javascript
function compareLeapYears(year) {
  const date = dayjs(`${year}-01-01`);

  const calendars = ['gregory', 'persian', 'hebrew', 'ethiopian'];

  return calendars.map(system => ({
    calendar: system,
    year: date.toCalendarSystem(system).year(),
    isLeap: date.toCalendarSystem(system).isLeapYear()
  }));
}

console.table(compareLeapYears(2024));
```

### Working with Locales

```javascript
import 'dayjs/locale/fa'; // Persian locale
import 'dayjs/locale/ar'; // Arabic locale
import 'dayjs/locale/he'; // Hebrew locale

const persianDate = dayjs().toCalendarSystem('persian').locale('fa');
console.log(persianDate.format('MMMM')); // "فروردین"

const hijriDate = dayjs().toCalendarSystem('hijri').locale('ar');
console.log(hijriDate.format('MMMM')); // Month name in Arabic
```

---

## 🛠️ Creating Custom Calendar Systems

Extend `CalendarSystemBase` with the two conversions and the month names:

```javascript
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

// Register and use your custom calendar
dayjs.registerCalendarSystem('custom', new MyCustomCalendarSystem());
const customDate = dayjs().toCalendarSystem('custom');
```

**See the source code of existing calendars for complete examples:**
- [PersianCalendarSystem](src/calendarSystems/PersianCalendarSystem.js)
- [HijriCalendarSystem](src/calendarSystems/HijriCalendarSystem.js)
- [MarsCalendarSystem](src/calendarSystems/MarsCalendarSystem.js)

---

## 💡 Best Practices

### 1. Register Calendar Systems Once

```javascript
// ✅ Good: Register once during app initialization
// app-init.js or main.js
import dayjs from 'dayjs';
import calendarSystems from '@calidy/dayjs-calendarsystems';
import PersianCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/PersianCalendarSystem';

dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem('persian', new PersianCalendarSystem());

// ❌ Avoid: Registering repeatedly
// Don't do this in every component/function
```

### 2. Use Consistent Calendar Identifiers

```javascript
// ✅ Good: Use standard identifiers
dayjs.registerCalendarSystem('persian', new PersianCalendarSystem());
dayjs.registerCalendarSystem('hijri', new HijriCalendarSystem());

// ❌ Avoid: Inconsistent naming
dayjs.registerCalendarSystem('Persian', new PersianCalendarSystem());
dayjs.registerCalendarSystem('islamic', new HijriCalendarSystem());
```

### 3. Keep Instances Immutable

```javascript
// ✅ Good: Create new instances for modifications
const date1 = dayjs().toCalendarSystem('persian');
const date2 = date1.add(1, 'month'); // Returns new instance
console.log(date1.month()); // Original unchanged
console.log(date2.month()); // New month

// Day.js is immutable by design - this plugin maintains that
```

### 4. Handle Conversion Errors

```javascript
// ✅ Good: Validate before conversion
try {
  const date = dayjs.fromCalendarSystem('persian', 1403, 1, 1);
  console.log(date.format('YYYY-MM-DD'));
} catch (error) {
  console.error('Invalid date:', error);
}
```

### 5. Use TypeScript for Type Safety

```typescript
import type { Dayjs } from 'dayjs';

function convertToPersian(date: Dayjs): Dayjs {
  return date.toCalendarSystem('persian');
}
```

---

## 🔄 Migration Guide

### From Version 2 to 3

Version 3.0.0 corrects the conversions, gives every object its own calendar and changes some
results on purpose. Check these points before you update:

| Version 2 | Version 3 |
|---|---|
| Hijri, Persian and Ethiopian dates could be wrong, mostly when converting to Gregorian | They equal ICU. If you stored converted dates, compare them again |
| `dayjs.fromCalendarSystem()` could be a day off, and ignored the time | It is exact and uses the time. The month is 1-based |
| `dayjs.toCalendarSystem.setDefault('persian')` set the calendar that `.toCalendarSystem()` used without an argument, for the whole process. `dayjs.toCalendarSystem('persian')` had no effect | Both throw. Call `.toCalendarSystem('persian')` on the instance; without an argument it is Gregorian |
| `day(n)` set the day of the month | It sets the day of the week, as in Day.js. `date(n)` sets the day of the month |
| `add(n, 'day')` and `add(n, 'week')` went to midnight | They keep the time of day, as in Day.js |
| In the Hebrew calendar, `startOf('year')` was 1 Nisan | It is 1 Tishri, the Hebrew New Year. Months are still numbered from Nisan: Tishri is `month()` 6 and prints as `07`, while ICU calls it month 1 |
| Amazigh leap years followed two rules that disagreed | A year is leap if the Gregorian year it starts in is leap. Dates after the second month can move by one day |
| Chinese years were numbered from 2637 BCE (4662) and dates were approximate | Years are numbered by the Gregorian year in which they start (2025) and dates equal ICU. The cyclic name is available: `dayjs.getRegisteredCalendarSystem('chinese').getSexagenaryCycle(2025).cycleName` is `Yǐ-Sì` |
| Chinese months were numbered 1 to 12 | By position, so after a leap month the numbers move by one, and a year can have 13 |
| Impossible values gave wrong dates, `NaN` or a loop without end | Conversions throw a `RangeError`, objects become invalid |
| Mars years were counted from 1873 (2024 was 79), and dates converted back one or two days early | They are counted from 1609, as in the Darian calendar since 2002 (2024 is 220), and convert back to the same date. `dddd` is the weekday on Earth |
| In TypeScript, `CalendarSystemBase` was a named export, which the JavaScript did not have | `import CalendarSystemBase from '…/calendarSystems/CalendarSystemBase'` |
| With `tz()` and `utc()`, the native date was the one in the time zone of the process | It is the one in the zone of the instance |
| `add()`, `startOf()`, `clone()`, `locale()`, `date()` and others were replaced on the Day.js prototype | They are not. Objects without a calendar use the code of Day.js |
| `.locale()` changed the month names of the shared locale, also for Gregorian dates | It changes only the instance. Gregorian dates use the month names of Day.js |

### From Other Libraries

#### From moment-jalaali
```javascript
// Before (moment-jalaali)
const m = require('moment-jalaali');
const date = m('1403/01/01', 'jYYYY/jMM/jDD');

// After (@calidy/dayjs-calendarsystems)
import dayjs from 'dayjs';
import calendarSystems from '@calidy/dayjs-calendarsystems';
import PersianCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/PersianCalendarSystem';

dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem('persian', new PersianCalendarSystem());
const date = dayjs.fromCalendarSystem('persian', 1403, 1, 1);
```

#### From moment-hijri
```javascript
// Before (moment-hijri)
const moment = require('moment-hijri');
const date = moment('1446/03/15', 'iYYYY/iMM/iDD');

// After (@calidy/dayjs-calendarsystems)
import dayjs from 'dayjs';
import calendarSystems from '@calidy/dayjs-calendarsystems';
import HijriCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/HijriCalendarSystem';

dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem('hijri', new HijriCalendarSystem());
const date = dayjs.fromCalendarSystem('hijri', 1446, 3, 15);
```

### Bundle Size Benefits
- **Moment.js**: ~300KB minified
- **Day.js + this plugin**: ~6-7KB minified (98% smaller!)

---

## 🧪 Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm test -- --watch

# Run tests with coverage
npm test -- --coverage

# Run linter
npm run lint
```

---

## 📦 Bundle Size

This plugin is designed to be lightweight and tree-shakeable:

- **Core plugin**: ~2.5KB minified + gzipped
- **Each calendar system**: ~0.5-1.5KB minified + gzipped
- **Total (with all calendars)**: ~8-10KB minified + gzipped

Import only what you need to keep your bundle small!

---

## 🤝 Contributing

We welcome contributions! Whether it's:

- 🐛 Bug reports and fixes
- ✨ New calendar systems
- 📖 Documentation improvements
- 🧪 Test coverage
- 💡 Feature requests

**Please read our [Contributing Guide](CONTRIBUTING.md) and [Code of Conduct](CODE_OF_CONDUCT.md) before contributing.**

### Quick Contribution Steps

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-calendar`
3. Make your changes and add tests
4. Run tests: `npm test`
5. Commit: `git commit -m "feat: add MyCalendar system"`
6. Push: `git push origin feature/my-calendar`
7. Open a Pull Request

### Adding a New Calendar System

See our guide on [Creating Custom Calendar Systems](#-creating-custom-calendar-systems) and look at existing implementations in `src/calendarSystems/` for examples.

---

## 🌟 Stargazers

Thank you to everyone who has starred this project! Your support means a lot.

[![Stargazers repo roster for @calidy-com/dayjs-calendarsystems](https://reporoster.com/stars/calidy-com/dayjs-calendarsystems)](https://github.com/calidy-com/dayjs-calendarsystems/stargazers)

---

## 🙏 Acknowledgements

This project wouldn't be possible without:

- **[Day.js](https://day.js.org)** - The amazing 2KB immutable date library
- **[Dayjs-Jalali-Plugin](https://github.com/zoomit-org/Dayjs-Jalali-Plugin)** - Inspiration for Persian calendar integration
- **[Jalaliday Plugin](https://github.com/alibaba-aero/jalaliday)** - Additional Persian calendar insights
- **All contributors** who have helped improve this project

Special thanks to the calendar system experts and communities who provided accurate conversion algorithms and cultural context.

---

## 📄 License

This project is **DUAL LICENSED**:

### For Non-Commercial Use
- **License**: Creative Commons Attribution-NonCommercial 4.0 International (CC BY-NC 4.0)
- **Free to use** for personal projects, education, and non-profit organizations

### For Commercial Use
- A valid commercial license is required when you or your company earns revenue directly or indirectly using this project
- **[Contact us for commercial licensing](https://calidy.com/engineering)**

**See [LICENSE.md](LICENSE.md) for complete details.**

---

## 📞 Support & Community

- 📖 **Documentation**: [GitHub Repo](https://github.com/calidy-com/dayjs-calendarsystems)
- 🐛 **Bug Reports**: [GitHub Issues](https://github.com/calidy-com/dayjs-calendarsystems/issues)
- 💬 **Discussions**: [GitHub Discussions](https://github.com/calidy-com/dayjs-calendarsystems/discussions)
- 🌐 **Website**: [calidy.com/engineering](https://calidy.com/engineering)
- 📧 **Email**: Check our GitHub profile

---

## 🗺️ Roadmap

### Planned Features
- [ ] Vikram Samvat (India)
- [ ] Date string parsing for non-Gregorian calendars
- [ ] Advanced locale support with RTL
- [ ] Calendar-specific formatting tokens
- [ ] Time zone support across calendars
- [ ] More comprehensive test coverage

**Want to contribute to any of these? [Open an issue](https://github.com/calidy-com/dayjs-calendarsystems/issues) to discuss!**

---

## 📊 Statistics

- **16 calendar systems**, and Gregorian
- **3.5+ billion** potential users worldwide
- **200+ tests** ensuring accuracy
- **99%+ accuracy** in date conversions
- **2KB - 10KB** total bundle size (depending on calendars used)
- **MIT-style** license for non-commercial use

---

## ⭐ Show Your Support

If you find this project useful, please consider:

- ⭐ **Starring** the repository
- 🐦 **Tweeting** about it
- 📝 **Mentioning** it in your project's README
- 🤝 **Contributing** code, calendars, or documentation
- 💬 **Sharing** your use case in Discussions

Every star and contribution helps this project reach more developers and users worldwide!

---

<p align="center">
  <strong>Made with ❤️ by <a href="https://calidy.com">Calidy</a></strong>
</p>

<p align="center">
  <a href="#-quick-start">Back to Top ⬆️</a>
</p>
