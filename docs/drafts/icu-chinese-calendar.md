# Draft: bug report for ICU

This is a draft and was not sent. It is for [ICU's issue tracker](https://unicode-org.atlassian.net/browse/ICU).

---

**Title:** Chinese calendar: 11 months between 1901 and 2100 differ from the official calendar, including New Year 2027

**Version:** ICU 78.2 and 78.3, in Node.js 20, 22 and 24

`ChineseCalendar` starts some months a day early or late, and has the wrong leap month in three years. The next case is Chinese
New Year 2027, which ICU shows on 7 February. The official date is 6 February: the new moon is at 15:57 UTC on that day,
which is 23:57 in China.

**To reproduce:**

```javascript
const chinese = new Intl.DateTimeFormat('en-u-ca-chinese', { dateStyle: 'medium', timeZone: 'UTC' });
chinese.format(new Date('2027-02-06'));   // 'Mo12 30, 2026', expected: month 1, day 1
```

**Months that start on the wrong day:**

| Official start | ICU | New moon, UTC+8 |
|---|---|---|
| 3 February 1954 | 4 February 1954 | 3 February 1954, 23:55:58 |
| 22 February 1955 | 23 February 1955 | 22 February 1955, 23:54:54 |
| 17 January 1999 | 18 January 1999 | 17 January 1999, 23:46:47 |
| 17 August 2012 | 18 August 2012 | 17 August 2012, 23:55:05 |
| 8 November 2018 | 7 November 2018 | 8 November 2018, 00:02:42 |
| 6 February 2027 | 7 February 2027 | 6 February 2027, 23:56:47 |
| 3 February 2030 | 2 February 2030 | 3 February 2030, 00:08:04 |
| 12 March 2070 | 13 March 2070 | 12 March 2070, 23:52:36 |

**Wrong leap month:**

| Year | Official | ICU |
|---|---|---|
| 1917 | After month 2, from 23 March | After month 3, from 21 April |
| 1922 | After month 5, from 25 June | After month 6, from 24 July |
| 1987 | After month 6, from 26 July | After month 7, from 24 August |

**Source:** a calculation for all months from 1901 to 2100, with the rules of GB/T 33661-2017 and the positions of the sun and the moon
from [Astronomy Engine](https://github.com/cosinekitty/astronomy). The new moons above are from it, and each is more than
two minutes from midnight. On 1 January 2027 all months above were compared with the published tables of the
[Hong Kong Observatory](https://www.hko.gov.hk/en/gts/time/conversion.htm) and those of
[ytliu0](https://ytliu0.github.io/ChineseCalendar/) (ephemeris DE441). Both agree with them.

**Likely cause:** in the first table, all new moons are within 14 minutes of midnight, so the error of
`CalendarAstronomer` is probably some minutes. A table of precomputed years would avoid it.

Not in the list: the month that starts on 28 or 29 September 2057. The new moon is less than a minute from midnight. ICU and
the calculation have the 29th, and the Observatory has the 28th.
