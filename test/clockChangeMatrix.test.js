/**
 * @jest-environment ./test/support/timeZoneEnvironment.js
 *
 * Objects of the timezone plugin near clock changes, for zones of the process and
 * of the object. All expected values come from ICU, and no case is skipped.
 *
 * Runs on a sample by default. CI runs everything, one zone of the process at a
 * time: `MATRIX_EVERY=1 MATRIX_ZONE=Europe/London npm run test:matrix`
 */
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import calendarSystems from "../src/index";
import HijriCalendarSystem from "../src/calendarSystems/HijriCalendarSystem";
import PersianCalendarSystem from "../src/calendarSystems/PersianCalendarSystem";

const {
  CALENDARS,
  PROCESS_ZONES,
  TARGET_ZONES,
  TWINS,
  MISREAD,
  checkClockChanges,
} = require("../scripts/icu-crosscheck/checks");

/* global setTimeZone */

const every = Number(process.env.MATRIX_EVERY || 397);
const processZones = process.env.MATRIX_ZONE
  ? [process.env.MATRIX_ZONE]
  : PROCESS_ZONES;

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem("persian", new PersianCalendarSystem());
dayjs.registerCalendarSystem("islamic", new HijriCalendarSystem());

const cases = ["persian", "islamic"].flatMap((name) =>
  processZones.flatMap((processZone) =>
    TARGET_ZONES.map((zone) => [name, processZone, zone]),
  ),
);

test.each(cases)(
  "%s, process in %s, object in %s",
  (name, processZone, zone) => {
    setTimeZone(processZone);
    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(processZone);
    const calendar = CALENDARS.find((one) => one.name === name);
    const rows = checkClockChanges(dayjs, calendar, processZone, zone, {
      every,
    });
    expect(Object.keys(rows).length).toBeGreaterThan(25);
    const mismatches = Object.entries(rows)
      .filter(([, row]) => row.mismatches)
      .map(
        ([check, row]) =>
          `${check}: ${row.mismatches} of ${row.checked}, e.g. ${row.examples[0]}`,
      );
    expect(mismatches).toEqual([]);
    // Objects that Day.js itself made wrong: known, explained in checks.js, and few.
    const count = (check) => (rows[check] ? rows[check].checked : 0);
    expect(count(MISREAD)).toBeLessThanOrEqual(2);
    expect(count(TWINS)).toBeLessThanOrEqual(3 + 0.02 * count("format()"));
  },
  1800000,
);
