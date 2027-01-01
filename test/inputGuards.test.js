/**
 * Values are checked before any arithmetic or loop. Without the checks a string
 * year gave a wrong date, and huge numbers looped. Keep these tests when
 * branches are merged: they fail if one of the checks is lost.
 */
import dayjs from "dayjs";
import calendarSystems from "../src/index";
import { nativeToDay } from "../src/calendarUtils/dayNumbers";
import HijriCalendarSystem from "../src/calendarSystems/HijriCalendarSystem";
import PersianCalendarSystem from "../src/calendarSystems/PersianCalendarSystem";
import EthiopianCalendarSystem from "../src/calendarSystems/EthiopianCalendarSystem";
import HebrewCalendarSystem from "../src/calendarSystems/HebrewCalendarSystem";
import AmazighCalendarSystem from "../src/calendarSystems/AmazighCalendarSystem";

const SYSTEMS = {
  islamic: new HijriCalendarSystem(),
  persian: new PersianCalendarSystem(),
  ethiopic: new EthiopianCalendarSystem(),
  hebrew: new HebrewCalendarSystem(),
  amazigh: new AmazighCalendarSystem(),
};
const IMPOSSIBLE = [null, undefined, true, NaN, 1.5, Infinity, -Infinity, 1e15, -1e15, 1e12];
// fromCalendarSystem() accepts text, but only whole numbers in range.
const NOT_A_NUMBER = ["", " ", "1.5", "1e3", "0x10", "1403a", " 1403", "+", "--1", "۱۴۰۳", "NaN", "Infinity", "999999999999", [1], {}];
// The conversions take numbers only.
const TEXT = ["2025", "1"];

// The calendars whose own conversions check their input.
const CHECKED = ["islamic", "persian", "ethiopic", "amazigh"];

dayjs.extend(calendarSystems);
Object.entries(SYSTEMS).forEach(([name, system]) => dayjs.registerCalendarSystem(name, system));

describe.each([...IMPOSSIBLE, ...NOT_A_NUMBER].map((value) => [value]))("%p is rejected", (value) => {
  test.each(["gregory", ...Object.keys(SYSTEMS)])("by fromCalendarSystem(%p), before the conversion", (name) => {
    const convert = jest.spyOn(dayjs.getRegisteredCalendarSystem(name), "convertToGregorian");
    expect(() => dayjs.fromCalendarSystem(name, value, 1, 1)).toThrow(RangeError);
    expect(() => dayjs.fromCalendarSystem(name, 1403, value, 1)).toThrow(RangeError);
    expect(() => dayjs.fromCalendarSystem(name, 1403, 1, value)).toThrow(RangeError);
    expect(convert).not.toHaveBeenCalled();
    convert.mockRestore();
  });

});

describe.each([...IMPOSSIBLE, ...NOT_A_NUMBER, ...TEXT].map((value) => [value]))("%p is rejected", (value) => {
  test("by nativeToDay(), before it uses the rules of the calendar", () => {
    const rules = {
      months: 12,
      yearStart: jest.fn(() => 0),
      monthLength: jest.fn(() => 30),
    };
    expect(() => nativeToDay(rules, value, 0, 1)).toThrow(RangeError);
    expect(() => nativeToDay(rules, 1403, value, 1)).toThrow(RangeError);
    expect(() => nativeToDay(rules, 1403, 0, value)).toThrow(RangeError);
    expect(rules.yearStart).not.toHaveBeenCalled();
    expect(rules.monthLength).not.toHaveBeenCalled();
  });

  test.each(CHECKED)("by the conversions of %p", (name) => {
    ["convertToGregorian", "convertToJulian"].forEach((method) => {
      expect(() => SYSTEMS[name][method](value, 0, 1)).toThrow(RangeError);
      expect(() => SYSTEMS[name][method](1403, value, 1)).toThrow(RangeError);
      expect(() => SYSTEMS[name][method](1403, 0, value)).toThrow(RangeError);
    });
  });
});

test.each(["gregory", ...Object.keys(SYSTEMS)])("fromCalendarSystem(%p) accepts numbers as text", (name) => {
  const expected = dayjs.fromCalendarSystem(name, 1403, 5, 10).valueOf();
  expect(expected).not.toBeNaN();
  [["1403", 5, 10], [1403, "5", 10], [1403, 5, "10"], ["1403", "05", "10"], ["+1403", "5", "10"]].forEach((fields) => {
    expect(dayjs.fromCalendarSystem(name, ...fields).valueOf()).toBe(expected);
  });
  expect(dayjs.fromCalendarSystem(name, "-10", 1, 1).valueOf()).toBe(
    dayjs.fromCalendarSystem(name, -10, 1, 1).valueOf(),
  );
});

describe.each(CHECKED)("methods of Day.js objects in %p", (name) => {
  const date = dayjs("2026-08-22T10:20").toCalendarSystem(name);
  const format = (d) => d.format("YYYY-MM-DD");

  test("accept strings and fractions, as Day.js does", () => {
    const year = date.year();
    expect(format(date.set("year", String(year + 1)))).toBe(format(date.set("year", year + 1)));
    expect(format(date.set("month", "3"))).toBe(format(date.set("month", 3)));
    expect(format(date.set("month", 2.5))).toBe(format(date.set("month", 2)));
    expect(format(date.set("date", "3"))).toBe(format(date.set("date", 3)));
    expect(format(date.add(1.5, "year"))).toBe(format(date.add(1, "year")));
    expect(format(date.add(1.5, "month"))).toBe(format(date.add(1, "month")));
  });

  test("give an invalid object instead of throwing", () => {
    expect(date.add(NaN, "month").isValid()).toBe(false);
    expect(date.set("year", 1e15).isValid()).toBe(false);
    const invalid = dayjs("nonsense").toCalendarSystem(name);
    expect(invalid.isValid()).toBe(false);
    expect(invalid.add(1, "day").isValid()).toBe(false);
    expect(invalid.set("year", 1400).isValid()).toBe(false);
    expect(invalid.startOf("month").isValid()).toBe(false);
    expect(invalid.toCalendarSystem("gregory").isValid()).toBe(false);
  });
});

test("dates just outside the range of Date are rejected", () => {
  Object.keys(SYSTEMS).forEach((name) => {
    expect(() => dayjs.fromCalendarSystem(name, 299999, 1, 1)).toThrow(RangeError);
  });
  expect(() => SYSTEMS.persian.convertToJulian(299999, 0, 1)).toThrow(RangeError);
});
