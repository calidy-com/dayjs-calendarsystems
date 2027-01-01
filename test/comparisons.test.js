/**
 * @jest-environment ./test/support/timeZoneEnvironment.js
 *
 * Comparisons of objects with a calendar, in a named zone. Without a unit they
 * compare instants, whatever the calendar. Plugins that add a unit read the date,
 * so they must read the one of the calendar, in any order of the plugins.
 */
import PersianCalendarSystem from "../src/calendarSystems/PersianCalendarSystem";

/* global setTimeZone */

const PLUGINS = [
  "quarterOfYear",
  "isoWeek",
  "isoWeeksInYear",
  "isLeapYear",
  "isBetween",
  "isSameOrBefore",
  "isSameOrAfter",
  "isToday",
  "isTomorrow",
  "isYesterday",
  "minMax",
  "duration",
  "relativeTime",
];

/** A new copy of Day.js, with the time zone plugins before or after the others. */
const load = (order) => {
  let dayjs;
  jest.isolateModules(() => {
    dayjs = require("dayjs");
    const others = PLUGINS.map((name) => require(`dayjs/plugin/${name}`));
    const zones = ["utc", "timezone"].map((name) =>
      require(`dayjs/plugin/${name}`),
    );
    const calendars = require("../src/index").default;
    const plugins = {
      "zones first": [...zones, ...others, calendars],
      "zones last": [...others, ...zones, calendars],
      "calendars first": [calendars, ...others, ...zones],
    }[order];
    plugins.forEach((plugin) => dayjs.extend(plugin));
    dayjs.registerCalendarSystem("persian", new PersianCalendarSystem());
  });
  return dayjs;
};

