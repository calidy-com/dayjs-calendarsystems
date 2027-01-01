/**
 * The Mars calendar against published dates.
 *
 * Reference: the 45 events in "Important dates in Martian history" of
 * https://en.wikipedia.org/wiki/Darian_calendar, with their Darian date and their Mars
 * Sol Date (Allison and McEwen, NASA Mars24). Two are left out, because the table
 * contradicts itself: the Trace Gas Orbiter repeats the Mars Sol Date of a later event,
 * and the Darian date of InSight is not the one of its Mars Julian Sol.
 */
import dayjs from "dayjs";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";
import calendarSystems from "../src/index";
import MarsCalendarSystem from "../src/calendarSystems/MarsCalendarSystem";

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(calendarSystems);
const mars = new MarsCalendarSystem();
dayjs.registerCalendarSystem("mars", mars);

// Time in UTC, Darian date, Mars Sol Date
const EVENTS = [
  ["1965-07-15T01:00:57Z", "26 Taurus 189", 32539],
  ["1969-07-31T05:19:07Z", "15 Cancer 191", 33977],
  ["1969-08-05T05:00:49Z", "20 Cancer 191", 33982],
  ["1971-11-13T18:00Z", "20 Kanya 192", 34790],
  ["1971-12-02T13:52Z", "11 Libra 192", 34809],
  ["1974-02-12T15:45Z", "12 Sagittarius 194", 35590],
  ["1974-03-12T09:11:05Z", "11 Dhanus 194", 35617],
  ["1976-07-20T11:53Z", "14 Mina 195", 36455],
  ["1976-09-03T22:58Z", "3 Mesha 195", 36500],
  ["1997-07-04T16:57Z", "26 Taurus 206", 43905],
  ["1997-09-11T01:17Z", "9 Mithuna 206", 43971],
  ["1997-09-27T10:23Z", "25 Mithuna 206", 43987],
  ["1999-09-23T09:05Z", "8 Karka 207", 44694],
  ["1999-12-03T20:15Z", "21 Simha 207", 44763],
  ["2001-10-24T02:18Z", "24 Simha 208", 45435],
  ["2003-12-25T03:00Z", "16 Tula 209", 46206],
  ["2003-12-25T03:54Z", "16 Tula 209", 46206],
  ["2004-01-04T04:35Z", "26 Tula 209", 46216],
  ["2004-01-25T05:05Z", "18 Scorpius 209", 46236],
  ["2006-03-10T21:24Z", "20 Dhanus 211", 46991],
  ["2008-05-25T23:54Z", "25 Kumbha 212", 47777],
  ["2012-08-06T05:17Z", "13 Rishabha 214", 49269],
  ["2014-09-22T02:24Z", "18 Cancer 215", 50025],
  ["2014-09-24T02:00Z", "20 Cancer 215", 50027],
  ["2021-02-18T20:55Z", "13 Sagittarius 219", 52304],
];

// Events without a time, so the table gives the Mars date for the day.
const DAYS = [
  ["1971-11-27", "6 Libra 192", 34804],
  ["1972-08-22", "16 Kumbha 193", 35065],
  ["1972-10-27", "26 Mina 193", 35130],
  ["1974-02-10", "10 Sagittarius 194", 35588],
  ["1974-03-07", "6 Dhanus 194", 35612],
  ["1974-03-09", "8 Dhanus 194", 35614],
  ["1976-06-19", "12 Pisces 195", 36425],
  ["1976-08-07", "4 Aries 195", 36473],
  ["1978-07-25", "5 Mesha 196", 37171],
  ["1980-04-11", "2 Mina 197", 37780],
  ["1980-08-17", "14 Rishabha 197", 37904],
  ["1982-11-11", "1 Leo 198", 38699],
  ["1989-01-29", "11 Vrishika 201", 40909],
  ["1989-03-27", "10 Dhanus 202", 40964],
  ["2003-12-14", "6 Tula 209", 46196],
  ["2008-10-28", "9 Rishabha 212", 47928],
  ["2010-03-22", "4 Kumbha 213", 48424],
  ["2018-06-12", "4 Cancer 217", 51348],
];

const DAY = 86400000;
const show = ({ year, month, day }) =>
  `${day} ${mars.monthNames()[month]} ${year}`;
const toMSD = (ms) => mars.julianDayToMSD(ms / DAY + 2440587.5);
const day = (ms) => {
  const date = new Date(ms);
  return new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
};
const dayNumber = ({ year, month, day: date }) =>
  new Date(0).setUTCFullYear(year, month, date) / DAY;

