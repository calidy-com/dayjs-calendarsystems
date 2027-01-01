/**
 * Cross-check of the library against ICU.
 *
 * Shared by the Jest suite (`test/icuCrosscheck.test.js`, runs on `src/`) and by
 * the command line (`npm run crosscheck`, runs on the built package).
 */
const {
  MS_PER_DAY, civil, icuMonths, offsetAt, resolve,
} = require('./oracle');
const {
  PROCESS_ZONES, TARGET_ZONES, VIEW, Defects, inspect, instantsNearClockChanges,
} = require('./dayjsDefects');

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
  // Without the corrections of months in which ICU is wrong. test/chineseOfficial.test.js has those.
  {
    id: 'chinese', name: 'chinese', className: 'ChineseCalendarSystem', from: 1899, to: 2101, leap: 383, options: { useIcuMonths: true },
  },
  // The calendar dates from 1957. The rules are the same before.
  { id: 'indian', name: 'indian', className: 'IndianCalendarSystem', from: 1700, to: 2400, leap: 366 },
  // Their rules are short and they share the code of the Indian calendar, so they skip
  // the checks of time zones, which are about the plugin.
  { id: 'buddhist', name: 'buddhist', className: 'BuddhistCalendarSystem', from: 1700, to: 2400, leap: 366, onlyLocal: true },
  // `Intl` counts the years before 1912 from 1 in another era.
  { id: 'roc', name: 'roc', className: 'RocCalendarSystem', from: 1912, to: 2400, leap: 366, onlyLocal: true },
  { id: 'japanese', name: 'japanese', className: 'JapaneseCalendarSystem', from: 1873, to: 2400, leap: 366, onlyLocal: true },
  { id: 'coptic', name: 'coptic', className: 'CopticCalendarSystem', from: 1700, to: 2400, leap: 366, onlyLocal: true },
  { id: 'ethioaa', name: 'ethioaa', className: 'EthiopianAmeteAlemCalendarSystem', from: 1700, to: 2400, leap: 366, onlyLocal: true },
  { id: 'islamic-civil', name: 'islamic-civil', className: 'IslamicCivilCalendarSystem', from: 1700, to: 2400, leap: 355, onlyLocal: true },
  { id: 'islamic-tbla', name: 'islamic-tbla', className: 'IslamicTabularCalendarSystem', from: 1700, to: 2400, leap: 355, onlyLocal: true },
  { id: 'dangi', name: 'dangi', className: 'DangiCalendarSystem', from: 1899, to: 2101, leap: 383 },
];

const TIME_ZONES = [
  'UTC', 'Asia/Tehran', 'Asia/Riyadh', 'Pacific/Auckland', 'Europe/Paris', 'Europe/London',
  'America/Sao_Paulo', 'Australia/Lord_Howe',
];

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

    tally.check("format('YYYY-MM-DD HH')", `${String(m.year).padStart(4, '0')}-${pad(m.month + 1)}-${pad(middle - m.start + 1)} 15`,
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
        // Without arithmetic, the calendar shows the time that Day.js shows, even a wrong one.
        tally.check("tz: add(0, 'hour')", `${m.year}-${pad(m.month + 1)}-01`,
          () => date().add(0, 'hour').format('YYYY-MM-DD'), label);
        tally.check("tz: startOf('month')", isoOf(m.start), () => dayInZone(date().startOf('month')), label);
        tally.check("tz: endOf('month')", isoOf(m.start + m.length - 1), () => dayInZone(date().endOf('month')), label);
        tally.check("tz: add(1, 'month')", isoOf(m.start + m.length), () => dayInZone(date().add(1, 'month')), label);
      });
    });
  });
  return tally.rows;
}

const calendars = {};

/** The months of a calendar by day, by name and by position, as ICU sees them. */
const calendarOf = (calendar, from, to) => {
  const key = [calendar.id, from, to].join();
  calendars[key] = calendars[key] || readCalendar(calendar, from, to);
  return calendars[key];
};

const readCalendar = (calendar, from, to) => {
  const months = icuMonths(calendar.id, from, to);
  const byDay = new Map();
  months.forEach((m) => {
    for (let day = 0; day < m.length; day += 1) byDay.set(m.start + day, m);
  });
  const byMonth = new Map(months.map((m) => [`${m.year}/${m.month}`, m]));
  const bySerial = new Map(months.map((m) => [m.serial, m]));
  // Never gives nothing: a case without an expected value is an error, not a skip.
  const find = (map, key) => {
    const found = map.get(key);
    if (!found) throw new Error(`ICU ${calendar.id}: nothing known about ${key}`);
    return found;
  };
  return {
    months,
    byMonth,
    monthOfDay: (n) => find(byDay, n),
    monthAfter: (m, step) => find(bySerial, m.serial + step),
  };
};

