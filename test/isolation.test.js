/**
 * Using the plugin must not change any Day.js object that did not ask for a
 * calendar, and no caller can change what another caller gets.
 */
import HijriCalendarSystem from "../src/calendarSystems/HijriCalendarSystem";
import PersianCalendarSystem from "../src/calendarSystems/PersianCalendarSystem";
import HebrewCalendarSystem from "../src/calendarSystems/HebrewCalendarSystem";
import AmazighCalendarSystem from "../src/calendarSystems/AmazighCalendarSystem";

const LOCALES = ["en", "fa", "ar", "he", "fr"];

/** A fresh copy of Day.js, as a separate process would have. */
const freshDayjs = (...setups) => {
  let dayjs;
  jest.isolateModules(() => {
    dayjs = require("dayjs");
    LOCALES.filter((l) => l !== "en").forEach((l) => require(`dayjs/locale/${l}`));
    dayjs.locale("en");
    setups.forEach((setup) => setup(dayjs));
  });
  return dayjs;
};
const withZones = (dayjs) => {
  dayjs.extend(require("dayjs/plugin/utc"));
  dayjs.extend(require("dayjs/plugin/timezone"));
};
const withCalendars = (dayjs) => {
  // Day.js marks a plugin function as installed, whatever the copy it was installed
  // in. A new function per copy avoids that.
  const plugin = require("../src/index").default;
  dayjs.extend((...args) => plugin(...args));
  dayjs.registerCalendarSystem("persian", new PersianCalendarSystem());
  dayjs.registerCalendarSystem("islamic", new HijriCalendarSystem());
  dayjs.registerCalendarSystem("hebrew", new HebrewCalendarSystem());
  dayjs.registerCalendarSystem("amazigh", new AmazighCalendarSystem());
};
const useEveryCalendar = (dayjs) =>
  ["persian", "islamic", "hebrew", "amazigh"].forEach((calendar) =>
    LOCALES.forEach((locale) =>
      dayjs("2027-03-09")
        .toCalendarSystem(calendar)
        .locale(locale)
        .add(1, "month")
        .startOf("year")
        .format("dddd D MMMM YYYY")
    )
  );

/** What a caller that knows nothing about calendars gets. */
const ordinaryResults = (dayjs) => {
  const results = [];
  ["2027-03-09T10:20:30.400", "2024-02-29T00:00", "2026-12-31T23:59:59.999", "nonsense"].forEach((text) => {
    const dates = [dayjs(text), dayjs.utc(text)];
    if (text !== "nonsense") {
      dates.push(
        dayjs.tz(text, "Asia/Tehran"),
        dayjs.tz(text, "America/New_York"),
        dayjs(text).tz("Pacific/Auckland")
      );
    }
    dates.forEach((date) => {
      ["year", "month", "week", "day", "date", "hour", "minute", "second"].forEach((unit) => {
        results.push(
          [unit, date.startOf(unit), date.endOf(unit), date.add(5, unit), date.subtract(1, unit), date.set(unit, 3)]
            .map((d) => (d.format ? `${d.format()} ${d.valueOf()}` : d))
            .join()
        );
        results.push(date.diff(dayjs("2025-01-31"), unit, true));
      });
      LOCALES.forEach((locale) => results.push(date.locale(locale).format("dddd D MMMM MMM YYYY")));
      results.push(date.daysInMonth(), date.date(), JSON.stringify(date.clone()), Object.keys(date.clone()).join());
    });
  });
  LOCALES.forEach((locale) => {
    dayjs.locale(locale);
    results.push(dayjs("2027-03-09").format("dddd D MMMM YYYY"));
  });
  dayjs.locale("en");
  return results;
};

const describePrototype = (dayjs) => Object.getOwnPropertyDescriptors(dayjs.prototype);

