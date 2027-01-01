/**
 * The library must equal ICU. Every expected value is read from `Intl` at run
 * time. The zone is the zone of the process: CI runs this file in several.
 *
 *   npm run test:icu
 */
import dayjs from "dayjs";
import calendarSystems from "../src/index";
import HijriCalendarSystem from "../src/calendarSystems/HijriCalendarSystem";
import PersianCalendarSystem from "../src/calendarSystems/PersianCalendarSystem";
import HebrewCalendarSystem from "../src/calendarSystems/HebrewCalendarSystem";
import EthiopianCalendarSystem from "../src/calendarSystems/EthiopianCalendarSystem";

const { hasCalendar, icuMonths } = require("../scripts/icu-crosscheck/oracle");
const checks = require("../scripts/icu-crosscheck/checks");

const SYSTEMS = {
  "islamic-umalqura": new HijriCalendarSystem(),
  persian: new PersianCalendarSystem(),
  hebrew: new HebrewCalendarSystem(),
  ethiopic: new EthiopianCalendarSystem(),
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

beforeAll(() => dayjs.extend(calendarSystems));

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
    dayjs.registerCalendarSystem(calendar.name, SYSTEMS[calendar.id]);
    expect(mismatches(checks.checkFactory(dayjs, calendar, months))).toEqual({});
  });
});
