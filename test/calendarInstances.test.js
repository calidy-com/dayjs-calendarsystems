/** The Day.js API on an object that is in a calendar. */
import dayjs from "dayjs";
import "dayjs/locale/fa";
import "dayjs/locale/ar";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import relativeTime from "dayjs/plugin/relativeTime";
import duration from "dayjs/plugin/duration";
import quarterOfYear from "dayjs/plugin/quarterOfYear";
import calendarSystems from "../src/index";
import CalendarSystemBase from "../src/calendarSystems/CalendarSystemBase";
import HijriCalendarSystem from "../src/calendarSystems/HijriCalendarSystem";
import PersianCalendarSystem from "../src/calendarSystems/PersianCalendarSystem";
import HebrewCalendarSystem from "../src/calendarSystems/HebrewCalendarSystem";
import EthiopianCalendarSystem from "../src/calendarSystems/EthiopianCalendarSystem";

beforeAll(() => {
  // Plugins on both sides of this one: the order must not matter.
  dayjs.extend(utc);
  dayjs.extend(calendarSystems);
  dayjs.extend(timezone);
  dayjs.extend(relativeTime);
  dayjs.extend(duration);
  dayjs.extend(quarterOfYear);
  dayjs.registerCalendarSystem("islamic", new HijriCalendarSystem());
  dayjs.registerCalendarSystem("persian", new PersianCalendarSystem());
  dayjs.registerCalendarSystem("hebrew", new HebrewCalendarSystem());
  // Not the ICU id: nothing may depend on the name.
  dayjs.registerCalendarSystem("ethiopian", new EthiopianCalendarSystem());
});

const FORMAT = "YYYY-MM-DD HH:mm";
const persian = (text) => dayjs(text).toCalendarSystem("persian");
const islamic = (text) => dayjs(text).toCalendarSystem("islamic");
const gregorian = (date) => date.toCalendarSystem("gregory").format(FORMAT);

test("is a Day.js object and never changes", () => {
  const date = persian("2027-03-09T10:20");
  expect(dayjs.isDayjs(date)).toBe(true);
  const before = JSON.stringify(date);
  date.add(1, "month");
  date.set("year", 1400);
  date.startOf("year");
  date.locale("fa");
  date.tz("Asia/Tehran");
  expect(JSON.stringify(date)).toBe(before);
  expect(date.format(FORMAT)).toBe("1405-12-18 10:20");
});

test("dayjs(date) and clone() keep the calendar", () => {
  const date = persian("2027-03-09T10:20");
  expect(dayjs(date).format(FORMAT)).toBe("1405-12-18 10:20");
  expect(date.clone().format(FORMAT)).toBe("1405-12-18 10:20");
});

describe("time zones", () => {
  test("the native day is the day in the zone, not in the process", () => {
    // 20:45 UTC on 20 March 2024 is 00:15 on 21 March in Tehran (2 Farvardin).
    const instant = dayjs.utc("2024-03-20T20:45");
    expect(instant.toCalendarSystem("persian").format(FORMAT)).toBe("1403-01-01 20:45");
    expect(instant.tz("Asia/Tehran").toCalendarSystem("persian").format(FORMAT)).toBe("1403-01-02 00:15");
  });

  test("utc(), tz(), local() and utcOffset() keep the calendar and the instant", () => {
    const date = dayjs.utc("2024-03-20T20:45").toCalendarSystem("persian");
    expect(date.tz("Asia/Tehran").format(FORMAT)).toBe("1403-01-02 00:15");
    expect(date.utcOffset(210).format(FORMAT)).toBe("1403-01-02 00:15");
    [date.tz("Asia/Tehran"), date.local(), date.utcOffset(210), date.tz("Asia/Tehran").utc()].forEach((other) => {
      expect(other.$C).toBe("persian");
      expect(other.valueOf()).toBe(date.valueOf());
    });
    expect(date.utcOffset()).toBe(0);
  });

  test("arithmetic across a DST change keeps the wall clock and updates the offset", () => {
    // Paris moves from +01:00 to +02:00 on 28 March 2027.
    const date = dayjs.tz("2027-03-09 10:00", "Europe/Paris").toCalendarSystem("islamic");
    const next = date.add(1, "month");
    expect(next.format(`${FORMAT} Z`)).toBe("1448-11-01 10:00 +02:00");
    expect(next.toISOString()).toBe("2027-04-08T08:00:00.000Z");
    expect(date.endOf("month").toISOString()).toBe("2027-04-07T21:59:59.999Z");
    expect(date.add(30 * 24, "hour").format(`${FORMAT} Z`)).toBe("1448-11-01 11:00 +02:00");
  });
});

describe("setters follow Day.js", () => {
  test("date() is the day of the month and day() the day of the week", () => {
    const date = islamic("2027-03-09T10:20"); // a Tuesday, 1 Shawwal 1448
    expect(date.date(15).format(FORMAT)).toBe("1448-10-15 10:20");
    expect(date.day()).toBe(2);
    expect(gregorian(date.day(5))).toBe("2027-03-12 10:20");
  });

  test("month() and year() clamp the day, overflow and accept short units", () => {
    const date = persian("2026-09-22"); // 31 Shahrivar 1405
    expect(date.month(6).format("YYYY-MM-DD")).toBe("1405-07-30");
    expect(date.month(12).format("YYYY-MM-DD")).toBe("1406-01-31");
    expect(date.set("M", 0).format("YYYY-MM-DD")).toBe("1405-01-31");
    // 30 Esfand 1403, a leap year
    expect(persian("2025-03-20").set("y", 1404).format("YYYY-MM-DD")).toBe("1404-12-29");
    expect(date.hour(25).format(FORMAT)).toBe("1405-07-01 01:00");
  });
});

