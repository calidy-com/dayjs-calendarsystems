/**
 * The Chinese calendar reads its months from ICU, which calculates the moon less exactly
 * than the official calendar. These tests have the list of what ICU gets wrong from 1901 to
 * 2100, from a calculation with the official rules. They also fail if a new version of ICU
 * corrects or changes one of these months.
 */
import ChineseCalendarSystem from "../src/calendarSystems/ChineseCalendarSystem";
import chineseFromEphemeris from "./support/chineseFromEphemeris";

const calculated = require("./fixtures/chineseMonths.json");

const MS_PER_DAY = 86400000;
const toIso = (day) => new Date(day * MS_PER_DAY).toISOString().slice(0, 10);
const toDay = (iso) => Date.parse(iso) / MS_PER_DAY;

const numbers = new Intl.DateTimeFormat("en-u-ca-chinese-nu-latn", {
  month: "numeric",
  timeZone: "UTC",
});
/** The month of ICU, such as "6" or "6bis" for a leap month. */
const icuMonth = (day) =>
  numbers
    .formatToParts(new Date((day + 0.5) * MS_PER_DAY))
    .find(({ type }) => type === "month").value;

const system = new ChineseCalendarSystem();
/** The day of the month in the library. */
const dayOfMonth = (day) => {
  const date = new Date(day * MS_PER_DAY);
  return system.convertFromGregorian(
    new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 12),
  ).day;
};

describe("against the calculation", () => {
  test.each(calculated.starts.map((one) => [one.start, one.icu, one.month]))(
    "a month starts on %s, and ICU says %s",
    (start, icu, month) => {
      expect(dayOfMonth(toDay(start))).not.toBe(1);
      expect(dayOfMonth(toDay(icu))).toBe(1);
      expect(icuMonth(toDay(icu))).toBe(String(month));
    },
  );

  test.each(calculated.leapMonths.map((one) => [one.start, one.month]))(
    "%s starts the leap month %i, and ICU takes the next one",
    (start, month) => {
      expect(dayOfMonth(toDay(start))).toBe(1);
      expect(icuMonth(toDay(start))).toBe(String(month + 1));
      expect(icuMonth(toDay(start) + 31)).toBe(`${month + 1}bis`);
    },
  );
});

describe("all months from 1901 to 2100", () => {
  const months = chineseFromEphemeris(1901, 2100);
  const on = (iso) => months.find(({ start }) => start === toDay(iso));

  test("no other month differs from the calculation", () => {
    expect(months).toHaveLength(2474);
    const different = months
      .filter(
        ({ start, month, isLeap }) =>
          dayOfMonth(start) !== 1 ||
          icuMonth(start) !== `${month}${isLeap ? "bis" : ""}`,
      )
      .map(({ start }) => toIso(start));
    expect(different).toEqual(
      [
        ...calculated.starts.map(({ start }) => start),
        // In each of these years, the leap month and the month after it.
        "1917-03-23",
        "1917-04-21",
        "1922-06-25",
        "1922-07-24",
        "1987-07-26",
        "1987-08-24",
        // ICU is not wrong here. Published calendars have 24 April 1906, as ICU does.
        "1906-04-23",
        // Uncertain, see below.
        "2097-08-08",
      ].sort(),
    );
  });

  test("the list has the months of the calculation, which are not close calls", () => {
    calculated.starts.forEach(({ start, month }) => {
      expect(on(start)).toMatchObject({ month, isLeap: false });
      expect(on(start).secondsToMidnight).toBeGreaterThan(120);
    });
    calculated.leapMonths.forEach(({ start, month }) =>
      expect(on(start)).toMatchObject({ month, isLeap: true }),
    );
  });

  test("the new moon is within a minute of midnight in two months", () => {
    expect(
      months
        .filter(({ secondsToMidnight }) => secondsToMidnight < 60)
        .map(({ start }) => toIso(start)),
    ).toEqual(["2057-09-29", "2097-08-08"]);
  });
});
