/**
 * The Chinese calendar reads its months from ICU, which calculates the moon less exactly
 * than the official calendar, and replaces those that are wrong between 1901 and 2100.
 *
 * These tests have the list of what ICU gets wrong, from a calculation with the official rules. They also fail if a new version of ICU
 * corrects or changes one of these months, so that the table of corrections can shrink.
 */
import dayjs from "dayjs";
import calendarSystems from "../src/index";
import ChineseCalendarSystem from "../src/calendarSystems/ChineseCalendarSystem";
import { parseDate } from "../src/helpers/input";
import { formatDate } from "../src/helpers/intl";
import chineseFromEphemeris from "./support/chineseFromEphemeris";

const fixture = require("./fixtures/chineseMonths.json");

const MS_PER_DAY = 86400000;
const toIso = (day) => new Date(day * MS_PER_DAY).toISOString().slice(0, 10);
const toDay = (iso) => Date.parse(iso) / MS_PER_DAY;

const { starts: STARTS, leapMonths: LEAP_MONTHS } = fixture;

const official = new ChineseCalendarSystem();
const icu = new ChineseCalendarSystem("en", { useIcuMonths: true });
dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem("chinese", official);
dayjs.registerCalendarSystem("chinese of ICU", icu);

/** `{ year, month, day, name }` of a day number. The name is "6", or "6bis" for a leap month. */
const read = (system, day) => {
  const date = new Date(day * MS_PER_DAY);
  const native = system.convertFromGregorian(
    new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 12),
  );
  return { ...native, name: system.monthsOf(native.year)[native.month].name };
};
const startsMonth = (system, day, name) => {
  const native = read(system, day);
  return native.day === 1 && native.name === name;
};
/** Months of a calculation that do not start on the same day in a calendar, with the same name. */
const differences = (system) =>
  chineseFromEphemeris(1901, 2100)
    .filter(
      ({ start, month, isLeap }) =>
        !startsMonth(system, start, `${month}${isLeap ? "bis" : ""}`),
    )
    .map(({ start }) => toIso(start));

// The library has the months of ICU here. Published calendars have 24 April 1906, as ICU does. In
// 2097 the new moon is 15 seconds from midnight, so the calculation cannot decide.
const ONLY_IN_CALCULATION = ["1906-04-23", "2097-08-08"];

describe("what ICU gets wrong", () => {
  const numbers = new Intl.DateTimeFormat("en-u-ca-chinese-nu-latn", {
    month: "numeric",
    day: "numeric",
    timeZone: "UTC",
  });
  const inIntl = (day) => {
    const parts = numbers.formatToParts(new Date((day + 0.5) * MS_PER_DAY));
    const find = (name) => parts.find(({ type }) => type === name).value;
    return `${find("month")}/${find("day")}`;
  };

  test.each(STARTS.map((one) => [one.start, one.icu, one.month]))(
    "a month starts on %s, and ICU says %s",
    (start, wrong, month) => {
      expect(inIntl(toDay(start))).not.toBe(`${month}/1`);
      expect(inIntl(toDay(wrong))).toBe(`${month}/1`);
      expect(startsMonth(icu, toDay(wrong), String(month))).toBe(true);
    },
  );

  test.each(LEAP_MONTHS.map((one) => [one.start, one.month]))(
    "%s starts the leap month %i, and ICU takes the next one",
    (start, month) => {
      expect(inIntl(toDay(start))).toBe(`${month + 1}/1`);
      expect(inIntl(toDay(start) + 31)).toMatch(`${month + 1}bis/`);
    },
  );

  test("the calculation has them, and they are not close calls", () => {
    const months = chineseFromEphemeris(1901, 2100);
    const on = (iso) => months.find(({ start }) => start === toDay(iso));
    expect(months).toHaveLength(2474);
    STARTS.forEach(({ start, month }) => {
      expect(on(start)).toMatchObject({ month, isLeap: false });
      expect(on(start).secondsToMidnight).toBeGreaterThan(120);
    });
    LEAP_MONTHS.forEach(({ start, month }) =>
      expect(on(start)).toMatchObject({ month, isLeap: true }),
    );
    // Less than a minute from midnight. Neither is corrected.
    const close = months.filter(({ secondsToMidnight }) => secondsToMidnight < 60);
    expect(close.map(({ start }) => toIso(start))).toEqual(["2057-09-29", "2097-08-08"]);
    expect(official.monthsOf(2057)).toEqual(icu.monthsOf(2057));
    expect(official.monthsOf(2097)).toEqual(icu.monthsOf(2097));
  });

  test("there are no others from 1901 to 2100", () => {
    expect(differences(icu)).toEqual(
      [
        ...STARTS.map(({ start }) => start),
        // In each of these years, the leap month and the month after it.
        "1917-03-23",
        "1917-04-21",
        "1922-06-25",
        "1922-07-24",
        "1987-07-26",
        "1987-08-24",
        ...ONLY_IN_CALCULATION,
      ].sort(),
    );
  });
});

