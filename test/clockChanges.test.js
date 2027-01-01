/**
 * Where clocks go forward at midnight, 00:00 or 23:30 does not exist on that day.
 * Setting the date and then the time must not end on the next day.
 *
 * @jest-environment ./test/support/timeZoneEnvironment.js
 */
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import calendarSystems from "../src/index";
import HebrewCalendarSystem from "../src/calendarSystems/HebrewCalendarSystem";
import HijriCalendarSystem from "../src/calendarSystems/HijriCalendarSystem";
import PersianCalendarSystem from "../src/calendarSystems/PersianCalendarSystem";

/* global setTimeZone */

const SYSTEMS = {
  persian: new PersianCalendarSystem(),
  hijri: new HijriCalendarSystem(),
  hebrew: new HebrewCalendarSystem(),
};
const TIMES = [[0, 0, 0, 0], [23, 30, 0, 0], [23, 59, 59, 999]];
const MS_PER_DAY = 86400000;

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(calendarSystems);
Object.entries(SYSTEMS).forEach(([name, system]) => dayjs.registerCalendarSystem(name, system));

const range = (from, to) => {
  const days = [];
  for (let t = Date.UTC(...from); t < Date.UTC(...to); t += MS_PER_DAY) {
    const day = new Date(t);
    days.push([day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate()]);
  }
  return days;
};
const isMissing = (day, time) => {
  const date = new Date(...day, ...time);
  return date.getDate() !== day[2] || date.getHours() !== time[0];
};
const fields = (date) => [date.year(), date.month(), date.date()];
const nativeFields = (name, day) => {
  const { year, month, day: date } = SYSTEMS[name].convertFromGregorian(new Date(...day, 12));
  return [year, month, date];
};
const firstMonth = { persian: 0, hijri: 0, hebrew: 6 };

describe.each([
  // At least this many days since 1950 have no midnight or no 23:30.
  ["Asia/Tehran", 20],
  ["America/Sao_Paulo", 20],
  ["Pacific/Auckland", 0],
])("%s", (zone, missing) => {
  let changes;

  beforeAll(() => {
    setTimeZone(zone);
    changes = range([1950, 0, 1], [2030, 0, 1]).filter((day) => TIMES.some((time) => isMissing(day, time)));
  });

  test("the runtime has the expected clock changes", () => {
    expect(new Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(zone);
    expect(changes.length).toBeGreaterThanOrEqual(missing);
  });

  const check = (name, day, time) => {
    const plain = dayjs(new Date(...day, ...time));
    const date = plain.toCalendarSystem(name);
    const [year, month, dayOfMonth] = nativeFields(name, [plain.year(), plain.month(), plain.date()]);
    const length = SYSTEMS[name].daysInMonth(year, month);
    expect(fields(date)).toEqual([year, month, dayOfMonth]);
    expect(fields(date.startOf("year"))).toEqual([year, firstMonth[name], 1]);
    expect(fields(date.startOf("month"))).toEqual([year, month, 1]);
    expect(fields(date.startOf("day"))).toEqual([year, month, dayOfMonth]);
    expect(fields(date.endOf("month"))).toEqual([year, month, length]);
    expect(fields(date.endOf("day"))).toEqual([year, month, dayOfMonth]);
    ["day", "month", "year"].forEach((unit) => {
      const end = date.endOf(unit);
      const next = end.add(1, "millisecond");
      expect(next.valueOf()).toBe(next.startOf(unit).valueOf());
      expect(next.$d.getDate()).not.toBe(end.$d.getDate());
      expect(date.startOf(unit).valueOf()).toBeLessThanOrEqual(date.valueOf());
      expect(end.valueOf()).toBeGreaterThanOrEqual(date.valueOf());
    });
  };

  test.each(Object.keys(SYSTEMS))("%s: units start and end on the right day, 1977 and 1978", (name) => {
    range([1977, 0, 1], [1979, 0, 1]).filter((day) => day[2] % 3 === 0).forEach((day) => {
      TIMES.forEach((time) => check(name, day, time));
    });
  });

  test.each(Object.keys(SYSTEMS))("%s: also on the days of the clock changes", (name) => {
    changes.forEach((day) => TIMES.forEach((time) => check(name, day, time)));
  });

  test("a date in UTC does not depend on the clock changes of the process", () => {
    changes.forEach((day) => TIMES.forEach((time) => {
      const date = dayjs.utc(new Date(Date.UTC(...day, ...time))).toCalendarSystem("persian");
      expect(fields(date)).toEqual(nativeFields("persian", day));
      expect(fields(date.startOf("day"))).toEqual(nativeFields("persian", day));
      expect(fields(date.endOf("day"))).toEqual(nativeFields("persian", day));
    }));
  });

  test("set() and fromCalendarSystem() reach a day without a midnight", () => {
    changes.filter((day) => isMissing(day, TIMES[0])).forEach((day) => {
      const [year, month, date] = nativeFields("persian", day);
      const expected = new Date(...day).valueOf();
      expect(dayjs.fromCalendarSystem("persian", year, month + 1, date).valueOf()).toBe(expected);
      const other = date === 1 ? 2 : date - 1;
      const from = dayjs.fromCalendarSystem("persian", year, month + 1, other, 12).toCalendarSystem("persian");
      expect(from.set("date", date).startOf("day").valueOf()).toBe(expected);
    });
  });
});

test("the reported case: the Persian year 1356 in Tehran", () => {
  setTimeZone("Asia/Tehran");
  ["00:00", "23:30", "23:59:59.999"].forEach((time) => {
    const date = dayjs(`1977-06-10T${time}`).toCalendarSystem("persian");
    expect(date.startOf("year").format("YYYY-MM-DD HH:mm")).toBe("1356-01-01 00:00");
    const next = dayjs(`1978-06-10T${time}`).toCalendarSystem("persian");
    expect(next.startOf("year").format("YYYY-MM-DD HH:mm")).toBe("1357-01-01 00:00");
  });
});

test("the same with dayjs.tz(), whatever the zone of the process", () => {
  setTimeZone("UTC");
  const date = dayjs.tz("1977-06-10T23:30", "Asia/Tehran").toCalendarSystem("persian");
  expect(date.startOf("year").format("YYYY-MM-DD HH:mm")).toBe("1356-01-01 00:00");
});

test("dayjs.tz(): a clock change of the process does not move the end of a month", () => {
  setTimeZone("Pacific/Auckland");
  const dayIn = (zone, date) => new Intl.DateTimeFormat("en-CA", { timeZone: zone }).format(date.toDate());
  ["Asia/Tehran", "America/Sao_Paulo", "America/Los_Angeles", "UTC"].forEach((zone) => {
    range([2008, 0, 1], [2030, 0, 1]).filter((day) => [3, 8, 9].includes(day[1])).forEach((day) => {
      const text = `${new Date(Date.UTC(...day)).toISOString().slice(0, 10)}T12:00`;
      const date = dayjs.tz(text, zone);
      // Day.js itself can be an hour off near a clock change of the process.
      if (date.format("YYYY-MM-DDTHH:mm") !== text) return;
      const end = date.toCalendarSystem("persian").endOf("day");
      expect([zone, dayIn(zone, end)]).toEqual([zone, dayIn(zone, date)]);
    });
  });
});

test("dayjs.tz(): a day that ends at 23:00 in the zone", () => {
  setTimeZone("UTC");
  const end = dayjs.tz("1977-03-21T12:00", "Asia/Tehran").toCalendarSystem("persian").endOf("day");
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran" }).format(end.toDate());
  expect(day).toBe("1977-03-21");
});
