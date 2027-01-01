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

const { PROCESS_ZONES, TARGET_ZONES } = require("../scripts/icu-crosscheck/checks");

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
      const native = date.toCalendarSystem("persian");
      // Day.js itself can show another hour near a clock change of the process.
      expect([zone, text, native.format("HH:mm")]).toEqual([zone, text, date.format("HH:mm")]);
      expect([zone, text, native.add(0, "hour").format("HH:mm")]).toEqual([zone, text, "12:00"]);
      expect([zone, dayIn(zone, native.endOf("day"))]).toEqual([zone, text.slice(0, 10)]);
    });
  });
});

test("dayjs.tz(): a day that ends at 23:00 in the zone", () => {
  setTimeZone("UTC");
  const end = dayjs.tz("1977-03-21T12:00", "Asia/Tehran").toCalendarSystem("persian").endOf("day");
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran" }).format(end.toDate());
  expect(day).toBe("1977-03-21");
});

describe("dayjs.tz() to the millisecond", () => {
  const iso = (date) => date.toDate().toISOString();
  const tehran = (text) => dayjs.tz(text, "Asia/Tehran").toCalendarSystem("persian");

  test.each(["UTC", "Asia/Tehran", "Pacific/Auckland", "Europe/London"])("the process is in %s", (zone) => {
    setTimeZone(zone);
    // Before 1970, Day.js reads the milliseconds of a text one second late.
    const date = tehran("1965-06-10T12:00:00"); // 20 Khordad 1344
    expect(iso(date.endOf("month"))).toBe("1965-06-21T20:29:59.999Z");
    expect(iso(date.endOf("day"))).toBe("1965-06-10T20:29:59.999Z");
    expect(iso(date.startOf("month"))).toBe("1965-05-21T20:30:00.000Z");
    [0, 1, 500, 999].forEach((ms) => {
      const end = `.${String(ms).padStart(3, "0")}Z`;
      const exact = date.add(ms, "millisecond");
      expect(iso(exact)).toBe(`1965-06-10T08:30:00${end}`);
      expect(iso(date.set("millisecond", ms))).toBe(`1965-06-10T08:30:00${end}`);
      expect(iso(exact.add(1, "month"))).toBe(`1965-07-11T08:30:00${end}`);
      expect(iso(exact.subtract(1, "day"))).toBe(`1965-06-09T08:30:00${end}`);
      expect(iso(exact.set("date", 1))).toBe(`1965-05-22T08:30:00${end}`);
      expect(iso(exact.set("hour", 13))).toBe(`1965-06-10T09:30:00${end}`);
      expect(exact.format("YYYY-MM-DD HH:mm:ss.SSS")).toBe(`1344-03-20 12:00:00${end.slice(0, -1)}`);
    });
  });

  test("the result does not depend on the clock changes of the process", () => {
    // London is at UTC in winter, which Day.js takes for an unknown offset.
    setTimeZone("Europe/London");
    const date = dayjs.tz("2013-03-31T00:00:00", "Pacific/Auckland").toCalendarSystem("persian");
    expect(iso(date.set("hour", 13))).toBe("2013-03-31T00:00:00.000Z");
    expect(iso(date.add(13, "hour"))).toBe("2013-03-31T00:00:00.000Z");
    setTimeZone("Pacific/Auckland");
    const autumn = dayjs.tz("1974-11-21T23:30:00", "Asia/Tehran").toCalendarSystem("persian");
    expect(iso(autumn.subtract(1501, "hour"))).toBe("1974-09-20T07:00:00.000Z");
  });

  test("of two equal times the first is taken, and smaller units keep the second", () => {
    setTimeZone("UTC");
    const first = dayjs.tz("2025-11-02T12:00:00", "America/New_York").toCalendarSystem("persian").set("hour", 1);
    expect(iso(first)).toBe("2025-11-02T05:00:00.000Z");
    const second = first.add(1, "hour");
    expect(second.format("HH:mm Z")).toBe("01:00 -05:00");
    expect(iso(second.set("minute", 30))).toBe("2025-11-02T06:30:00.000Z");
    expect(iso(second.endOf("hour"))).toBe("2025-11-02T06:59:59.999Z");
  });
});

