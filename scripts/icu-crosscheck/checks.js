/**
 * Cross-check of the library against ICU.
 *
 * Shared by the Jest suite (`test/icuCrosscheck.test.js`, runs on `src/`) and by
 * the command line (`npm run crosscheck`, runs on the built package).
 */
const {
  MS_PER_DAY, civil, icuMonths, instantsOf,
} = require('./oracle');

/**
 * ICU calendar id -> class in this library, Gregorian years to check, and the
 * number of days from which a year counts as a leap year.
 */
const CALENDARS = [
  // AH 1300–1600 (1882-11-12 … 2174-11-25) is the whole of ICU's Umm al-Qura
  // table. The extra years cover the documented behaviour outside the table.
  { id: 'islamic-umalqura', name: 'islamic', className: 'HijriCalendarSystem', from: 1850, to: 2200, leap: 355 },
  { id: 'persian', name: 'persian', className: 'PersianCalendarSystem', from: 1899, to: 2101, leap: 366 },
  { id: 'hebrew', name: 'hebrew', className: 'HebrewCalendarSystem', from: 1899, to: 2101, leap: 383 },
  { id: 'ethiopic', name: 'ethiopic', className: 'EthiopianCalendarSystem', from: 1899, to: 2101, leap: 366 },
  { id: 'chinese', name: 'chinese', className: 'ChineseCalendarSystem', from: 1899, to: 2101, leap: 383 },
  { id: 'dangi', name: 'dangi', className: 'DangiCalendarSystem', from: 1899, to: 2101, leap: 383 },
];

const TIME_ZONES = ['UTC', 'Asia/Tehran', 'Asia/Riyadh', 'Pacific/Auckland', 'Europe/Paris', 'Europe/London'];

const pad = (n) => String(n).padStart(2, '0');
const iso = (c) => `${c.year}-${c.month + 1}-${c.day}`;
const isoOf = (n) => iso(civil(n));

class Tally {
  constructor() {
    this.rows = {};
  }

  /** `actual` is a function so that a throwing conversion counts as a mismatch. */
  check(name, expected, actual, label) {
    if (!this.rows[name]) this.rows[name] = { checked: 0, mismatches: 0, examples: [] };
    const row = this.rows[name];
    row.checked += 1;
    let value;
    try {
      value = actual();
    } catch (e) {
      value = `threw "${e.message}"`;
    }
    if (value !== expected) {
      row.mismatches += 1;
      if (row.examples.length < 3) row.examples.push(`${label}: ICU ${expected}, library ${value}`);
    }
  }
}

/** Conversions, month lengths and leap years of one calendar-system class. */
function checkSystem(system, calendar, months = icuMonths(calendar.id, calendar.from, calendar.to)) {
  const tally = new Tally();
  months.forEach((m) => {
    const month = `${m.year}-${m.month + 1}`;
    tally.check('daysInMonth', m.length, () => system.daysInMonth(m.year, m.month), month);
    tally.check('month start: native -> Gregorian', isoOf(m.start),
      () => iso(system.convertToGregorian(m.year, m.month, 1)), `${month}-1`);
    if (m.start === m.yearStart) {
      tally.check('isLeapYear', m.yearLength >= calendar.leap, () => system.isLeapYear(m.year), m.year);
    }
    for (let day = 1; day <= m.length; day += 1) {
      const g = civil(m.start + day - 1);
      [0, 23].forEach((hour) => {
        const date = new Date(g.year, g.month, g.day, hour, hour ? 59 : 0);
        if (date.getDate() !== g.day) return; // an hour removed by a DST change
        tally.check(`every day: Gregorian -> native, ${pad(hour)}h`, `${month}-${day}`,
          () => iso(system.convertFromGregorian(date)), iso(g));
      });
      tally.check('every day: native -> Gregorian', iso(g),
        () => iso(system.convertToGregorian(m.year, m.month, day)), `${month}-${day}`);
    }
  });
  return tally.rows;
}

/** Wall clock of a Day.js object, read from its `Date` and not from its calendar fields. */
const wall = (d) => {
  const t = d.$d;
  return d.$u
    ? `${t.getUTCFullYear()}-${t.getUTCMonth() + 1}-${t.getUTCDate()} ${pad(t.getUTCHours())}:${pad(t.getUTCMinutes())}`
    : `${t.getFullYear()}-${t.getMonth() + 1}-${t.getDate()} ${pad(t.getHours())}:${pad(t.getMinutes())}`;
};

