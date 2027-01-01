/**
 * The ICU oracle: every expected value used by the cross-check comes from
 * `Intl.DateTimeFormat`, never from this library.
 */
const MS_PER_DAY = 86400000;

/** Days since 1970-01-01 for a proleptic Gregorian date (0-based month). */
const dayNumber = (year, month, day) => Date.UTC(year, month, day) / MS_PER_DAY;

/** `{ year, month, day }` (0-based month) for a day number. */
const civil = (n) => {
  const d = new Date(n * MS_PER_DAY);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth(), day: d.getUTCDate() };
};

/** True when this runtime's ICU really has the calendar (and did not fall back). */
const hasCalendar = (id) => {
  try {
    return new Intl.DateTimeFormat(`en-u-ca-${id}`).resolvedOptions().calendar === id;
  } catch (e) {
    return false;
  }
};

/** ICU numbers Hebrew months from Tishri; the library numbers them from Nisan. */
const hebrewIndex = (ordinal, monthsInYear) => {
  const nisan = monthsInYear - 6;
  return ordinal < nisan + 1 ? ordinal + 5 : ordinal - nisan - 1;
};

/**
 * ICU 74 (Node.js 21) has a wrong length for the month Heshvan of these Hebrew
 * years. Earlier and later versions of ICU agree with each other.
 */
const KNOWN_ICU_ERRORS = { 74: { hebrew: [5806, 5807] } };

const isKnownError = (id, year) => {
  const version = (KNOWN_ICU_ERRORS[process.versions.icu.split('.')[0]] || {})[id];
  return Boolean(version) && version.includes(year);
};

/**
 * Every native month between two Gregorian years, as ICU sees it.
 *
 * Only complete months of complete native years are returned. `month` uses the
 * library's 0-based numbering; `start` and `yearStart` are day numbers.
 */
function icuMonths(id, fromGregorianYear, toGregorianYear) {
  const format = (fields) => new Intl.DateTimeFormat(`en-u-ca-${id}`, { timeZone: 'UTC', ...fields });
  const yearDay = format({ year: 'numeric', day: 'numeric' });
  // `Intl` counts Japanese years by era. In the library, they are Gregorian.
  const yearOnly = id === 'japanese' ? new Intl.DateTimeFormat('en', { timeZone: 'UTC', year: 'numeric' }) : yearDay;
  // ICU prints Hebrew months as numbers only when the month is asked for alone.
  const monthOnly = format({ month: 'numeric' });
  const read = (formatter, date, types) =>
    parseInt(formatter.formatToParts(date).find((p) => types.includes(p.type)).value, 10);

  const starts = [];
  const last = dayNumber(toGregorianYear, 11, 31);
  let previousDay = null;
  for (let n = dayNumber(fromGregorianYear, 0, 1); n <= last; n += 1) {
    const date = new Date((n + 0.5) * MS_PER_DAY);
    const day = read(yearDay, date, ['day']);
    if (day !== 1 && previousDay !== null && day !== previousDay + 1) {
      throw new Error(`ICU ${id} is not contiguous at ${date.toISOString()}`);
    }
    if (day === 1) {
      starts.push({
        year: read(yearOnly, date, ['year', 'relatedYear']),
        number: read(monthOnly, date, ['month']),
        start: n,
      });
    }
    previousDay = day;
  }

  const years = new Map();
  for (let i = 0; i < starts.length - 1; i += 1) {
    const entry = { ...starts[i], length: starts[i + 1].start - starts[i].start };
    if (!years.has(entry.year)) years.set(entry.year, []);
    years.get(entry.year).push(entry);
  }
  const lastYear = starts[starts.length - 1].year;
  const result = [];
  let serial = 0;
  years.forEach((months, year) => {
    serial += months.length;
    if (months[0].number !== 1 || year === lastYear) return; // cut off by the range
    if (isKnownError(id, year)) return;
    const yearLength = months.reduce((sum, m) => sum + m.length, 0);
    months.forEach((m, i) => {
      result.push({
        serial: serial - months.length + i, // counts the months of skipped years too
        year,
        // Position in the year, so that a leap month (ICU "2", "2bis") counts.
        month: id === 'hebrew' ? hebrewIndex(i + 1, months.length) : i,
        start: m.start,
        length: m.length,
        monthsInYear: months.length,
        yearStart: months[0].start,
        yearLength,
      });
    });
  });
  return result;
}