describe("the instant of an object in a named zone", () => {
  const persian = (date) => date.toCalendarSystem("persian");
  const view = (date) => `${date.toISOString()} ${date.format("YYYY-MM-DD HH:mm:ss Z")}`;

  const time = "HH:mm:ss.SSS";
  const same = (date) => {
    expect(persian(date).format(time)).toBe(date.format(time));
    expect(persian(date).valueOf()).toBe(date.valueOf());
  };

  test("does not depend on a clock change of the process at that moment", () => {
    setTimeZone("Europe/London");
    const instant = "2023-10-29T01:00:00.000Z";
    const expected = `${instant} 1402-08-07 01:00:00 +00:00`;
    expect(view(persian(dayjs(instant)).tz("UTC"))).toBe(expected);
    // Day.js shows the right time here, and can report an instant an hour later.
    const date = dayjs(instant).tz("UTC");
    expect(persian(date).format("YYYY-MM-DD HH:mm:ss")).toBe("1402-08-07 01:00:00");
    same(date);
    expect(view(persian(date).add(0, "hour"))).toBe(expected);
    expect(persian(date).add(1, "hour").toISOString()).toBe("2023-10-29T02:00:00.000Z");
    // London skips 01:15 on this day, so that Day.js alone shows 02:15 in Tehran.
    same(dayjs("2024-03-30T21:45Z").tz("Asia/Tehran"));
    expect(view(persian(dayjs("2024-03-30T21:45Z")).tz("Asia/Tehran")))
      .toBe("2024-03-30T21:45:00.000Z 1403-01-12 01:15:00 +03:30");
  });

  test.each(["UTC", "Europe/London", "Asia/Tehran"])("counts the seconds of old offsets, process in %s", (zone) => {
    setTimeZone(zone);
    const instant = "1905-06-01T00:00:00.000Z";
    const day = `1284-03-${new Intl.DateTimeFormat("en-u-ca-persian", { day: "2-digit", timeZone: "UTC" }).format(new Date(instant))}`;
    [["Asia/Tehran", "03:25:44"], ["Asia/Riyadh", "03:06:52"], ["Europe/Paris", "00:09:21"]].forEach(([target, time]) => {
      [dayjs(instant).tz(target), dayjs.tz(`1905-06-01 ${time}`, target)].forEach((date) => {
        // Of `dayjs.tz()` in Paris, Day.js shows another time: it takes 9.35 minutes for hours.
        same(date);
        const exact = persian(date).add(0, "second");
        expect(exact.format("YYYY-MM-DD HH:mm:ss")).toBe(`${day} ${time}`);
        expect(exact.toISOString()).toBe(instant);
      });
    });
  });

  test("is found when the process skips half an hour", () => {
    setTimeZone("Australia/Lord_Howe"); // from 00:00 to 00:30 on this day
    const date = persian(dayjs("1981-03-01T00:00Z").tz("UTC"));
    expect(date.add(1, "hour").toISOString()).toBe("1981-03-01T01:00:00.000Z");
  });

  test("shows the time that Day.js shows after its own arithmetic", () => {
    ["UTC", "Europe/London", "America/New_York"].forEach((zone) => {
      setTimeZone(zone);
      [dayjs.tz("2025-01-10T12:00", "America/New_York"), dayjs("2025-01-10T17:00Z").tz("America/New_York")].forEach((start) => {
        // Day.js shows 12:00 -05:00 here, although New York is at -04:00 by then.
        const date = start.add(5, "month");
        same(date);
        const native = persian(date);
        expect(native.format("HH:mm")).toBe("12:00");
        // Arithmetic on the calendar starts from the time shown, with the right offset.
        expect(native.add(1, "day").format("HH:mm Z")).toBe("12:00 -04:00");
        expect(native.startOf("hour").format("HH:mm Z")).toBe("12:00 -04:00");
        expect(native.set("minute", 30).format("HH:mm Z")).toBe("12:30 -04:00");
        // Hours and shorter units are added to `valueOf()`, which is that of Day.js.
        expect(native.add(1, "hour").valueOf()).toBe(date.valueOf() + 3600000);
        if (zone === "UTC") {
          expect(date.add(1, "hour").format("HH:mm Z")).toBe("13:00 -05:00"); // the same instant
          expect(native.add(1, "hour").format("HH:mm Z")).toBe("14:00 -04:00");
        }
        expect(native.diff(date, "month", true)).toBe(0);
      });
    });
  });

  test("a zone at UTC in winter, moved to summer by Day.js", () => {
    ["UTC", "Europe/London", "Asia/Tehran"].forEach((zone) => {
      setTimeZone(zone);
      const date = dayjs("2025-01-10T12:00Z").tz("Europe/London").add(5, "month");
      same(date);
      expect(persian(date).add(1, "day").format("HH:mm Z")).toBe("12:00 +01:00");
    });
  });

  test("survives the way back to Day.js and to other offsets", () => {
    PROCESS_ZONES.forEach((zone) => {
      setTimeZone(zone);
      ["2023-10-29T01:00:00.000Z", "2024-03-30T21:45:00.000Z", "2024-03-31T01:30:00.000Z", "1905-06-01T00:00:00.000Z"].forEach((instant) => {
        TARGET_ZONES.forEach((target) => {
          const date = persian(dayjs(instant)).tz(target);
          const label = `${zone} ${target}`;
          const same = (name, other) => expect([label, name, other.toISOString()]).toEqual([label, name, instant]);
          same("gregory", date.toCalendarSystem("gregory"));
          same("gregory and back", persian(date.toCalendarSystem("gregory")));
          same("hijri", date.toCalendarSystem("hijri"));
          same("utc", date.utc());
          same("local", date.local());
          same("utcOffset", date.utcOffset(180));
          same("other zone", date.tz("America/New_York").tz(target));
          const fields = "YYYY-MM-DD HH:mm:ss";
          expect([label, date.tz("Asia/Tokyo", true).format(fields)]).toEqual([label, date.format(fields)]);
          same("clone", date.clone().locale("en"));
          expect([label, persian(dayjs(instant)).utcOffset(180).format()]).toEqual([label, date.utcOffset(180).format()]);
        });
      });
    });
  });
});