const localDate = (n, hour = 0) => {
  const g = civil(n);
  return new Date(g.year, g.month, g.day, hour);
};

/** `dayjs.fromCalendarSystem()` takes a 1-based month, as documented. */
function checkFactory(dayjs, calendar, months = icuMonths(calendar.id, calendar.from, calendar.to)) {
  const tally = new Tally();
  months.forEach((m) => {
    tally.check('fromCalendarSystem(), 1st of month', isoOf(m.start),
      () => wall(dayjs.fromCalendarSystem(calendar.name, m.year, m.month + 1, 1)).split(' ')[0],
      `${m.year}-${m.month + 1}-1`);
  });
  return tally.rows;
}

/** Fields, boundaries and arithmetic through the Day.js API, in the local zone of the process. */
function checkInstances(dayjs, calendar, months = icuMonths(calendar.id, calendar.from, calendar.to)) {
  const tally = new Tally();
  const native = (n, hour) => dayjs(localDate(n, hour)).toCalendarSystem(calendar.name);
  // Goes through `Date`, so a midnight removed by a DST change is expected
  // wherever `Date` puts it.
  const expected = (n, hour) => wall({ $d: localDate(n, hour) });
  const endOfDay = (n) => {
    const { year, month, day } = civil(n);
    const end = new Date(year, month, day, 23, 59, 59, 999);
    // If the clock skips 23:59, `Date` takes the next day. The day ends before that.
    if (end.getDate() !== day) end.setTime(new Date(year, month, day + 1) - 1);
    return wall({ $d: end });
  };
  const byMonth = new Map(months.map((m) => [`${m.year}/${m.month}`, m]));

  const bySerial = new Map(months.map((m) => [m.serial, m]));

  months.forEach((m) => {
    const month = `${m.year}-${m.month + 1}`;
    const last = m.start + m.length - 1;
    const middle = m.start + Math.min(14, m.length - 1);
    const date = native(middle, 15);

    tally.check("format('YYYY-MM-DD HH')", `${m.year}-${pad(m.month + 1)}-${pad(middle - m.start + 1)} 15`,
      () => date.format('YYYY-MM-DD HH'), month);
    tally.check('daysInMonth()', m.length, () => date.daysInMonth(), month);
    tally.check("startOf('month')", expected(m.start), () => wall(date.startOf('month')), month);
    tally.check("endOf('month')", endOfDay(last), () => wall(date.endOf('month')), month);
    tally.check("startOf('year')", expected(m.yearStart), () => wall(date.startOf('year')), month);
    tally.check("endOf('year')", endOfDay(m.yearStart + m.yearLength - 1), () => wall(date.endOf('year')), month);

    // Month arithmetic keeps the day and clamps it to the target month.
    [1, 7, -1, -14].forEach((step) => {
      const target = bySerial.get(m.serial + step);
      if (!target) return;
      const op = step > 0 ? 'add' : 'subtract';
      [0, m.length - 1].forEach((offset) => {
        tally.check(`${op}(n, 'month')`, expected(target.start + Math.min(offset, target.length - 1), 15),
          () => wall(native(m.start + offset, 15)[op](Math.abs(step), 'month')),
          `${month}-${offset + 1} ${op} ${Math.abs(step)}`);
      });
    });
    // Year arithmetic keeps the month. Lunisolar months that the target year
    // does not have, or that change name, have no ICU answer and are left out.
    [1, 5, -1].forEach((step) => {
      const target = byMonth.get(`${m.year + step}/${m.month}`);
      if (!target || target.monthsInYear !== m.monthsInYear) return;
      const op = step > 0 ? 'add' : 'subtract';
      tally.check(`${op}(n, 'year')`, expected(target.start + Math.min(m.length, target.length) - 1, 15),
        () => wall(native(last, 15)[op](Math.abs(step), 'year')), `${month}-${m.length} ${op} ${Math.abs(step)}`);
    });
    [1, 45, -1].forEach((step) => {
      tally.check("add(n, 'day') keeps the time", expected(last + step, 15),
        () => wall(native(last, 15).add(step, 'day')), `${month}-${m.length} add ${step}`);
    });
  });
  return tally.rows;
}