describe("the calendar of the library", () => {
  test.each([
    ["1954-02-03", 1954],
    ["2027-02-06", 2027],
    ["2030-02-03", 2030],
  ])("Chinese New Year is on %s", (iso, year) => {
    const newYear = dayjs.fromCalendarSystem("chinese", year, 1, 1);
    expect(newYear.format("YYYY-MM-DD")).toBe(iso);
    const date = dayjs(iso).toCalendarSystem("chinese");
    expect(date.format("YYYY-MM-DD")).toBe(`${year}-01-01`);
    expect(date.subtract(1, "day").month()).toBeGreaterThan(10);
  });

  test.each([
    [1917, 2, "1917-03-23", "Second Monthbis", "Third Month"],
    [1922, 5, "1922-06-25", "Fifth Monthbis", "Sixth Month"],
    [1987, 6, "1987-07-26", "Sixth Monthbis", "Seventh Month"],
  ])("the leap month of %i comes after month %i", (year, month, iso, leap, next) => {
    const date = dayjs(iso).toCalendarSystem("chinese");
    expect(date.format("YYYY M D MMMM")).toBe(`${year} ${month + 1} 1 ${leap}`);
    expect(date.add(1, "month").format("MMMM")).toBe(next);
    expect(date.add(2, "month").format("MMMM")).not.toMatch("bis");
    expect(formatDate(date, { month: "long" })).toBe(leap);
  });

  test("has every month of the list in the table", () => {
    STARTS.forEach(({ start, month }) =>
      expect([start, startsMonth(official, toDay(start), String(month))]).toEqual([start, true]),
    );
    LEAP_MONTHS.forEach(({ start, month }) =>
      expect([start, startsMonth(official, toDay(start), `${month}bis`)]).toEqual([start, true]),
    );
  });

  test("equals the calculation from 1901 to 2100, except where that cannot decide", () => {
    expect(differences(official)).toEqual(ONLY_IN_CALCULATION);
  });

  test("has no gaps, and months of 29 or 30 days, from 1901 to 2100", () => {
    let next = official.monthsOf(1900)[0].start;
    for (let year = 1900; year <= 2101; year += 1) {
      const months = official.monthsOf(year);
      const leapMonths = months.filter(({ name }) => name.endsWith("bis"));
      expect(leapMonths).toHaveLength(months.length - 12);
      expect(months.map(({ name }) => parseInt(name, 10))).toEqual(
        [...months.keys()].map((i) =>
          leapMonths.length && i >= months.indexOf(leapMonths[0]) ? i : i + 1,
        ),
      );
      months.forEach(({ start, length }) => {
        expect([toIso(start), length === 29 || length === 30]).toEqual([toIso(next), true]);
        next = start + length;
      });
    }
  });

  test("equals ICU before 1901 and after 2100", () => {
    [1600, 1800, 1899, 2102, 2150, 2500].forEach((year) =>
      expect(official.monthsOf(year)).toEqual(icu.monthsOf(year)),
    );
  });

  test("useIcuMonths gives the dates of Intl", () => {
    const date = dayjs("2027-02-06").toCalendarSystem("chinese of ICU");
    expect(date.format("YYYY-MM-DD")).toBe("2026-12-30");
    const options = { year: "numeric", month: "long", day: "numeric" };
    expect(formatDate(date, options)).toBe(
      new Intl.DateTimeFormat("en-u-ca-chinese", options).format(new Date(2027, 1, 6)),
    );
  });
});

