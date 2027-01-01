import dayjs from "dayjs";
import calendarSystems from "../src/index";
import GregoryCalendarSystem from "../src/calendarSystems/GregoryCalendarSystem";
import PersianCalendarSystem from "../src/calendarSystems/PersianCalendarSystem";

dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem("persian", new PersianCalendarSystem());
// The Gregorian calendar through the code for other calendars.
class Copy extends GregoryCalendarSystem {
  convertFromGregorian(date) {
    return { year: date.getFullYear(), month: date.getMonth(), day: date.getDate() };
  }
}
dayjs.registerCalendarSystem("copy", new Copy());

test("months and years are counted like Day.js does", () => {
  const start = dayjs("2023-11-27T10:20");
  for (let a = 0; a < 130; a += 13) {
    for (let b = -900; b < 900; b += 4) {
      const from = start.add(a, "day");
      const to = start.add(b, "day").add(b % 5, "hour");
      ["month", "year"].forEach((unit) => {
        const expected = from.diff(to, unit, true);
        const result = from.toCalendarSystem("copy").diff(to.toCalendarSystem("copy"), unit, true);
        // Day.js counts a year as 12 months; here a part of a year is measured in days.
        if (unit === "month") expect(result).toBeCloseTo(expected, 10);
        else expect(Math.abs(result - expected)).toBeLessThan(0.01);
      });
    }
  }
});

test("one day more than 12 Persian months is 12 months", () => {
  const from = dayjs("2024-01-01").toCalendarSystem("persian"); // 11 Dey 1402
  const to = dayjs("2025-01-01").toCalendarSystem("persian"); // 12 Dey 1403
  expect(from.diff(to, "month")).toBe(-12);
  expect(to.diff(from, "month")).toBe(12);
  expect(to.diff(from, "month", true)).toBeCloseTo(12 + 1 / 30, 5);
  expect(to.diff(from, "year")).toBe(1);
});

describe("diff() between a date with a calendar and one without", () => {
  const from = dayjs("2024-01-01");
  const to = dayjs("2025-01-01");

  test("counts in the calendar of the object on the left", () => {
    const native = to.toCalendarSystem("persian");
    expect(from.toCalendarSystem("persian").diff(native, "month")).toBe(-12);
    expect(native.diff(from, "month")).toBe(12);
    expect(from.diff(native.toCalendarSystem(), "month")).toBe(-12);
    expect(from.diff(native, "day")).toBe(-366);
    expect(from.diff(native, "week")).toBe(-52);
  });
});
