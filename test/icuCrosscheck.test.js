/**
 * The library must equal ICU. Every expected value is read from `Intl` at run
 * time. The zone is the zone of the process: CI runs this file in several.
 *
 *   npm run test:icu
 */
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import calendarSystems from "../src/index";
import HijriCalendarSystem from "../src/calendarSystems/HijriCalendarSystem";
import PersianCalendarSystem from "../src/calendarSystems/PersianCalendarSystem";
import HebrewCalendarSystem from "../src/calendarSystems/HebrewCalendarSystem";
import EthiopianCalendarSystem from "../src/calendarSystems/EthiopianCalendarSystem";
import IndianCalendarSystem from "../src/calendarSystems/IndianCalendarSystem";
import BuddhistCalendarSystem from "../src/calendarSystems/BuddhistCalendarSystem";
import RocCalendarSystem from "../src/calendarSystems/RocCalendarSystem";
import JapaneseCalendarSystem from "../src/calendarSystems/JapaneseCalendarSystem";
import CopticCalendarSystem from "../src/calendarSystems/CopticCalendarSystem";
import EthiopianAmeteAlemCalendarSystem from "../src/calendarSystems/EthiopianAmeteAlemCalendarSystem";
import IslamicCivilCalendarSystem from "../src/calendarSystems/IslamicCivilCalendarSystem";
import IslamicTabularCalendarSystem from "../src/calendarSystems/IslamicTabularCalendarSystem";
import ChineseCalendarSystem from "../src/calendarSystems/ChineseCalendarSystem";
import DangiCalendarSystem from "../src/calendarSystems/DangiCalendarSystem";

const { hasCalendar, icuMonths } = require("../scripts/icu-crosscheck/oracle");
const checks = require("../scripts/icu-crosscheck/checks");

const SYSTEMS = {
  "islamic-umalqura": new HijriCalendarSystem(),
  persian: new PersianCalendarSystem(),
  hebrew: new HebrewCalendarSystem(),
  ethiopic: new EthiopianCalendarSystem(),
  indian: new IndianCalendarSystem(),
  buddhist: new BuddhistCalendarSystem(),
  roc: new RocCalendarSystem(),
  japanese: new JapaneseCalendarSystem(),
  coptic: new CopticCalendarSystem(),
  ethioaa: new EthiopianAmeteAlemCalendarSystem(),
  "islamic-civil": new IslamicCivilCalendarSystem(),
  "islamic-tbla": new IslamicTabularCalendarSystem(),
  // test/chineseOfficial.test.js has the months in which ICU is wrong.
  chinese: new ChineseCalendarSystem("en", { useIcuMonths: true }),
  dangi: new DangiCalendarSystem(),
};

/** `{ "islamic-umalqura: daysInMonth": "3 of 4331, e.g. …" }`; empty when all agree. */
const mismatches = (rows) =>
  Object.fromEntries(
    Object.entries(rows)
      .filter(([, row]) => row.mismatches > 0)
      .map(([name, row]) => [
        name,
        `${row.mismatches} of ${row.checked}, e.g. ${row.examples.join("; ")}`,
      ])
  );

beforeAll(() => {
  dayjs.extend(utc);
  dayjs.extend(timezone);
  dayjs.extend(calendarSystems);
  checks.CALENDARS.forEach(({ id, name }) => dayjs.registerCalendarSystem(name, SYSTEMS[id]));
});

// A runtime without the calendar would silently compare with Gregorian dates.
test("this runtime has the calendars that the cross-check needs", () => {
  checks.CALENDARS.forEach(({ id }) => expect([id, hasCalendar(id)]).toEqual([id, true]));
});

describe.each(checks.CALENDARS)("$id equals ICU, $from–$to", (calendar) => {
  const months = icuMonths(calendar.id, calendar.from, calendar.to);

  test("conversions, month lengths and leap years", () => {
    expect(months.length).toBeGreaterThan(2400);
    expect(mismatches(checks.checkSystem(SYSTEMS[calendar.id], calendar, months))).toEqual({});
  });

  test("dayjs.fromCalendarSystem()", () => {
    expect(mismatches(checks.checkFactory(dayjs, calendar, months))).toEqual({});
  });

  test("startOf, endOf, add, subtract, daysInMonth and format", () => {
    expect(mismatches(checks.checkInstances(dayjs, calendar, months))).toEqual({});
  });

  if (calendar.onlyLocal) return;

  test("the same in other time zones, with dayjs.tz()", () => {
    expect(mismatches(checks.checkZones(dayjs, calendar))).toEqual({});
  });

  test("dayjs.tz() to the millisecond, before and after 1970", () => {
    const rows = checks.checkZonedArithmetic(dayjs, calendar, { every: 101 });
    expect(Object.keys(rows).length).toBeGreaterThan(50);
    expect(mismatches(rows)).toEqual({});
  });
});