describe("published dates", () => {
  test.each(EVENTS)("%s is %s", (time, darian, msd) => {
    const exact = toMSD(Date.parse(time));
    expect(Math.floor(exact)).toBe(msd);
    expect(show(mars.msdToDarian(exact))).toBe(darian);
    const { year, month, day: sol } = mars.msdToDarian(exact);
    expect(mars.darianToMSD(year, month, sol)).toBe(msd);
  });

  test.each(DAYS)("%s is %s", (date, darian, msd) => {
    const native = mars.convertFromGregorian(day(Date.parse(date)));
    expect(show(native)).toBe(darian);
    expect(mars.darianToMSD(native.year, native.month, native.day)).toBe(msd);
    expect(dayjs(date).toCalendarSystem("mars").format("D MMMM YYYY")).toBe(
      darian.replace(/(\d+)$/, "0$1"),
    );
  });

  test("the example of Date::Darian::Mars, an implementation in Perl", () => {
    // 0209-23-18 is the Chronological Mars Solar Day Number 546236, 500,000 more.
    expect(mars.darianToMSD(209, 22, 18)).toBe(46236);
    expect(mars.darianToMSD(0, 0, 1)).toBe(405871 - 500000);
  });
});

test("every day from 1800 to 2200 has the sol of its noon, and every sol a day", () => {
  const wrong = [];
  const [first, last] = [-62091, 84005];
  let previous;
  let repeated = 0;
  for (let n = first; n <= last; n += 1) {
    const native = mars.convertFromGregorian(day(n * DAY));
    const sol = mars.darianToMSD(native.year, native.month, native.day);
    if (sol !== Math.floor(toMSD((n + 0.5) * DAY))) wrong.push([n, "sol"]);
    if (previous !== undefined && sol !== previous && sol !== previous + 1) {
      wrong.push([n, "gap"]);
    }
    // The first day of the sol, which is this day or the one before.
    const isRepeated = sol === previous;
    repeated += isRepeated;
    const back = mars.convertToGregorian(native.year, native.month, native.day);
    if (dayNumber(back) !== n - isRepeated) wrong.push([n, "back"]);
    previous = sol;
  }
  expect(wrong).toEqual([]);
  // One sol lasts 1.0275 days, so one day of 37 has the sol of the day before.
  expect((last - first) / repeated).toBeCloseTo(1.0274912517 / 0.0274912517, 1);
});

describe.each([
  ["local", (ms) => dayjs(day(ms)).add(20, "hour")],
  ["UTC", (ms) => dayjs.utc(ms + 72000000)],
  ["Asia/Tehran", (ms) => dayjs.utc(ms + 43200000).tz("Asia/Tehran")],
])("units, %s", (name, make) => {
  test("a month starts on day 1, ends on its last sol, and contains its dates", () => {
    // Every 5th day of 2000 to 2030
    for (let n = 10957; n < 22280; n += 5) {
      const date = make(n * DAY).toCalendarSystem("mars");
      const [start, end] = [date.startOf("month"), date.endOf("month")];
      const at = [name, date.format("YYYY-MM-DD")];
      expect([at, start.date(), start.month(), start.year()]).toEqual([
        at,
        1,
        date.month(),
        date.year(),
      ]);
      expect([at, end.date(), end.month()]).toEqual([
        at,
        date.daysInMonth(),
        date.month(),
      ]);
      expect([at, start.subtract(1, "ms").month() === date.month()]).toEqual([
        at,
        false,
      ]);
      expect([at, end.add(1, "ms").date()]).toEqual([at, 1]);
      ["month", "year", "day"].forEach((unit) => {
        expect([at, unit, date.isSame(date, unit)]).toEqual([at, unit, true]);
      });
      expect([at, date.startOf("year").format("MM-DD")]).toEqual([at, "01-01"]);
      expect([at, date.endOf("year").add(1, "ms").format("MM-DD")]).toEqual([
        at,
        "01-01",
      ]);
      expect([at, date.endOf("year").year()]).toEqual([at, date.year()]);
      // Changing nothing stays on the same day.
      [
        date.add(0, "month"),
        date.set("date", date.date()),
        date.set("month", date.month()),
      ].forEach((same) =>
        expect([at, same.valueOf()]).toEqual([at, date.valueOf()]),
      );
    }
  });
});

test("names of the weekdays: of Earth in format(), of Mars by sol", () => {
  const date = dayjs("2021-02-18").toCalendarSystem("mars");
  expect(date.format("dddd")).toBe("Thursday");
  // The week of Mars starts again every month, so 13 Sagittarius is the 6th sol of it.
  expect(mars.weekdayName(date.date())).toBe("Sol Veneris");
  expect(mars.weekdayName(1)).toBe("Sol Solis");
  expect(mars.weekdayName(28)).toBe("Sol Saturni");
});