describe("all functions agree in and around the corrected months", () => {
  const days = new Set();
  [...STARTS, ...LEAP_MONTHS].forEach(({ start }) => {
    // The month, the one before and two after: the last one follows a leap month.
    for (let n = -31; n <= 91; n += 1) days.add(toDay(start) + n);
  });
  const dates = [...days].map((day) => ({
    day,
    iso: toIso(day),
    native: read(official, day),
    date: dayjs(toIso(day)).toCalendarSystem("chinese"),
  }));
  const shown = (date) => date.toCalendarSystem("gregory").format("YYYY-MM-DD");

  test("conversions and input", () => {
    expect(dates.length).toBeGreaterThan(1300);
    dates.forEach(({ day, iso, native: { year, month, day: dayOfMonth } }) => {
      const back = official.convertToGregorian(year, month, dayOfMonth);
      expect(Date.UTC(back.year, back.month, back.day) / MS_PER_DAY).toBe(day);
      const typed = parseDate(`${year}/${month + 1}/${dayOfMonth}`, official);
      expect(typed).toEqual({ year, month: month + 1, day: dayOfMonth });
      expect(
        dayjs.fromCalendarSystem("chinese", typed.year, typed.month, typed.day).format("YYYY-MM-DD"),
      ).toBe(iso);
      expect(parseDate(`${year}/${month + 1}/${official.daysInMonth(year, month) + 1}`, official)).toBeNull();
    });
  });

  test("calculations and comparisons", () => {
    dates.forEach(({ iso, day, native, date }) => {
      const months = official.monthsOf(native.year);
      const { start, length } = months[native.month];
      expect([date.year(), date.month(), date.date()]).toEqual([native.year, native.month, native.day]);
      expect(date.daysInMonth()).toBe(length);
      expect(shown(date.startOf("month"))).toBe(toIso(start));
      expect(shown(date.endOf("month"))).toBe(toIso(start + length - 1));
      expect(shown(date.startOf("year"))).toBe(toIso(months[0].start));
      expect(shown(date.endOf("year"))).toBe(toIso(official.monthsOf(native.year + 1)[0].start - 1));

      const next = read(official, start + length);
      const nextLength = official.monthsOf(next.year)[next.month].length;
      const nextDay = start + length + Math.min(native.day, nextLength) - 1;
      expect([iso, shown(date.add(1, "month"))]).toEqual([iso, toIso(nextDay)]);
      const before = read(official, start - 1);
      const beforeDay = start - before.day + Math.min(native.day, before.day) - 1;
      expect([iso, shown(date.subtract(1, "month"))]).toEqual([iso, toIso(beforeDay)]);
      expect(date.add(1, "day").diff(date, "day")).toBe(1);

      expect(date.isSame(dayjs(toIso(start)), "month")).toBe(true);
      expect(date.isSame(dayjs(toIso(start + length)), "month")).toBe(false);
      expect(date.isBefore(dayjs(toIso(start + length)), "month")).toBe(true);
      expect(date.isAfter(dayjs(toIso(start - 1)), "month")).toBe(true);
      expect(day).toBe(start + native.day - 1);
    });
  });

  test("formatDate(), for the object and for a date without a calendar", () => {
    const options = { year: "numeric", month: "long", day: "numeric", weekday: "long" };
    dates.forEach(({ iso, native, date }) => {
      const text = formatDate(date, options);
      expect(text).toBe(formatDate(dayjs(iso), { ...options, calendar: "chinese" }));
      expect(text).toMatch(date.format("dddd"));
      expect(text).toMatch(date.format("MMMM D"));
      expect(text).toMatch(new RegExp(`\\b${native.year}\\(`));
      expect(formatDate(date, { locale: "zh", numerals: "latn", day: "numeric" })).toMatch(
        new RegExp(`^${native.day}(?!\\d)`),
      );
    });
  });
});

test("formatDate() asks for the calendar, rather than writing the dates of ICU", () => {
  jest.isolateModules(() => {
    const other = require("dayjs");
    other.extend(require("../src/index").default);
    const helpers = require("../src/helpers/intl");
    expect(() => helpers.formatDate(other("2027-02-06"), { calendar: "chinese" })).toThrow(/chinese/);
  });
});
