/**
 * The Chinese calendar reads its months from ICU, which calculates the moon less exactly
 * than the official calendar. These tests have the list of what ICU gets wrong from 1901 to
 * 2100. They also fail if a new version of ICU corrects or changes one of these months.
 */
import ChineseCalendarSystem from "../src/calendarSystems/ChineseCalendarSystem";
import chineseFromEphemeris from "./support/chineseFromEphemeris";

const official = require("./fixtures/chineseOfficial.json");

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

describe("against the Hong Kong Observatory", () => {
  test.each(official.starts.map((one) => [one.start, one.icu, one.month]))(
    "a month starts on %s, and ICU says %s",
    (start, icu, month) => {
      expect(dayOfMonth(toDay(start))).not.toBe(1);
      expect(dayOfMonth(toDay(icu))).toBe(1);
      expect(icuMonth(toDay(icu))).toBe(String(month));
    },
  );

  test.each(official.leapMonths.map((one) => [one.start, one.month]))(
    "%s starts the leap month %i, and ICU takes the next one",
    (start, month) => {
      expect(dayOfMonth(toDay(start))).toBe(1);
      expect(icuMonth(toDay(start))).toBe(String(month + 1));
      expect(icuMonth(toDay(start) + 31)).toBe(`${month + 1}bis`);
    },
  );
});

test("no other month differs from a calculation with an ephemeris", () => {
  const months = chineseFromEphemeris(1901, 2100);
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
      ...official.starts
        .map(({ start }) => start)
        // The new moon is within a minute of midnight. This calculation agrees with
        // ICU, and not with the Observatory, which says itself that it is uncertain.
        .filter((start) => start !== "2057-09-28"),
      // In each of these years, the leap month and the month after it.
      "1917-03-23",
      "1917-04-21",
      "1922-06-25",
      "1922-07-24",
      "1987-07-26",
      "1987-08-24",
      // ICU and the Observatory agree on these, and the calculation does not. In 1906 the
      // mean time of Beijing decides, and in 2097 15 seconds do.
      "1906-04-23",
      "2097-08-08",
    ].sort(),
  );
});
