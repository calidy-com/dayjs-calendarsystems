/**
 * startOf("isoWeek") and endOf("isoWeek"), a unit of a Day.js plugin. A week has the same seven
 * days on Earth in every calendar, also on Mars, where two days can have the same sol.
 */
import dayjs from "dayjs";
import isoWeek from "dayjs/plugin/isoWeek";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";
import calendarSystems from "../src/index";
import HebrewCalendarSystem from "../src/calendarSystems/HebrewCalendarSystem";
import MarsCalendarSystem from "../src/calendarSystems/MarsCalendarSystem";
import PersianCalendarSystem from "../src/calendarSystems/PersianCalendarSystem";

const FIRST = Date.UTC(2020, 0, 1);
const DAYS = 4018; // 2020 to 2030
const MS_PER_DAY = 86400000;
const MONDAY = Date.UTC(2019, 11, 30);

test("without the plugin the unit is unknown, as in Day.js", () => {
  jest.isolateModules(() => {
    const plain = require("dayjs");
    plain.extend(require("../src/index").default);
    plain.registerCalendarSystem("mars", new MarsCalendarSystem());
    const date = plain("2027-01-01T08:30");
    expect(date.startOf("isoWeek").valueOf()).toBe(date.valueOf());
    expect(date.toCalendarSystem("mars").startOf("isoWeek").valueOf()).toBe(date.valueOf());
  });
});

describe.each([
  ["mars", new MarsCalendarSystem()],
  ["persian", new PersianCalendarSystem()],
  ["hebrew", new HebrewCalendarSystem()],
])("%s", (name, system) => {
  beforeAll(() => {
    [utc, timezone, isoWeek, calendarSystems].forEach((plugin) => dayjs.extend(plugin));
    dayjs.registerCalendarSystem(name, system);
  });

  /** Days on which a unit does not start on Monday at 00:00 and end on Sunday at 23:59:59.999. */
  const wrongDays = (create) => {
    const wrong = [];
    for (let day = 0; day < DAYS; day += 1) {
      const time = FIRST + day * MS_PER_DAY;
      const monday = time - ((time - MONDAY) % (7 * MS_PER_DAY));
      const isoDay = (ms) => new Date(ms).toISOString().slice(0, 10);
      const date = create(`${isoDay(time)}T12:30:00`).toCalendarSystem(name);
      const show = (one) => one.toCalendarSystem("gregory").format("YYYY-MM-DD HH:mm:ss.SSS");
      const shown = [show(date.startOf("isoWeek")), show(date.endOf("isoWeek"))];
      const expected = [
        `${isoDay(monday)} 00:00:00.000`,
        `${isoDay(monday + 6 * MS_PER_DAY)} 23:59:59.999`,
      ];
      if (shown.join() !== expected.join()) wrong.push(isoDay(time));
    }
    return wrong;
  };

  test("every day from 2020 to 2030, in the zone of the process", () => {
    expect(wrongDays((text) => dayjs(text))).toEqual([]);
  });

  test("in UTC", () => {
    expect(wrongDays((text) => dayjs.utc(text))).toEqual([]);
  });

  test("in a named zone", () => {
    expect(wrongDays((text) => dayjs.tz(text, "Europe/Paris"))).toEqual([]);
  });

  test("with the other spellings of the unit, and the calendar is kept", () => {
    const date = dayjs("2027-01-01T08:30").toCalendarSystem(name);
    const start = date.startOf("isoWeek");
    ["isoweek", "isoWeeks"].forEach((unit) =>
      expect(date.startOf(unit).valueOf()).toBe(start.valueOf()),
    );
    expect(start.getCalendarSystem()).toBe(system);
  });
});
