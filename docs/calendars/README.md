# Calendars

Every calendar is an import of its own. Register it once, under a name that you choose. These are the names that
the types know and that [`supportedCalendars()`](../helpers.md#a-list-of-all-calendars) returns.

| Calendar | Name | 1 January 2027 | Accuracy |
|---|---|---|---|
| [Amazigh](amazigh.md) | `amazigh` | 19 Dujember 2976 | Own rules |
| [Buddhist](buddhist.md) | `buddhist` | 1 January 2570 | Equals ICU |
| [Chinese](chinese.md) | `chinese` | 24 Eleventh Month 2026 | Reads ICU, [corrected in some months](chinese.md#corrected-months) |
| [Coptic](coptic.md) | `coptic` | 23 Kiahk 1743 | Equals ICU |
| [Ethiopian](ethiopian.md) | `ethiopian` | 23 Tahsas 2019 | Equals ICU |
| [Ethiopian, Amete Alem](ethiopian-amete-alem.md) | `ethiopian-amete-alem` | 23 Tahsas 7519 | Equals ICU |
| [Hebrew](hebrew.md) | `hebrew` | 22 Tevet 5787 | Equals ICU |
| [Hijri](hijri.md) | `hijri` | 23 Rajab 1448 | Equals ICU |
| [Indian](indian.md) | `indian` | 11 Pausa 1948 | Equals ICU |
| [Islamic, civil](islamic-civil.md) | `islamic-civil` | 22 Rajab 1448 | Equals ICU |
| [Islamic, tabular](islamic-tabular.md) | `islamic-tabular` | 23 Rajab 1448 | Equals ICU |
| [Japanese](japanese.md) | `japanese` | 1 January 2027 | Equals ICU |
| [Korean](dangi.md) | `dangi` | 24 Eleventh Month 2026 | Reads ICU, not verified against an official table |
| [Mars](mars.md) | `mars` | 7 Makara 0222 | Checked against published dates |
| [Minguo](roc.md) | `roc` | 1 January 0116 | Equals ICU |
| [Persian](persian.md) | `persian` | 11 Dey 1405 | Equals ICU |

The Gregorian calendar is always there, as `gregory`.

## Accuracy

[ICU](https://icu.unicode.org/) is the library behind `Intl` in browsers and Node.js. CI compares the calendars with it in
eight time zones and three versions of Node.js, for every pull request:

- every day, from Gregorian and back, and every month length and leap year
- `fromCalendarSystem()`, `startOf()`, `endOf()`, `add()`, `subtract()`, `daysInMonth()` and `format()` for every month

Each page says how many days that is. One difference fails the build. Except for the Chinese and Korean
calendars, conversions do not need `Intl`, so they are also right where it has no data for a calendar.

You can run it yourself:

```bash
npm run test:icu                      # the source, in your time zone
npm run build && npm run crosscheck   # the built package, in eight time zones, with all counts
```

An official calendar can still differ from ICU. For the Chinese calendar we compared 200 years and
[corrected the months that differ](chinese.md#corrected-months). One of them is the first month of 2027. If you find such a date,
please [open an issue](https://github.com/calidy-com/dayjs-calendarsystems/issues) with the source.
