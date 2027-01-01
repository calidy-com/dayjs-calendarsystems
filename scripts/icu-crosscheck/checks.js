/**
 * Cross-check of the library against ICU.
 *
 * Shared by the Jest suite (`test/icuCrosscheck.test.js`, runs on `src/`) and by
 * the command line (`npm run crosscheck`, runs on the built package).
 */
const {
  MS_PER_DAY, civil, icuMonths, clockChanges, offsetAt, instantsOf, resolve,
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
  const at = (day, timeOfDay = time, options = undefined) =>
    resolve(zone, day * MS_PER_DAY + timeOfDay, options);
  const inMonth = (target) => at(target.start + Math.min(dayOfMonth, target.length) - 1);
  const operations = [];
  const expect = (name, expected, actual) => operations.push([name, expected, actual]);

  Object.entries({
    day: [n, n],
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

/** Zones of the process, and zones of the objects, for `checkClockChanges()`. */
const PROCESS_ZONES = [
  'UTC', 'Europe/London', 'America/Sao_Paulo', 'Asia/Tehran', 'Pacific/Auckland', 'Australia/Lord_Howe',
];
const TARGET_ZONES = ['UTC', 'Asia/Tehran', 'Asia/Riyadh', 'Europe/Paris', 'Asia/Kolkata', 'Australia/Lord_Howe'];

const HOUR = 3600000;
const TWINS = 'dayjs(instant).tz(zone), same object for two instants';
const MISREAD = 'dayjs.tz(text, zone), read as another time by Day.js';

/**
 * Instants at which a mistake about a clock change shows: every hour within two
 * days of each clock change of the zones since 1948, every half hour and the last
 * millisecond close to it, and a spread over 1900–1947, when offsets had seconds.
 */
const instantsNearClockChanges = (zones) => {
  const instants = new Set();
  zones.forEach((zone) => clockChanges(zone).forEach(({ at }) => {
    if (at < Date.UTC(1948, 0, 1) || at > Date.UTC(2037, 0, 1)) return;
    for (let hour = -48; hour <= 48; hour += 1) instants.add(at + hour * HOUR);
    for (let half = -5; half <= 5; half += 2) instants.add(at + (half * HOUR) / 2);
    instants.add(at - 1);
  }));
  for (let t = Date.UTC(1900, 0, 1); t < Date.UTC(1948, 0, 1); t += 9 * 24 * HOUR + 19043456) instants.add(t);
  return [...instants].sort((a, b) => a - b);
};

/**
 * Objects of the timezone plugin, close to the clock changes of their zone and of
 * the zone of the process, where Day.js itself goes wrong.
 *
 * Nothing is skipped. `.toCalendarSystem(name).tz(zone)` has no exception. Objects
 * that Day.js put in a zone before can be wrong already, in two cases. There the
 * calendar must show the time that Day.js gave the object, and a test limits how
 * often this may happen:
 *
 * - `TWINS`: when the clock of the process skips a time, Day.js makes the same object
 *   from two instants. The check proves for each that the objects are equal.
 * - `MISREAD`: `dayjs.tz(text, zone)` takes some times next to a clock change for
 *   times that the clock skips, and moves them.
 */
function checkClockChanges(dayjs, calendar, processZone, zone, { every = 1 } = {}) {
  const tally = new Tally();
  const known = calendarOf(calendar, 1897, 2040);
  const identity = (d) => [+d.$d, d.$offset, d.$u, d.$ms, d.$x.$localOffset].join();
  const view = 'YYYY-MM-DD HH:mm:ss.SSS';
  const gregorian = (instant) => new Date(instant + offsetAt(zone, instant)).toISOString().slice(0, -1).replace('T', ' ');

  instantsNearClockChanges([processZone, zone]).forEach((instant, index) => {
    if (index % every) return;
    const label = `${new Date(instant).toISOString()} ${zone}, process in ${processZone}`;
    const native = (source) => source.toCalendarSystem(calendar.name);
    const see = (expected) => `${new Date(expected).toISOString()} ${shownAt(known, zone, expected)}`;
    const show = (d) => `${d.toISOString()} ${d.format(`${view} Z`)}`;

    checkOperations(tally, known, zone, instant, native(dayjs(instant)).tz(zone), label, { brief: true });

    const source = dayjs(instant).tz(zone);
    const twin = [-HOUR, HOUR, -HOUR / 2, HOUR / 2, -2 * HOUR, 2 * HOUR].map((distance) => instant + distance)
      .find((other) => identity(dayjs(other).tz(zone)) === identity(source));
    if (twin === undefined) {
      tally.check('dayjs(instant).tz(zone)', see(instant), () => show(native(source)), label);
      tally.check('dayjs(instant).tz(zone), add a month', see(
        zonedOperations(known, zone, instant, { brief: true }).find(([name]) => name === "add(1, 'month')")[1]
      ), () => show(native(source).add(1, 'month')), label);
    } else {
      const shown = [instant, twin].find((one) => gregorian(one) === source.format(view));
      tally.check(TWINS, see(shown), () => show(native(source)), label);
    }

    // From whole seconds: dayjs.tz() reads fractions of a second before 1970 a second late.
    const second = Math.floor(instant / 1000) * 1000;
    const text = gregorian(second).slice(0, 19);
    const parsed = dayjs.tz(text, zone);
    const meant = parsed.$offset === undefined ? +parsed.$d
      : Math.round(parsed.$d - (parsed.$offset + parsed.$x.$localOffset) * 60000);
    const isRight = instantsOf(zone, second + offsetAt(zone, second)).includes(meant);
    tally.check(isRight ? 'dayjs.tz(text, zone)' : MISREAD, see(meant), () => show(native(parsed)), label);
  });
  return tally.rows;
}

module.exports = {
  CALENDARS, TIME_ZONES, PROCESS_ZONES, TARGET_ZONES, TWINS, MISREAD,
  checkSystem, checkFactory, checkInstances, checkZones, checkZonedArithmetic, checkClockChanges,
};