const HISTORY = [Date.UTC(1850, 0, 1), Date.UTC(2045, 0, 1)];
const histories = {};

/**
 * Every clock change of a zone, to the second: `[{ at, offset }]`, where `offset`
 * is the number of milliseconds ahead of UTC from `at` on.
 */
const clockChanges = (timeZone) => {
  if (histories[timeZone]) return histories[timeZone];
  const formatter = new Intl.DateTimeFormat('en-u-ca-gregory', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: 'numeric', second: 'numeric',
  });
  const read = (instant) => {
    const parts = {};
    formatter.formatToParts(instant).forEach(({ type, value }) => { parts[type] = Number(value); });
    return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second) - instant;
  };
  const [first, last] = HISTORY;
  const changes = [{ at: -Infinity, offset: read(first) }];
  for (let day = first; day < last; day += MS_PER_DAY) {
    if (read(day + MS_PER_DAY) !== changes[changes.length - 1].offset) {
      const { offset } = changes[changes.length - 1];
      let [low, high] = [day / 1000, (day + MS_PER_DAY) / 1000];
      while (high - low > 1) {
        const middle = Math.floor((low + high) / 2);
        if (read(middle * 1000) === offset) low = middle; else high = middle;
      }
      changes.push({ at: high * 1000, offset: read(high * 1000) });
      if (read(day + MS_PER_DAY) !== read(high * 1000)) {
        throw new Error(`${timeZone} changes twice on ${new Date(day).toISOString()}`);
      }
    }
  }
  histories[timeZone] = changes;
  return changes;
};

/** Position in `clockChanges()` of the last change until an instant. */
const changeBefore = (timeZone, instant) => {
  if (!(instant < HISTORY[1])) throw new Error(`no clock changes known at ${instant}`);
  const changes = clockChanges(timeZone);
  let [low, high] = [0, changes.length];
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (changes[middle].at <= instant) low = middle; else high = middle;
  }
  return low;
};

/** Milliseconds that a zone is ahead of UTC at an instant. */
const offsetAt = (timeZone, instant) =>
  clockChanges(timeZone)[changeBefore(timeZone, instant)].offset;

/**
 * The instants at which a clock in the zone shows a time (`Date.UTC()` of its
 * fields): none if the clock skips it, two if the clock shows it twice.
 */
const instantsOf = (timeZone, wall) => {
  const possible = new Set([-1, 0, 1].map((day) => offsetAt(timeZone, wall + day * MS_PER_DAY)));
  return [...possible]
    .filter((offset) => offsetAt(timeZone, wall - offset) === offset)
    .map((offset) => wall - offset)
    .sort((a, b) => a - b);
};

/**
 * The one instant that the library must take for a time in a zone. Of two, it is
 * the first, as in `Date`, or the last for an end, or the one with the offset
 * `preferred`. A time that the clock skips moves forward by what was skipped; an end
 * moves back to the last millisecond before the change.
 */
const resolve = (timeZone, wall, { isEnd = false, preferred } = {}) => {
  const found = instantsOf(timeZone, wall);
  if (found.length) {
    if (found.includes(wall - preferred)) return wall - preferred;
    return found[isEnd ? found.length - 1 : 0];
  }
  const changes = clockChanges(timeZone);
  const index = changes.findIndex(({ at, offset }, i) =>
    i > 0 && wall >= at + changes[i - 1].offset && wall < at + offset);
  return isEnd ? changes[index].at - 1 : wall - changes[index - 1].offset;
};

module.exports = {
  MS_PER_DAY, dayNumber, civil, hasCalendar, icuMonths, clockChanges, offsetAt, instantsOf, resolve,
};
