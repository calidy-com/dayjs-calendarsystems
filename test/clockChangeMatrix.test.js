/**
 * @jest-environment ./test/support/timeZoneEnvironment.js
 *
 * Objects of the timezone plugin near clock changes, for zones of the process and
 * of the object. All expected values come from ICU or, where the plugin must not
 * change what Day.js shows, from Day.js. No case is skipped.
 *
 * Runs on 1 of 397 instants by default. CI runs everything, one zone of the process at a
 * time: `MATRIX_ZONE=Europe/London npm run test:matrix`
 */
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import isBetween from "dayjs/plugin/isBetween";
import isSameOrAfter from "dayjs/plugin/isSameOrAfter";
import isSameOrBefore from "dayjs/plugin/isSameOrBefore";
import minMax from "dayjs/plugin/minMax";
import calendarSystems from "../src/index";
import HijriCalendarSystem from "../src/calendarSystems/HijriCalendarSystem";
import PersianCalendarSystem from "../src/calendarSystems/PersianCalendarSystem";

const {
  CALENDARS,
  PROCESS_ZONES,
  TARGET_ZONES,
  checkClockChanges,
} = require("../scripts/icu-crosscheck/checks");
const { expectedDefects } = require("../scripts/icu-crosscheck/dayjsDefects");
const { version } = require("dayjs/package.json");

/* global setTimeZone */

const every = Number(process.env.MATRIX_EVERY || 397);
const processZones = process.env.MATRIX_ZONE
  ? [process.env.MATRIX_ZONE]
  : PROCESS_ZONES;

dayjs.extend(utc);
dayjs.extend(timezone);
[isBetween, isSameOrAfter, isSameOrBefore, minMax].forEach((plugin) =>
  dayjs.extend(plugin),
);
dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem("persian", new PersianCalendarSystem());
dayjs.registerCalendarSystem("islamic", new HijriCalendarSystem());

const { MATRIX_TARGET, MATRIX_CALENDAR } = process.env;
const cases = ["persian", "islamic"]
  .flatMap((name) =>
    processZones.flatMap((processZone) =>
      TARGET_ZONES.map((zone) => [name, processZone, zone]),
    ),
  )
  .filter(
    ([name, , zone]) =>
      (!MATRIX_CALENDAR || name === MATRIX_CALENDAR) &&
      (!MATRIX_TARGET || zone === MATRIX_TARGET),
  );

test.each(cases)(
  "%s, process in %s, object in %s",
  (name, processZone, zone) => {
    setTimeZone(processZone);
    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(processZone);
    const calendar = CALENDARS.find((one) => one.name === name);
    const { rows, defects, instants } = checkClockChanges(
      dayjs,
      calendar,
      processZone,
      zone,
      { every },
    );
    expect(Object.keys(rows).length).toBeGreaterThan(60);
    const mismatches = Object.entries(rows)
      .filter(([, row]) => row.mismatches)
      .map(
        ([check, row]) =>
          `${check}: ${row.mismatches} of ${row.checked}, e.g. ${row.examples[0]}`,
      );
    expect(mismatches).toEqual([]);

    // What Day.js itself gets wrong must be exactly what the file lists.
    const expected = expectedDefects(version, processZone, zone);
    if (every === 1) {
      expect(defects).toEqual(expected);
      return;
    }
    const sample = new Set(instants.map((one) => new Date(one).toISOString()));
    ["twins", "misread"].forEach((kind) => {
      expect([kind, defects[kind]]).toEqual([
        kind,
        expected[kind].filter((one) => sample.has(one)),
      ]);
    });
  },
  3600000,
);