describe.each(["zones first", "zones last", "calendars first"])(
  "%s",
  (order) => {
    const dayjs = load(order);
    const TEHRAN = "Asia/Tehran";
    const persian = (time) =>
      dayjs(time).toCalendarSystem("persian").tz(TEHRAN);
    const converted = (time) =>
      dayjs(time).tz(TEHRAN).toCalendarSystem("persian");
    const TIMES = [
      "2024-05-10T08:00:00.000Z",
      "2024-05-10T08:00:00.001Z",
      "2024-05-11T08:00:00.000Z",
      "2023-02-01T08:00:00.000Z",
    ];

    beforeAll(() => setTimeZone("Europe/London"));

    test.each([undefined, "", "millisecond", "ms", "unknown"])(
      "compares instants with the unit %p",
      (unit) => {
        [persian, converted].forEach((make) =>
          TIMES.forEach((a) =>
            TIMES.forEach((b) => {
              const [date, plain] = [make(a), dayjs(a)];
              const others = [make(b), dayjs(b), dayjs(b).tz(TEHRAN)];
              [...others, new Date(b), Date.parse(b)].forEach((other) => {
                [
                  "isSame",
                  "isBefore",
                  "isAfter",
                  "isSameOrBefore",
                  "isSameOrAfter",
                ].forEach((method) => {
                  expect([a, b, method, date[method](other, unit)]).toEqual([
                    a,
                    b,
                    method,
                    plain[method](dayjs(b), unit),
                  ]);
                });
                ["()", "[]", "[)", "(]"].forEach((ends) => {
                  expect(date.isBetween(other, TIMES[2], unit, ends)).toBe(
                    plain.isBetween(dayjs(b), TIMES[2], unit, ends),
                  );
                });
                expect(date.diff(other, unit)).toBe(plain.diff(dayjs(b), unit));
              });
              expect(dayjs.max(date, make(b)).valueOf()).toBe(
                Math.max(Date.parse(a), Date.parse(b)),
              );
              expect(dayjs.min(date, make(b)).valueOf()).toBe(
                Math.min(Date.parse(a), Date.parse(b)),
              );
            }),
          ),
        );
      },
    );

    test("no unit, or an unknown one, changes nothing", () => {
      [persian, converted].forEach((make) => {
        const date = make(TIMES[1]);
        [undefined, "millisecond", "unknown"].forEach((unit) => {
          expect(date.startOf(unit).valueOf()).toBe(date.valueOf());
          expect(date.endOf(unit).valueOf()).toBe(date.valueOf());
          expect(date.add(5, unit).valueOf()).toBe(date.valueOf() + 5);
          expect(date.subtract(5, unit).valueOf()).toBe(date.valueOf() - 5);
        });
        expect(date.set("unknown", 5).valueOf()).toBe(date.valueOf());
        expect(date.add(dayjs.duration({ hours: 2 })).valueOf()).toBe(
          date.valueOf() + 7200000,
        );
        expect(date.unix()).toBe(Math.floor(Date.parse(TIMES[1]) / 1000));
        expect(date.toDate()).toEqual(new Date(TIMES[1]));
        expect(date.toDate("s").getFullYear()).toBe(2024);
        expect(JSON.stringify(date)).toBe(`"${TIMES[1]}"`);
      });
    });

    test("quarters and ISO weeks", () => {
      [persian, converted].forEach((make) => {
        const date = make(TIMES[0]); // 21 Ordibehesht 1403, a Friday
        const show = (one) => one.format("YYYY-MM-DD HH:mm:ss.SSS Z");
        const quarter = date.startOf("quarter");
        expect(date.quarter()).toBe(1);
        expect([quarter.year(), quarter.month(), quarter.date()]).toEqual([
          1403, 0, 1,
        ]);
        expect(show(quarter)).toMatch(/ 00:00:00.000 \+03:30$/);
        expect(show(date.endOf("quarter"))).toBe(
          show(date.set("month", 2).endOf("month")),
        );
        expect(date.startOf("isoWeek").valueOf()).toBe(
          dayjs.tz("2024-05-06", TEHRAN).valueOf(),
        );
        expect(date.endOf("isoWeek").valueOf()).toBe(
          dayjs.tz("2024-05-13", TEHRAN).valueOf() - 1,
        );
        expect(date.isSame(persian("2024-05-07T08:00Z"), "isoWeek")).toBe(true);
        expect(date.isSame(persian("2024-05-05T08:00Z"), "isoWeek")).toBe(
          false,
        );
        expect(date.isSame(persian("2024-03-21T08:00Z"), "quarter")).toBe(true);
        expect(date.isSame(persian("2024-03-18T08:00Z"), "quarter")).toBe(
          false,
        );
        // ISO weeks belong to the Gregorian year.
        expect([
          date.isoWeek(),
          date.isoWeekYear(),
          date.isoWeeksInYear(),
        ]).toEqual([19, 2024, 52]);
        expect(date.isoWeek(20).valueOf()).toBe(date.add(7, "day").valueOf());
      });
    });

    test("isToday, isTomorrow and isYesterday", () => {
      const now = dayjs().toCalendarSystem("persian");
      expect([now.isToday(), now.isTomorrow(), now.isYesterday()]).toEqual([
        true,
        false,
        false,
      ]);
      expect(now.add(1, "day").isTomorrow()).toBe(true);
      expect(now.subtract(1, "day").isYesterday()).toBe(true);
    });

    test("a day that ends with an hour shown twice contains that hour", () => {
      // Tehran went from 24:00 back to 23:00 at 19:30Z.
      ["2021-09-21T19:00:00.000Z", "2021-09-21T20:00:00.000Z"].forEach(
        (instant) => {
          const date = persian(instant);
          expect(date.format("HH:mm")).toBe("23:30");
          ["hour", "day", "week", "month", "quarter", "year"].forEach(
            (unit) => {
              expect([unit, date.isSame(date, unit)]).toEqual([unit, true]);
              expect([unit, date.isBefore(date, unit)]).toEqual([unit, false]);
              expect([unit, date.isAfter(date, unit)]).toEqual([unit, false]);
            },
          );
          expect(date.endOf("day").toISOString()).toBe(
            "2021-09-21T20:29:59.999Z",
          );
        },
      );
    });
  },
);

test("the same time after utcOffset(n, true), whatever the zone of the process", () => {
  const dayjs = load("zones first");
  ["UTC", "Europe/London", "Asia/Tehran", "America/Sao_Paulo"].forEach(
    (zone) => {
      setTimeZone(zone);
      [
        dayjs.utc("2024-06-10T12:34:56.789Z"),
        dayjs.utc("2024-03-31T01:15:00Z"), // London skips this time
        dayjs("2024-06-10T12:34:56.789Z").tz("UTC"),
        dayjs("2024-06-10T12:34:56.789Z").utcOffset(90),
      ].forEach((source) => {
        [-210, 0, 60].forEach((offset) => {
          const date = source.utcOffset(offset, true);
          const native = date.toCalendarSystem("persian");
          const seen = [native, native.clone(), native.locale("en")].map(
            (one) => [one.format("HH:mm:ss.SSS"), one.valueOf()],
          );
          const expected = [date.format("HH:mm:ss.SSS"), date.valueOf()];
          expect([zone, seen]).toEqual([zone, [expected, expected, expected]]);
        });
      });
    },
  );
});
