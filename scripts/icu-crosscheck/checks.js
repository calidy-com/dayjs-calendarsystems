/**
 * Cross-check of the library against ICU.
 *
 * Shared by the Jest suite (`test/icuCrosscheck.test.js`, runs on `src/`) and by
 * the command line (`npm run crosscheck`, runs on the built package).
 */
const { civil, icuMonths } = require('./oracle');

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

const TIME_ZONES = ['UTC', 'Asia/Tehran', 'Asia/Riyadh', 'Pacific/Auckland', 'Europe/Paris'];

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
        // Near a DST change of the process, dayjs.tz() itself shows a wall clock that
        // is an hour off. Nothing to compare then: the Gregorian day is wrong too.
        if (dayjs.tz(text, zone).format('YYYY-MM-DD HH:mm') !== text) return;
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

module.exports = { CALENDARS, TIME_ZONES, checkSystem, checkFactory, checkInstances, checkZones };