/** The same through `dayjs.tz()`, for zones other than the zone of the process (2008–2035). */
function checkZones(dayjs, calendar, months = icuMonths(calendar.id, 2006, 2037)) {
  const tally = new Tally();
  const inRange = months.filter((m) => m.start >= 13880 && m.start < 24000);
  TIME_ZONES.forEach((zone) => {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: zone, year: 'numeric', month: 'numeric', day: 'numeric',
    });
    // The Gregorian day of the real instant, in the zone, according to ICU.
    const dayInZone = (d) => {
      const part = (type) => Number(formatter.formatToParts(d.toDate()).find((p) => p.type === type).value);
      return `${part('year')}-${part('month')}-${part('day')}`;
    };
    inRange.forEach((m) => {
      const g = civil(m.start);
      ['00:30', '12:00', '23:30'].forEach((time) => {
        const text = `${g.year}-${pad(g.month + 1)}-${pad(g.day)} ${time}`;
        const date = () => dayjs.tz(text, zone).toCalendarSystem(calendar.name);
        const label = `${text} ${zone}`;
        tally.check('tz: format()', `${m.year}-${pad(m.month + 1)}-01`, () => date().format('YYYY-MM-DD'), label);
        tally.check("tz: startOf('month')", isoOf(m.start), () => dayInZone(date().startOf('month')), label);
        tally.check("tz: endOf('month')", isoOf(m.start + m.length - 1), () => dayInZone(date().endOf('month')), label);
        tally.check("tz: add(1, 'month')", isoOf(m.start + m.length), () => dayInZone(date().add(1, 'month')), label);
      });
    });
  });
  return tally.rows;
}

const ZONES_WITH_HISTORY = [
  'Asia/Tehran', 'Asia/Riyadh', 'America/Sao_Paulo', 'America/New_York', 'Pacific/Auckland', 'Europe/Paris', 'UTC',
];
const MILLISECONDS = [0, 1, 500, 999];
const TIMES = [[0, 0, 0], [10, 20, 30], [23, 59, 59], [0, 30, 1], [23, 30, 0]];

/**
 * Objects of `dayjs.tz()` to the millisecond, before and after 1970. The instant
 * of every result must be the one at which a clock in the zone shows the
 * expected native date and time.
 *
 * It checks one of `every` combinations of month, zone, time and millisecond: a
 * prime number, so that all of them take turns.
 */
