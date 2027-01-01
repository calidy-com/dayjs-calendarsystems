/**
 * Values that come from users must end at once in an explicit error, never in a
 * long loop or in a plausible wrong date: the conversions throw a RangeError,
 * and Day.js objects become invalid, as they do in Day.js without a calendar.
 */
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import calendarSystems from "../src/index";
import HijriCalendarSystem from "../src/calendarSystems/HijriCalendarSystem";
import PersianCalendarSystem from "../src/calendarSystems/PersianCalendarSystem";
import HebrewCalendarSystem from "../src/calendarSystems/HebrewCalendarSystem";
import EthiopianCalendarSystem from "../src/calendarSystems/EthiopianCalendarSystem";
import AmazighCalendarSystem from "../src/calendarSystems/AmazighCalendarSystem";
import IndianCalendarSystem from "../src/calendarSystems/IndianCalendarSystem";
import BuddhistCalendarSystem from "../src/calendarSystems/BuddhistCalendarSystem";
import RocCalendarSystem from "../src/calendarSystems/RocCalendarSystem";
import JapaneseCalendarSystem from "../src/calendarSystems/JapaneseCalendarSystem";
import CopticCalendarSystem from "../src/calendarSystems/CopticCalendarSystem";
import EthiopianAmeteAlemCalendarSystem from "../src/calendarSystems/EthiopianAmeteAlemCalendarSystem";
import IslamicCivilCalendarSystem from "../src/calendarSystems/IslamicCivilCalendarSystem";
import IslamicTabularCalendarSystem from "../src/calendarSystems/IslamicTabularCalendarSystem";
import MarsCalendarSystem from "../src/calendarSystems/MarsCalendarSystem";
import ChineseCalendarSystem from "../src/calendarSystems/ChineseCalendarSystem";
import DangiCalendarSystem from "../src/calendarSystems/DangiCalendarSystem";
import CalendarSystemBase from "../src/calendarSystems/CalendarSystemBase";
import { jd_to_persiana, persiana_to_jd } from "../src/calendarUtils/fourmilabCalendar";

const SYSTEMS = {
  hijri: new HijriCalendarSystem(),
  persian: new PersianCalendarSystem(),
  hebrew: new HebrewCalendarSystem(),
  ethiopian: new EthiopianCalendarSystem(),
  amazigh: new AmazighCalendarSystem(),
  indian: new IndianCalendarSystem(),
  buddhist: new BuddhistCalendarSystem(),
  roc: new RocCalendarSystem(),
  japanese: new JapaneseCalendarSystem(),
  coptic: new CopticCalendarSystem(),
  ethioaa: new EthiopianAmeteAlemCalendarSystem(),
  "islamic-civil": new IslamicCivilCalendarSystem(),
  "islamic-tbla": new IslamicTabularCalendarSystem(),
  mars: new MarsCalendarSystem(),
  chinese: new ChineseCalendarSystem(),
  dangi: new DangiCalendarSystem(),
};
const IMPOSSIBLE = [NaN, Infinity, -Infinity, 1e15, -1e15];

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(calendarSystems);
Object.entries(SYSTEMS).forEach(([name, system]) => dayjs.registerCalendarSystem(name, system));

/** Everything here takes milliseconds. A search that is not bounded takes hours. */
const startedAt = Date.now();
afterAll(() => expect(Date.now() - startedAt).toBeLessThan(20000));