const TIME_UNITS = { hour: 3600000, minute: 60000, second: 1000, millisecond: 1 };

/** What a clock and a calendar in the zone show at an instant, according to ICU. */
const shownAt = (known, zone, instant) => {
  const offset = offsetAt(zone, instant);
  const wall = instant + offset;
  const n = Math.floor(wall / MS_PER_DAY);
  const m = known.monthOfDay(n);
  const minutes = Math.abs(Math.round(offset / 60000));
  const sign = Math.round(offset / 60000) < 0 ? '-' : '+';
  return `${String(m.year).padStart(4, '0')}-${pad(m.month + 1)}-${pad(n - m.start + 1)} `
    + `${new Date(wall).toISOString().slice(11, -1)} ${sign}${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
};

/**
 * Operations on a date in a named zone, as `[name, expected instant, actual]`. The
 * expected instants come from ICU alone. Every operation has one: nothing is left
 * out because a clock skips a time or shows it twice.
 */
function zonedOperations(known, zone, instant, { brief = false } = {}) {
  const offset = offsetAt(zone, instant);
  const wall = instant + offset;
  const n = Math.floor(wall / MS_PER_DAY);
  const time = wall - n * MS_PER_DAY;
  const m = known.monthOfDay(n);
  const dayOfMonth = n - m.start + 1;
  const dayOfWeek = (((n + 4) % 7) + 7) % 7; // 1970-01-01 was a Thursday
  const at = (day, timeOfDay = time, options = undefined) =>
    resolve(zone, day * MS_PER_DAY + timeOfDay, options);
  const inMonth = (target) => at(target.start + Math.min(dayOfMonth, target.length) - 1);
  const operations = [];
  const expect = (name, expected, actual) => operations.push([name, expected, actual]);

  Object.entries({
    day: [n, n],
    week: [n - dayOfWeek, n - dayOfWeek + 6],
    month: [m.start, m.start + m.length - 1],
    year: [m.yearStart, m.yearStart + m.yearLength - 1],
  }).forEach(([unit, [first, last]]) => {
    expect(`startOf('${unit}')`, at(first, 0), (d) => d.startOf(unit));
    expect(`endOf('${unit}')`, at(last, MS_PER_DAY - 1, { isEnd: true }), (d) => d.endOf(unit));
  });
  Object.entries(TIME_UNITS).forEach(([unit, length]) => {
    if (brief && unit !== 'hour') return;
    (brief ? [1] : [37, 1501]).forEach((number) => {
      expect(`add(${number}, '${unit}')`, instant + number * length, (d) => d.add(number, unit));
      expect(`subtract(${number}, '${unit}')`, instant - number * length, (d) => d.subtract(number, unit));
    });
    if (unit === 'millisecond') return;
    const start = Math.floor(wall / length) * length;
    expect(`startOf('${unit}')`, resolve(zone, start, { preferred: offset }), (d) => d.startOf(unit));
    expect(`endOf('${unit}')`, resolve(zone, start + length - 1, { preferred: offset, isEnd: true }), (d) => d.endOf(unit));
  });
  (brief ? [1] : [1, 45]).forEach((days) => {
    expect(`add(${days}, 'day')`, at(n + days), (d) => d.add(days, 'day'));
    expect(`subtract(${days}, 'day')`, at(n - days), (d) => d.subtract(days, 'day'));
  });
  (brief ? [1, -1] : [1, 14, -1, -25]).forEach((step) => {
    const op = step > 0 ? 'add' : 'subtract';
    expect(`${op}(${Math.abs(step)}, 'month')`, inMonth(known.monthAfter(m, step)),
      (d) => d[op](Math.abs(step), 'month'));
  });
  const hour = Math.floor(time / 3600000);
  const minute = Math.floor(time / 60000) % 60;
  [0, 1, 2, 13, 23].forEach((number) => {
    expect(`set('hour', ${number})`, at(n, time + (number - hour) * 3600000), (d) => d.set('hour', number));
  });
  [0, 7, 45].forEach((number) => {
    expect(`set('minute', ${number})`, resolve(zone, wall + (number - minute) * 60000, { preferred: offset }),
      (d) => d.set('minute', number));
  });
  [1, 9, m.length].forEach((number) => {
    if (number > m.length) return; // the 9th of Pagumen, which has 5 or 6 days
    expect(`set('date', ${number})`, at(m.start + number - 1), (d) => d.set('date', number));
  });
  if (brief) return operations;

  const second = Math.floor(time / 1000) % 60;
  expect("set('second', 8)", resolve(zone, wall + (8 - second) * 1000, { preferred: offset }), (d) => d.set('second', 8));
  expect("set('millisecond', 9)", resolve(zone, wall + 9 - (((time % 1000) + 1000) % 1000), { preferred: offset }),
    (d) => d.set('millisecond', 9));
  [1, -1].forEach((step) => {
    // ICU has no answer for a leap month that the other year does not have.
    const target = known.byMonth.get(`${m.year + step}/${m.month}`);
    if (!target || target.monthsInYear !== m.monthsInYear) return;
    const op = step > 0 ? 'add' : 'subtract';
    expect(`${op}(1, 'year')`, inMonth(target), (d) => d[op](1, 'year'));
    expect("set('year')", inMonth(target), (d) => d.set('year', target.year));
  });
  const other = known.byMonth.get(`${m.year}/${(m.month + 5) % m.monthsInYear}`);
  expect("set('month')", inMonth(other), (d) => d.set('month', other.month));
  return operations;
}

/** Counts the operations whose result is another instant, or is shown differently. */
function checkOperations(tally, known, zone, instant, date, label, options) {
  const expectResult = (name, expected, actual) => {
    tally.check(name, `${new Date(expected).toISOString()} ${shownAt(known, zone, expected)}`, () => {
      const result = actual(date);
      return `${result.toISOString()} ${result.format('YYYY-MM-DD HH:mm:ss.SSS Z')}`;
    }, `${label} ${name}`);
  };
  expectResult('format()', instant, (d) => d);
  zonedOperations(known, zone, instant, options).forEach((operation) => expectResult(...operation));
}

const ZONES_WITH_HISTORY = [
  'Asia/Tehran', 'Asia/Riyadh', 'America/Sao_Paulo', 'America/New_York', 'Pacific/Auckland', 'Europe/Paris', 'UTC',
];
const MILLISECONDS = [0, 1, 500, 999];
const TIMES = [[0, 0, 0], [10, 20, 30], [23, 59, 59], [0, 30, 1], [23, 30, 0]];

/**
 * All operations on dates of every month, to the millisecond, before and after 1970.
 *
 * It checks one of `every` combinations of month, zone, time and millisecond: a
 * prime number, so that all of them take turns.
 */
function checkZonedArithmetic(dayjs, calendar, { from = 1948, to = 2036, every = 43 } = {}) {
  const tally = new Tally();
  const known = calendarOf(calendar, from - 5, to + 5);
  let combination = 0;
  known.months.forEach((m) => {
    const { year } = civil(m.start);
    if (year < from || year > to) return;
    ZONES_WITH_HISTORY.forEach((zone) => TIMES.forEach(([h, min, s]) => MILLISECONDS.forEach((ms) => {
      combination += 1;
      if (combination % every) return;
      const dayOfMonth = [1, Math.min(11, m.length), m.length][combination % 3]; // Pagumen has 5 or 6
      const wallClock = (m.start + dayOfMonth - 1) * MS_PER_DAY + ((h * 60 + min) * 60 + s) * 1000 + ms;
      const instant = resolve(zone, wallClock);
      const label = `${new Date(instant).toISOString()} ${zone}`;
      const date = dayjs(instant).toCalendarSystem(calendar.name).tz(zone);
      checkOperations(tally, known, zone, instant, date, label);
      const same = (name, expected, actual) => tally.check(name, expected, actual, label);
      const iso = new Date(instant).toISOString();
      same('utc()', iso, () => date.utc().toISOString());
      same('clone()', iso, () => date.clone().toISOString());
      same("locale('en')", iso, () => date.locale('en').toISOString());
      same("diff(…, 'hour')", 0, () => date.diff(dayjs.utc(instant), 'hour', true));
    })));
  });
  return tally.rows;
}

/** Arithmetic of Day.js, which keeps the offset of an object when clocks change. */
const DAYJS_ARITHMETIC = [
  ['as it is', (d) => d],
  ["add(5, 'month')", (d) => d.add(5, 'month')],
  ["add(1, 'day')", (d) => d.add(1, 'day')],
  ["set('hour', 2)", (d) => d.set('hour', 2)],
  ["startOf('month')", (d) => d.startOf('month')],
  ["endOf('day')", (d) => d.endOf('day')],
  ["add(1, 'hour')", (d) => d.add(1, 'hour')],
  ["subtract(5, 'month')", (d) => d.subtract(5, 'month')],
  ["subtract(1, 'day')", (d) => d.subtract(1, 'day')],
  ["subtract(1, 'hour')", (d) => d.subtract(1, 'hour')],
  ["set('minute', 45)", (d) => d.set('minute', 45)],
  ["set('date', 1)", (d) => d.set('date', 1)],
  ["startOf('hour')", (d) => d.startOf('hour')],
  ["startOf('day')", (d) => d.startOf('day')],
  ["startOf('year')", (d) => d.startOf('year')],
  ["endOf('hour')", (d) => d.endOf('hour')],
  ["endOf('month')", (d) => d.endOf('month')],
  ["endOf('year')", (d) => d.endOf('year')],
];
const SOME_ARITHMETIC = DAYJS_ARITHMETIC.slice(0, 6);

/** Arithmetic on the calendar object that is checked for every source of it. */
const AFTER_CONVERSION = [
  "add(1, 'hour')", "add(1, 'day')", "subtract(1, 'month')", "startOf('hour')", "endOf('day')", "set('minute', 7)",
];

/** First and last instant of the units around an instant in a zone, from ICU. */
const unitsAround = (known, zone, instant) => {
  const units = {};
  zonedOperations(known, zone, instant).forEach(([name, expected]) => {
    const [, edge, unit] = /^(start|end)Of\('(\w+)'\)$/.exec(name) || [];
    if (!unit) return;
    units[unit] = units[unit] || [];
    units[unit][edge === 'start' ? 0 : 1] = expected;
  });
  return units;
};

const DAY = 24 * 3600000;
const DISTANCES = [0, 1, -1, 1000, -60000, 3600000, -3600000, DAY, -DAY, 40 * DAY, -400 * DAY];

/**
 * Comparisons of calendar objects in a zone. Without a unit, they must equal those of
 * plain Day.js objects of the same instants. With a unit, the expected result follows
 * from the first and last instant of the unit according to ICU: Day.js itself can be
 * an hour off there, and its months are not those of the calendar.
 */
function checkComparisons(tally, dayjs, known, zone, { date, reported, instant, make, name, index, label }) {
  const check = (what, expected, actual) => tally.check(`${name}, ${what}`, expected, actual, `${label} ${what}`);
  const results = (other, unit) => [
    date.isSame(other, unit), date.isBefore(other, unit), date.isAfter(other, unit),
    date.isSameOrBefore(other, unit), date.isSameOrAfter(other, unit),
    date.isBetween(other, other, unit, '[]'), date.isBetween(other, other, unit, '()'),
  ].join();
  const expected = (start, end, other) => {
    const [same, before, after] = [start <= other && other <= end, end < other, other < start];
    return [same, before, after, same || before, same || after, same, false].join();
  };
  const reference = dayjs(reported);
  const far = reported + 90 * DAY;
  const ENDS = ['()', '[]', '[)', '(]'];
  const UNITS = [undefined, 'millisecond', 'second', 'minute', 'hour'];

  check('unix(), valueOf(), toDate()', [Math.floor(reported / 1000), reported, reported, true].join(),
    () => [date.unix(), date.valueOf(), +date.toDate(), date.isValid()].join());
  // All distances take turns. The instant itself is compared every time.
  const turn = DISTANCES[index % DISTANCES.length];
  new Set([0, turn]).forEach((distance) => {
    const other = reported + distance;
    const that = make(other);
    [undefined, 'millisecond'].forEach((unit) => [that, dayjs(other), new Date(other)].forEach((value) => {
      check(`comparisons by ${unit}`, expected(reported, reported, other), () => results(value, unit));
    }));
    check('isBetween()', ENDS.map((ends) => reference.isBetween(other, far, null, ends)).join(),
      () => ENDS.map((ends) => date.isBetween(that, make(far), undefined, ends)).join());
    check('min(), max()', [Math.min(reported, other), Math.max(reported, other)].join(),
      () => [dayjs.min(date, that), dayjs.max(date, that)].map(Number).join());
    check('diff()', UNITS.map((unit) => reference.diff(other, unit, true)).join(),
      () => UNITS.map((unit) => date.diff(that, unit, true)).join());
  });
  // These take most of the time of the matrix, so one of five instants has them.
  if (index % 5) return;
  Object.entries(unitsAround(known, zone, instant)).forEach(([unit, [start, end]]) => {
    new Set([0, turn]).forEach((distance) => {
      const other = instant + distance;
      check(`comparisons by ${unit}`, expected(start, end, other), () => results(make(other), unit));
    });
  });
}

/**
 * Objects of the timezone plugin, close to the clock changes of their zone and of
 * the zone of the process, where Day.js itself goes wrong. Nothing is skipped.
 *
 * 1. `.toCalendarSystem(name).tz(zone)` and all arithmetic after it equal ICU.
 * 2. However Day.js made an object, `.toCalendarSystem(name)` changes the calendar
 *    and never the time: same time of day, same civil day, same `valueOf()`.
 * 3. Arithmetic on that calendar object equals ICU again, even if Day.js showed or
 *    reported a wrong time, except for the `twins` in `dayjsDefects.js`.
 *
 * 4. Comparisons equal those of plain objects of the same instants.
 *
 * Returns the defects of Day.js too, which must be exactly the known ones.
 */
function checkClockChanges(dayjs, calendar, processZone, zone, { every = 1 } = {}) {
  const tally = new Tally();
  const defects = new Defects();
  const instants = instantsNearClockChanges([processZone, zone]).filter((_, index) => index % every === 0);
  const known = calendarOf(calendar, 1897, 2040);
  const native = (source) => source.toCalendarSystem(calendar.name);
  const see = (expected) => `${new Date(expected).toISOString()} ${shownAt(known, zone, expected)}`;
  const show = (d) => `${d.toISOString()} ${d.format(`${VIEW} Z`)}`;

  /** The same civil day as the Gregorian text, in the calendar. */
  const translate = (text) => {
    const n = Date.parse(`${text.slice(0, 10)}T00:00Z`) / MS_PER_DAY;
    const m = known.monthOfDay(n);
    return `${String(m.year).padStart(4, '0')}-${pad(m.month + 1)}-${pad(n - m.start + 1)}${text.slice(10)}`;
  };
  const checkContract = (name, d, label) => {
    tally.check(`${name}: same time`, `${translate(d.format(VIEW))} ${d.valueOf()} ${d.toISOString()}`, () => {
      const date = native(d);
      return `${date.format(VIEW)} ${date.valueOf()} ${date.toISOString()}`;
    }, `${label} ${name}`);
  };

  instants.forEach((instant, index) => {
    const label = `${new Date(instant).toISOString()} ${zone}, process in ${processZone}`;
    const { converted, parsed, defects: wrong } = inspect(dayjs, zone, instant);
    defects.add(instant, wrong);

    checkOperations(tally, known, zone, instant, native(dayjs(instant)).tz(zone), label, { brief: true });

    DAYJS_ARITHMETIC.forEach(([name, change]) => checkContract(`.tz(zone).${name}`, change(converted), label));
    SOME_ARITHMETIC.forEach(([name, change]) => {
      checkContract(`dayjs.tz(text, zone).${name}`, change(parsed), label);
      const changed = change(dayjs(instant));
      checkContract(`${name}.tz(zone)`, changed.tz(zone), label);
      tally.check(`${name}, calendar, zone`, see(changed.valueOf()), () => show(native(changed).tz(zone)), label);
    });

    const make = (one) => native(dayjs(one)).tz(zone);
    const common = { instant, make, index, label };
    checkComparisons(tally, dayjs, known, zone, { ...common, date: make(instant), reported: instant, name: 'calendar, zone' });
    if (wrong.twins) return;
    const date = native(converted);
    checkComparisons(tally, dayjs, known, zone, { ...common, date, reported: converted.valueOf(), name: 'zone, calendar' });
    zonedOperations(known, zone, instant, { brief: true })
      .filter(([name]) => AFTER_CONVERSION.includes(name))
      .forEach(([name, expected, actual]) => {
        tally.check(`.tz(zone), calendar, ${name}`, see(expected), () => show(actual(date)), label);
      });
  });
  return { rows: tally.rows, defects: defects.summary(), instants };
}

module.exports = {
  CALENDARS, TIME_ZONES, PROCESS_ZONES, TARGET_ZONES,
  checkSystem, checkFactory, checkInstances, checkZones, checkZonedArithmetic, checkClockChanges,
};