function checkZonedArithmetic(dayjs, calendar, { from = 1948, to = 2036, every = 43 } = {}) {
  const tally = new Tally();
  const months = icuMonths(calendar.id, from - 2, to + 2);
  const byMonth = new Map(months.map((m) => [`${m.year}/${m.month}`, m]));
  const bySerial = new Map(months.map((m) => [m.serial, m]));
  let combination = 0;

  months.forEach((m) => {
    const { year } = civil(m.start);
    if (year < from || year > to) return;
    ZONES_WITH_HISTORY.forEach((zone) => TIMES.forEach((time) => MILLISECONDS.forEach((ms) => {
      combination += 1;
      if (combination % every) return;
      const dayOfMonth = [1, Math.min(11, m.length), m.length][combination % 3]; // Pagumen has 5 or 6
      const n = m.start + dayOfMonth - 1;
      const wallOf = (day, [h, min, s] = time, milli = ms) =>
        day * MS_PER_DAY + ((h * 60 + min) * 60 + s) * 1000 + milli;
      const [instant, second] = instantsOf(zone, wallOf(n));
      if (instant === undefined || second !== undefined) return;
      // From whole seconds, because dayjs.tz() misreads milliseconds before 1970. Near a
      // clock change of the process, Day.js can already start from another instant.
      const text = new Date(wallOf(n)).toISOString();
      const source = dayjs.tz(text.slice(0, 19), zone).add(ms, 'millisecond');
      if (source.valueOf() !== instant) return;
      const date = source.toCalendarSystem(calendar.name);
      const era = instant < 0 ? 'before 1970' : 'since 1970';
      const label = `${text.slice(0, -1)} ${zone}`;
      const expectInstant = (op, expected, actual) =>
        tally.check(`tz ${era}: ${op}`, new Date(expected).toISOString(), () => actual().toDate().toISOString(), `${label} ${op}`);
      const nativeDate = (month, day) => `${String(month.year).padStart(4, '0')}-${pad(month.month + 1)}-${pad(day)}`;
      const clock = text.slice(11, -1);
      tally.check(`tz ${era}: format()`, `${nativeDate(m, dayOfMonth)} ${clock}`,
        () => `${date.format('YYYY-MM-DD HH:mm:ss.SSS')}`, label);
      expectInstant('utc()', instant, () => date.utc());
      expectInstant('clone()', instant, () => date.clone());
      expectInstant('locale()', instant, () => date.locale('en'));
      tally.check(`tz ${era}: diff(…, 'hour')`, 0, () => date.diff(dayjs.utc(instant), 'hour', true), label);
      // Times that the clock skips or shows twice have no single right answer.
      const expectWall = (op, day, actual, hms = time, milli = ms) => {
        const found = instantsOf(zone, wallOf(day, hms, milli));
        if (found.length === 1) expectInstant(op, found[0], actual);
      };
      const last = m.start + m.length - 1;
      const units = {
        day: [n, n], month: [m.start, last], year: [m.yearStart, m.yearStart + m.yearLength - 1],
      };
      Object.entries(units).forEach(([unit, [first, end]]) => {
        expectWall(`startOf('${unit}')`, first, () => date.startOf(unit), [0, 0, 0], 0);
        expectWall(`endOf('${unit}')`, end, () => date.endOf(unit), [23, 59, 59], 999);
      });
      [1, 14, -1, -25].forEach((step) => {
        const target = bySerial.get(m.serial + step);
        if (!target) return;
        const op = step > 0 ? 'add' : 'subtract';
        expectWall(`${op}(n, 'month')`, target.start + Math.min(dayOfMonth, target.length) - 1,
          () => date[op](Math.abs(step), 'month'));
      });
      [1, -1].forEach((step) => {
        const target = byMonth.get(`${m.year + step}/${m.month}`);
        if (!target || target.monthsInYear !== m.monthsInYear) return;
        const day = target.start + Math.min(dayOfMonth, target.length) - 1;
        const op = step > 0 ? 'add' : 'subtract';
        expectWall(`${op}(n, 'year')`, day, () => date[op](1, 'year'));
        expectWall("set('year')", day, () => date.set('year', m.year + step));
      });
      [1, 45].forEach((days) => {
        expectWall("add(n, 'day')", n + days, () => date.add(days, 'day'));
        expectWall("subtract(n, 'day')", n - days, () => date.subtract(days, 'day'));
      });
      const other = byMonth.get(`${m.year}/${(m.month + 5) % m.monthsInYear}`);
      if (other) {
        expectWall("set('month')", other.start + Math.min(dayOfMonth, other.length) - 1,
          () => date.set('month', other.month));
      }
      expectWall("set('date')", m.start + 8, () => date.set('date', 9));
      const [h, min, s] = time;
      expectWall("set('hour')", n, () => date.set('hour', 13), [13, min, s]);
      expectWall("set('minute')", n, () => date.set('minute', 7), [h, 7, s]);
      expectWall("set('second')", n, () => date.set('second', 8), [h, min, 8]);
      expectWall("set('millisecond')", n, () => date.set('millisecond', 9), time, 9);
      // Shorter units count real time.
      Object.entries({ hour: 3600000, minute: 60000, second: 1000, millisecond: 1 }).forEach(([unit, length]) => {
        expectInstant(`add(n, '${unit}')`, instant + 37 * length, () => date.add(37, unit));
        expectInstant(`subtract(n, '${unit}')`, instant - 1501 * length, () => date.subtract(1501, unit));
        if (unit === 'millisecond') return;
        const start = Math.floor(wallOf(n) / length) * length;
        const inZone = (wall) => instantsOf(zone, wall);
        [['startOf', start], ['endOf', start + length - 1]].forEach(([op, wall]) => {
          if (inZone(wall).length === 1) {
            expectInstant(`${op}('${unit}')`, inZone(wall)[0], () => date[op](unit));
          }
        });
      });
    })));
  });
  return tally.rows;
}

module.exports = {
  CALENDARS, TIME_ZONES, checkSystem, checkFactory, checkInstances, checkZones, checkZonedArithmetic,
};
