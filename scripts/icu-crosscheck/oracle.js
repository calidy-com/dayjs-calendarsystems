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
        year: read(yearDay, date, ['year', 'relatedYear']),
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

module.exports = { MS_PER_DAY, dayNumber, civil, hasCalendar, icuMonths };
