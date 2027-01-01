/**
 * Calendars with fixed rules. `icuCrosscheck.test.js` compares every day of centuries
 * with ICU; this file has far dates, names and what each calendar promises.
 */
import dayjs from "dayjs";
import calendarSystems from "../src/index";
import BuddhistCalendarSystem from "../src/calendarSystems/BuddhistCalendarSystem";
import CopticCalendarSystem from "../src/calendarSystems/CopticCalendarSystem";
import EthiopianAmeteAlemCalendarSystem from "../src/calendarSystems/EthiopianAmeteAlemCalendarSystem";
import IslamicCivilCalendarSystem from "../src/calendarSystems/IslamicCivilCalendarSystem";
import IslamicTabularCalendarSystem from "../src/calendarSystems/IslamicTabularCalendarSystem";
import JapaneseCalendarSystem from "../src/calendarSystems/JapaneseCalendarSystem";
import RocCalendarSystem from "../src/calendarSystems/RocCalendarSystem";

const SYSTEMS = {
  buddhist: new BuddhistCalendarSystem(),
  coptic: new CopticCalendarSystem(),
  ethioaa: new EthiopianAmeteAlemCalendarSystem(),
  "islamic-civil": new IslamicCivilCalendarSystem(),
  "islamic-tbla": new IslamicTabularCalendarSystem(),
  japanese: new JapaneseCalendarSystem(),
  roc: new RocCalendarSystem(),
};
dayjs.extend(calendarSystems);
Object.entries(SYSTEMS).forEach(([id, system]) =>
  dayjs.registerCalendarSystem(id, system),
);

const DAY = 86400000;
const parts = (formatter, time) =>
  Object.fromEntries(
    formatter.formatToParts(time).map(({ type, value }) => [type, value]),
  );
const formatterOf = (id, options) =>
  new Intl.DateTimeFormat(`en-u-ca-${id}`, { timeZone: "UTC", ...options });

// The day from which to compare. Before 15 October 1582, ICU writes Buddhist dates in
// the months of the Julian calendar. The library stays with the Gregorian ones.
const START = { buddhist: Date.UTC(1582, 9, 15) / DAY };

describe.each([
  "buddhist",
  "coptic",
  "ethioaa",
  "islamic-civil",
  "islamic-tbla",
])("%s", (id) => {
  test("equals ICU until 4000, from 700 or 1582, in both directions", () => {
    const formatter = formatterOf(id, {
      year: "numeric",
      month: "numeric",
      day: "numeric",
    });
    const wrong = [];
    for (let n = START[id] ?? -463000; n < 741000; n += 41) {
      const icu = parts(formatter, n * DAY);
      const date = new Date(n * DAY);
      const local = new Date(
        date.getUTCFullYear(),
        date.getUTCMonth(),
        date.getUTCDate(),
      );
      const { year, month, day } = SYSTEMS[id].convertFromGregorian(local);
      if (
        `${year}/${month + 1}/${day}` !== `${icu.year}/${icu.month}/${icu.day}`
      ) {
        wrong.push(n);
      }
      const back = SYSTEMS[id].convertToGregorian(year, month, day);
      if (Date.UTC(back.year, back.month, back.day) !== n * DAY) wrong.push(n);
    }
    expect(wrong).toEqual([]);
  });
});

describe.each(Object.entries(SYSTEMS))("%s", (id, system) => {
  test("the English names that replace missing ones are those of Intl", () => {
    expect(system.englishNames).toEqual(system.monthNames("en"));
  });

  test("format() writes the month of Intl", () => {
    const formatter = formatterOf(id, { month: "long" });
    for (let month = 0; month < 14; month += 1) {
      const time = Date.UTC(2023, month, 20);
      expect(
        dayjs(new Date(2023, month, 20))
          .toCalendarSystem(id)
          .format("MMMM"),
      ).toBe(formatter.format(time));
    }
  });
});

test("the year of the Japanese calendar is Gregorian, so arithmetic crosses eras", () => {
  // Reiwa started on 1 May 2019.
  const date = dayjs("2019-04-30").toCalendarSystem("japanese");
  expect(date.year()).toBe(2019);
  expect(date.add(1, "day").format("YYYY-MM-DD")).toBe("2019-05-01");
  expect(date.endOf("year").diff(date, "month")).toBe(8);
});

test("years of the Republic of China go on before 1912", () => {
  const year = (text) => dayjs(text).toCalendarSystem("roc").year();
  expect([year("1912-01-01"), year("1911-12-31"), year("1910-06-01")]).toEqual([
    1, 0, -1,
  ]);
});