describe("a clock change of 30 minutes, on Lord Howe Island", () => {
  // 2023-04-02: 02:00 +11:00 becomes 01:30 +10:30. 2023-10-01: 02:00 +10:30 becomes 02:30 +11:00.
  const cases = [
    ["2023-04-01T15:15:00.000Z", "01:45 +10:30", "01:00 +11:00", "01:59 +10:30", "01:10 +11:00"],
    ["2023-04-01T14:45:00.000Z", "01:45 +11:00", "01:00 +11:00", "01:59 +11:00", "01:10 +11:00"],
    ["2023-09-30T15:45:00.000Z", "02:45 +11:00", "02:30 +11:00", "02:59 +11:00", "02:40 +11:00"],
  ];
  const clock = (date) => date.format("HH:mm Z");

  test.each(cases)("%s, %s: startOf, endOf and set", (instant, now, start, end, minute) => {
    ["UTC", "Australia/Lord_Howe"].forEach((zone) => {
      setTimeZone(zone);
      const date = dayjs(instant).toCalendarSystem("persian").tz("Australia/Lord_Howe");
      expect([date, date.startOf("hour"), date.endOf("hour"), date.set("minute", 10)].map(clock))
        .toEqual([now, start, end, minute]);
    });
    // Also without a named zone, in a process that runs there.
    const local = dayjs(instant).toCalendarSystem("persian");
    expect([local, local.startOf("hour"), local.set("minute", 10)].map(clock)).toEqual([now, start, minute]);
  });
});