describe("objects without a calendar", () => {
  const expected = ordinaryResults(freshDayjs(withZones));

  test.each([
    ["before", [withCalendars, withZones]],
    ["after", [withZones, withCalendars]],
  ])("behave as without the plugin, when it is extended %s utc and timezone", (_, setups) => {
    const dayjs = freshDayjs(...setups);
    expect(ordinaryResults(dayjs)).toEqual(expected);
    useEveryCalendar(dayjs);
    expect(ordinaryResults(dayjs)).toEqual(expected);
  });
});

test("the plugin replaces nothing on the Day.js prototype", () => {
  const dayjs = freshDayjs(withZones);
  const before = describePrototype(dayjs);
  withCalendars(dayjs);
  useEveryCalendar(dayjs);
  const { toCalendarSystem, isLeapYear, getCalendarSystem, ...rest } = describePrototype(dayjs);
  expect(rest).toEqual(before);
  Object.keys(before).forEach((name) => expect([name, rest[name].value === before[name].value]).toEqual([name, true]));
  expect(typeof toCalendarSystem.value).toBe("function");
  expect(typeof isLeapYear.value).toBe("function");
  expect(typeof getCalendarSystem.value).toBe("function");
});

test("the plugin does not replace the functions of the Day.js factory", () => {
  const dayjs = freshDayjs(withZones);
  const before = { ...dayjs };
  withCalendars(dayjs);
  Object.keys(before).forEach((name) => expect([name, dayjs[name] === before[name]]).toEqual([name, true]));
});

test("a Gregorian object keeps its month names when another one gets a calendar", () => {
  const dayjs = freshDayjs(withCalendars);
  const date = dayjs("2027-03-09").locale("fa");
  expect(date.format("D MMMM YYYY")).toBe("9 مارس 2027");
  dayjs("2027-03-09").toCalendarSystem("persian").locale("fa");
  expect(date.format("D MMMM YYYY")).toBe("9 مارس 2027");
});

test("locales are never changed", () => {
  const dayjs = freshDayjs(withZones, withCalendars);
  const before = JSON.stringify(dayjs.Ls);
  useEveryCalendar(dayjs);
  LOCALES.forEach((locale) => dayjs.locale(locale));
  expect(JSON.stringify(dayjs.Ls)).toBe(before);
});

describe("no default calendar", () => {
  const dayjs = freshDayjs(withCalendars);

  test("one caller cannot set a calendar for the others", () => {
    expect(() => dayjs.toCalendarSystem("persian")).toThrow(/no default calendar/);
    expect(() => dayjs.toCalendarSystem.setDefault("persian")).toThrow(/no default calendar/);
    expect(dayjs("2027-03-09").format("YYYY-MM-DD")).toBe("2027-03-09");
  });

  test("toCalendarSystem() without a name is Gregorian", () => {
    const date = dayjs("2027-03-09").toCalendarSystem("persian");
    expect(date.toCalendarSystem().format("YYYY-MM-DD")).toBe("2027-03-09");
  });

  test("interleaved callers keep their own calendar", async () => {
    const request = async (calendar, locale) => {
      const seen = [];
      for (let i = 0; i < 20; i += 1) {
        const date = dayjs("2027-03-09").toCalendarSystem(calendar).locale(locale);
        await Promise.resolve();
        seen.push(date.startOf("month").format("D MMMM YYYY"));
      }
      return new Set(seen);
    };
    const [persian, islamic, gregorian] = await Promise.all([
      request("persian", "fa"),
      request("islamic", "ar"),
      request("gregory", "fa"),
    ]);
    expect([...persian]).toEqual(["1 اسفند 1405"]);
    expect([...islamic]).toEqual(["1 شوال 1448"]);
    expect([...gregorian]).toEqual(["1 مارس 2027"]);
  });
});

test("copies of Day.js do not share calendar systems", () => {
  const one = freshDayjs(withCalendars);
  const other = freshDayjs((dayjs) => dayjs.extend(require("../src/index").default));
  expect(one("2027-03-09").toCalendarSystem("persian").year()).toBe(1405);
  expect(() => other("2027-03-09").toCalendarSystem("persian")).toThrow(/not registered/);
});