describe("week, quarter and durations", () => {
  test("week boundaries use the week start of the locale", () => {
    const date = persian("2027-03-09T10:20").locale("fa"); // starts on Saturday
    expect(gregorian(date.startOf("week"))).toBe("2027-03-06 00:00");
    expect(gregorian(date.endOf("week"))).toBe("2027-03-12 23:59");
    expect(gregorian(persian("2027-03-09").startOf("week"))).toBe("2027-03-07 00:00");
  });

  test("units of other plugins work on native months", () => {
    const date = persian("2026-08-01T10:20"); // 10 Mordad 1405
    expect(date.startOf("quarter").format(FORMAT)).toBe("1405-04-01 00:00");
    expect(date.add(1, "quarter").format(FORMAT)).toBe("1405-08-10 10:20");
    expect(date.add(dayjs.duration({ days: 23, hours: 2 })).format(FORMAT)).toBe("1405-06-02 12:20");
  });
});

describe("diff", () => {
  test("counts native months and years", () => {
    const nowruz = persian("2024-03-20");
    expect(persian("2025-03-21").diff(nowruz, "year")).toBe(1);
    expect(persian("2025-03-20").diff(nowruz, "year")).toBe(0);
    expect(persian("2025-03-21").diff(nowruz, "month")).toBe(12);
    expect(nowruz.diff(persian("2025-03-21"), "month")).toBe(-12);
    expect(islamic("2027-03-09").diff(islamic("2027-02-08"), "month", true)).toBe(1);
  });

  test("accepts dates in any calendar", () => {
    expect(persian("2025-03-21").diff(dayjs("2024-03-20"), "month")).toBe(12);
    expect(persian("2025-03-21").diff(islamic("2024-03-20"), "day")).toBe(366);
  });

  test("agrees with add() in years of 12 and 13 months", () => {
    ["hebrew", "ethiopian"].forEach((calendar) => {
      const date = dayjs("2023-10-01").toCalendarSystem(calendar);
      for (let n = -40; n <= 40; n += 1) {
        expect([calendar, n, date.add(n, "month").diff(date, "month")]).toEqual([calendar, n, n]);
      }
      expect(date.add(1, "year").diff(date, "year")).toBe(1);
    });
  });
});

test("relative time", () => {
  expect(persian("2027-03-09").from(persian("2027-05-09"))).toBe("2 months ago");
  expect(persian("2027-03-09").to(dayjs("2029-03-09"))).toBe("in 2 years");
});

describe("years with 13 months", () => {
  const names = (calendar, text) => dayjs(text).toCalendarSystem(calendar).format("D MMMM YYYY");

  test("Hebrew leap years have Adar I and Adar II", () => {
    expect(names("hebrew", "2024-02-15")).toBe("6 Adar I 5784");
    expect(names("hebrew", "2024-03-15")).toBe("5 Adar II 5784");
    expect(names("hebrew", "2023-03-15")).toBe("22 Adar 5783");
  });

  test("the Hebrew year starts with Tishri", () => {
    const date = dayjs("2024-03-15").toCalendarSystem("hebrew");
    expect(gregorian(date.startOf("year"))).toBe("2023-09-16 00:00");
    expect(gregorian(date.endOf("year"))).toBe("2024-10-02 23:59");
  });

  test("Pagumen is the 13th Ethiopian month, whatever the registered name", () => {
    expect(names("ethiopian", "2023-09-11")).toBe("6 Pagumen 2015");
    const date = dayjs("2023-09-11").toCalendarSystem("ethiopian");
    expect(gregorian(date.startOf("month"))).toBe("2023-09-06 00:00");
    expect(gregorian(date.endOf("year"))).toBe("2023-09-11 23:59");
  });
});

test("an invalid date stays invalid", () => {
  const date = persian("nonsense");
  expect(date.isValid()).toBe(false);
  expect(date.add(1, "month").isValid()).toBe(false);
  expect(date.add(1, "day").startOf("month").isValid()).toBe(false);
  expect(date.format()).toBe("Invalid Date");
  expect(persian("2027-03-09").add(NaN, "month").isValid()).toBe(false);
  expect(persian("2027-03-09").add(Infinity, "month").isValid()).toBe(false);
});

test("a custom calendar needs only the two conversions and month names", () => {
  class HoloceneCalendarSystem extends CalendarSystemBase {
    convertFromGregorian(date) {
      return { year: date.getFullYear() + 10000, month: date.getMonth(), day: date.getDate() };
    }

    convertToGregorian(year, month, day) {
      return { year: year - 10000, month, day };
    }

    monthNames(locale = "en") {
      return [...Array(12).keys()].map((m) => new Date(2023, m, 1).toLocaleString(locale, { month: "long" }));
    }
  }
  dayjs.registerCalendarSystem("holocene", new HoloceneCalendarSystem());
  const date = dayjs("2028-01-31").toCalendarSystem("holocene");
  expect(date.add(1, "month").format("D MMMM YYYY")).toBe("29 February 12028");
  expect(date.endOf("year").format("D MMMM YYYY")).toBe("31 December 12028");
});
