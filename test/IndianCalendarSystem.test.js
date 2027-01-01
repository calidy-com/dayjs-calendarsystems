/**
 * The Indian National Calendar. `icuCrosscheck.test.js` compares every day from
 * 1700 to 2400 with ICU; this file has the rest. Expected dates are read from `Intl`.
 */
import dayjs from "dayjs";
import calendarSystems from "../src/index";
import IndianCalendarSystem from "../src/calendarSystems/IndianCalendarSystem";

dayjs.extend(calendarSystems);
const indian = new IndianCalendarSystem();
dayjs.registerCalendarSystem("indian", indian);

const DAY = 86400000;
const formatter = new Intl.DateTimeFormat("en-u-ca-indian", {
  timeZone: "UTC",
  year: "numeric",
  month: "numeric",
  day: "numeric",
});
const icu = (time) => {
  const parts = Object.fromEntries(
    formatter.formatToParts(time).map(({ type, value }) => [type, value]),
  );
  return {
    year: Number(parts.year),
    month: parts.month - 1,
    day: Number(parts.day),
  };
};
const local = (time) => {
  const date = new Date(time);
  const result = new Date(2000, 0, 1);
  result.setFullYear(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
  );
  return result;
};

test("starts on 1 Chaitra 1879, when India adopted it", () => {
  const date = dayjs("1957-03-22").toCalendarSystem("indian");
  expect(date.format("D MMMM YYYY")).toBe("1 Chaitra 1879");
});

test("equals ICU over 6,000 years", () => {
  const wrong = [];
  for (let n = -1080000; n < 1110000; n += 37) {
    const expected = icu(n * DAY);
    const actual = indian.convertFromGregorian(local(n * DAY));
    if (JSON.stringify(actual) !== JSON.stringify(expected)) wrong.push(n);
    const { year, month, day } = expected;
    const back = indian.convertToGregorian(year, month, day);
    if (
      new Date(0).setUTCFullYear(back.year, back.month, back.day) !==
      n * DAY
    ) {
      wrong.push(n);
    }
  }
  expect(wrong).toEqual([]);
});

test.each(["en", "hi", "bn", "ta", "te", "mr", "fr", "fa"])(
  "month names of Intl in %s",
  (locale) => {
    const calendar = new IndianCalendarSystem(locale);
    const date = dayjs("2024-04-10").toCalendarSystem("indian").locale("en");
    for (let month = 0; month < 12; month += 1) {
      const {
        year,
        month: m,
        day,
      } = calendar.convertToGregorian(1946, month, 9);
      const name = (style) =>
        new Intl.DateTimeFormat(`${locale}-u-ca-indian`, {
          month: style,
        }).format(new Date(year, m, day));
      expect(calendar.monthNames()[month]).toBe(name("long"));
      expect(calendar.getLocalizedMonthName(month)).toBe(name("long"));
      const names = calendar.localeOverride(locale);
      expect([names.months[month], names.monthsShort[month]]).toEqual([
        name("long"),
        name("short"),
      ]);
      if (locale === "en") {
        expect(date.month(month).format("MMMM")).toBe(name("long"));
      }
    }
  },
);

test("English names if Intl does not know the calendar", () => {
  const original = Intl.DateTimeFormat;
  const names = indian.monthNames("en");
  const spy = jest
    .spyOn(Intl, "DateTimeFormat")
    .mockImplementation(
      (locale, options) =>
        new original(locale.replace(/-u-ca-.*/, ""), options),
    );
  expect(indian.monthNames("en-GB")).toEqual(names);
  spy.mockRestore();
});

test("leap years, month lengths and the new year", () => {
  // 1946 starts in 2024, which is a leap year.
  const date = dayjs("2024-06-01").toCalendarSystem("indian");
  expect(date.year()).toBe(1946);
  expect(date.isLeapYear()).toBe(true);
  expect(date.startOf("year").toCalendarSystem().format("MM-DD")).toBe("03-21");
  expect(
    date.add(1, "year").startOf("year").toCalendarSystem().format("MM-DD"),
  ).toBe("03-22");
  expect(indian.daysInMonth(1946, 0)).toBe(31);
  expect(indian.daysInMonth(1947, 0)).toBe(30);
  expect(() => indian.daysInMonth(1947, 12)).toThrow(RangeError);
  // 2100 and 1900 are not leap years, 2000 is.
  expect([2022, 1822, 1922].map((year) => indian.isLeapYear(year))).toEqual([
    false,
    false,
    true,
  ]);
});

test("Julian Days", () => {
  const julianDay = indian.convertToJulian(1879, 0, 1, 12);
  expect(julianDay).toBe(Date.UTC(1957, 2, 22, 12) / DAY + 2440587.5);
  expect(indian.convertFromJulian(julianDay)).toEqual([1879, 0, 1]);
});