describe.each(Object.entries(SYSTEMS))("%s", (name, system) => {
  const objects = {
    local: dayjs("2026-09-22T10:20").toCalendarSystem(name),
    utc: dayjs.utc("2026-09-22T10:20").toCalendarSystem(name),
    zone: dayjs.tz("2026-09-22T10:20", "Asia/Tehran").toCalendarSystem(name),
  };
  // These read astronomical data, for the years 1 to 4000.
  const fromIntl = name === "chinese" || name === "dangi";
  const { year, month } = system.convertFromGregorian(new Date(2026, 8, 22));

  test.each([...IMPOSSIBLE, 1.5, null, undefined])("conversions reject %p", (value) => {
    const calls = {
      year: () => system.convertToGregorian(value, 0, 1),
      month: () => system.convertToGregorian(year, value, 1),
      day: () => system.convertToGregorian(year, 0, value),
      "julian year": () => system.convertToJulian(value, 0, 1),
      "julian month": () => system.convertToJulian(year, value, 1),
      "julian day": () => system.convertToJulian(year, 0, value),
      "length, year": () => system.daysInMonth(value, 0),
      "length, month": () => system.daysInMonth(year, value),
      "factory, year": () => dayjs.fromCalendarSystem(name, value, 1, 1),
      "factory, month": () => dayjs.fromCalendarSystem(name, year, value, 1),
      "factory, day": () => dayjs.fromCalendarSystem(name, year, 1, value),
    };
    Object.entries(calls).forEach(([call, run]) => {
      let outcome;
      try {
        outcome = run();
      } catch (error) {
        outcome = error.name;
      }
      expect([call, outcome]).toEqual([call, "RangeError"]);
    });
  });

  test("conversions reject an invalid Date", () => {
    expect(() => system.convertFromGregorian(new Date(NaN))).toThrow(RangeError);
  });

  test("daysInMonth() rejects a month that the year does not have", () => {
    expect(() => system.daysInMonth(year, -1)).toThrow(RangeError);
    expect(() => system.daysInMonth(year, system.monthsInYear(year))).toThrow(RangeError);
  });

  test.each(IMPOSSIBLE)("add, subtract and set give an invalid object for %p", (value) => {
    Object.entries(objects).forEach(([kind, date]) => {
      ["year", "month", "week", "day", "hour", "minute"].forEach((unit) => {
        const valid = { kind, unit, valid: false };
        expect({ ...valid, valid: date.add(value, unit).isValid() }).toEqual(valid);
        expect({ ...valid, valid: date.subtract(value, unit).isValid() }).toEqual(valid);
      });
      ["year", "month", "date", "day", "hour"].forEach((unit) => {
        const valid = { kind, unit, valid: false };
        expect({ ...valid, valid: date.set(unit, value).isValid() }).toEqual(valid);
      });
      expect(date.format("HH:mm")).toBe("10:20"); // unchanged
    });
  });

  test("fractions are cut off or rounded, as in Day.js", () => {
    const date = objects.local;
    const iso = (d) => d.toDate().toISOString();
    expect(iso(date.add(1.5, "month"))).toBe(iso(date.add(1, "month")));
    expect(iso(date.subtract(1.5, "month"))).toBe(iso(date.subtract(1, "month")));
    expect(iso(date.add(1.5, "year"))).toBe(iso(date.add(1, "year")));
    expect(iso(date.add(1.5, "day"))).toBe(iso(date.add(2, "day")));
    expect(iso(date.set("month", 2.9))).toBe(iso(date.set("month", 2)));
    expect(iso(date.set("date", 2.9))).toBe(iso(date.set("date", 2)));
  });

  test("an invalid object stays invalid and answers like Day.js", () => {
    const date = dayjs("nonsense").toCalendarSystem(name);
    ["year", "month", "week", "day", "hour"].forEach((unit) => {
      expect(date.startOf(unit).isValid()).toBe(false);
      expect(date.endOf(unit).isValid()).toBe(false);
      expect(date.add(1, unit).isValid()).toBe(false);
      expect(date.set(unit, 1).isValid()).toBe(false);
    });
    expect(date.format()).toBe("Invalid Date");
    expect(date.daysInMonth()).toBeNaN();
    expect(date.diff(objects.local, "month")).toBeNaN();
    expect(objects.local.diff(date, "year")).toBeNaN();
  });

  test("far dates are exact or invalid, and come back", () => {
    [20000, -20000, 100000, -100000, 1e7, -1e7, 1e12].forEach((n) => {
      const date = objects.utc.startOf("month");
      const far = date.add(n, "month");
      if (far.isValid()) {
        expect([n, far.diff(date, "month")]).toEqual([n, n]);
        expect([n, far.subtract(n, "month").diff(date, "day", true)]).toEqual([n, 0]);
      } else {
        expect(Math.abs(n)).toBeGreaterThan(fromIntl ? 20000 : 100000);
      }
    });
  });

  test("monthsBefore() counts the months of every year", () => {
    for (let y = year - 300; y <= year + 300; y += 1) {
      expect([y, system.monthsBefore(y + 1) - system.monthsBefore(y)]).toEqual([y, system.monthsInYear(y)]);
    }
  });

  test("the first and the last day that are supported convert both ways", () => {
    const range = fromIntl
      ? [Date.UTC(1, 1, 20) - 1900 * 365.2425 * 864e5, Date.UTC(4000, 11, 31)]
      : [-8.64e15 + 2 * 864e5, 8.64e15 - 2 * 864e5];
    if (fromIntl) {
      expect(() => dayjs.utc(8e15).toCalendarSystem(name)).toThrow(RangeError);
      expect(() => dayjs.utc(-8e15).toCalendarSystem(name)).toThrow(RangeError);
    }
    range.forEach((time) => {
      const date = dayjs.utc(time).startOf("day");
      const native = date.toCalendarSystem(name);
      expect(Number.isInteger(native.year())).toBe(true);
      expect(native.date(native.date()).diff(date, "day")).toBe(0);
    });
  });

  test("set month accepts the last month of the year", () => {
    expect(objects.local.set("month", system.monthsInYear(year) - 1).isValid()).toBe(true);
    expect(month).toBeLessThan(system.monthsInYear(year));
  });
});

test("Julian Days outside the range of Date are rejected", () => {
  [...IMPOSSIBLE].forEach((value) => {
    expect(() => SYSTEMS.ethiopian.convertFromJulian(value)).toThrow(RangeError);
    expect(() => SYSTEMS.amazigh.convertFromJulian(value)).toThrow(RangeError);
    expect(() => SYSTEMS.mars.msdToDarian(value)).toThrow(RangeError);
    expect(() => jd_to_persiana(value)).toThrow(RangeError);
    expect(() => persiana_to_jd(value, 1, 1)).toThrow(RangeError);
  });
});

test("Amazigh years that start in the Gregorian years 0 to 99", () => {
  expect(SYSTEMS.amazigh.convertToGregorian(1000, 0, 1)).toEqual({ year: 50, month: 0, day: 14 });
});

test("a custom calendar that contradicts itself is an error, not a wrong date", () => {
  class Contradictory extends CalendarSystemBase {
    monthsInYear(year) {
      return year % 2 ? 13 : 12; // without monthsBefore()
    }
  }
  expect(() => new Contradictory().normalizeMonth(2000, 400)).toThrow(RangeError);
});
