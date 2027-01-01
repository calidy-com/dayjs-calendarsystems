/**
 * One test per defect found by comparing version 2.1.1 with ICU. The dates are
 * literals on purpose: `icuCrosscheck.test.js` checks the full range.
 */
import dayjs from "dayjs";
import calendarSystems from "../src/index";
import HijriCalendarSystem from "../src/calendarSystems/HijriCalendarSystem";
import PersianCalendarSystem from "../src/calendarSystems/PersianCalendarSystem";
import EthiopianCalendarSystem from "../src/calendarSystems/EthiopianCalendarSystem";

const hijri = new HijriCalendarSystem();
const persian = new PersianCalendarSystem();
const ethiopian = new EthiopianCalendarSystem();

const gregorian = (year, month, day) => ({ year, month: month - 1, day });

beforeAll(() => {
  dayjs.extend(calendarSystems);
  dayjs.registerCalendarSystem("islamic", hijri);
  dayjs.registerCalendarSystem("persian", persian);
});

describe("Hijri (Umm al-Qura)", () => {
  test("Ramadan 1448 has 29 days and 1 Shawwal 1448 is 2027-03-09", () => {
    expect(hijri.daysInMonth(1448, 8)).toBe(29);
    expect(hijri.convertToGregorian(1448, 9, 1)).toEqual(gregorian(2027, 3, 9));
  });

  test("leap years are Umm al-Qura years, not years of the civil cycle", () => {
    const length = (year) =>
      [...Array(12).keys()].reduce((sum, month) => sum + hijri.daysInMonth(year, month), 0);
    for (let year = 1300; year <= 1600; year += 1) {
      expect([year, hijri.isLeapYear(year)]).toEqual([year, length(year) === 355]);
    }
  });

  test("day 0 and overflowing months roll over, as endOf() needs", () => {
    expect(hijri.convertToGregorian(1448, 9, 0)).toEqual(gregorian(2027, 3, 8));
    expect(hijri.convertToGregorian(1448, 12, 1)).toEqual(hijri.convertToGregorian(1449, 0, 1));
    expect(hijri.convertToGregorian(1448, -1, 1)).toEqual(hijri.convertToGregorian(1447, 11, 1));
  });

  test("the table joins the civil calendar without a gap at both ends", () => {
    expect(hijri.convertToGregorian(1300, 0, 1)).toEqual(gregorian(1882, 11, 12));
    expect(hijri.convertToGregorian(1300, 0, 0)).toEqual(gregorian(1882, 11, 11));
    expect(hijri.convertToGregorian(1601, 0, 1)).toEqual(gregorian(2174, 11, 26));
    expect(hijri.convertToGregorian(1601, 0, 0)).toEqual(gregorian(2174, 11, 25));
    expect(hijri.convertToGregorian(1, 0, 1)).toEqual(gregorian(622, 7, 19));
  });
});

describe("Ethiopian", () => {
  test("the day is a whole number at any time of day", () => {
    [0, 6, 12, 23].forEach((hour) => {
      expect(ethiopian.convertFromGregorian(new Date(2023, 8, 12, hour, 59))).toEqual({
        year: 2016,
        month: 0,
        day: 1,
      });
    });
  });
});

describe("convertToJulian", () => {
  test("a civil day starts at .5 in every calendar", () => {
    // 2024-03-20T00:00 and T12:00
    expect(persian.convertToJulian(1403, 0, 1)).toBe(2460389.5);
    expect(persian.convertToJulian(1403, 0, 1, 12)).toBe(2460390);
    expect(hijri.convertToJulian(1445, 8, 10)).toBe(2460389.5);
    expect(ethiopian.convertToJulian(2016, 6, 11)).toBe(2460389.5);
  });
});

describe("fromCalendarSystem", () => {
  const date = (...args) => dayjs.fromCalendarSystem(...args).format("YYYY-MM-DD HH:mm");

  test("takes a 1-based month", () => {
    expect(date("islamic", 1448, 10, 1)).toBe("2027-03-09 00:00");
    expect(date("persian", 1403, 1, 1)).toBe("2024-03-20 00:00");
    expect(date("persian", 1404, 1, 1)).toBe("2025-03-21 00:00");
  });

  test("works when the Gregorian date is in January", () => {
    expect(date("persian", 1403, 10, 12)).toBe("2025-01-01 00:00");
  });

  test("keeps the time", () => {
    expect(date("persian", 1403, 1, 1, 14, 30)).toBe("2024-03-20 14:30");
  });
});

describe("impossible dates", () => {
  test("a date that Date cannot hold is an error, at once", () => {
    [hijri, persian, ethiopian].forEach((calendar) => {
      [1e15, -1e15, Infinity].forEach((number) => {
        expect(() => calendar.convertToGregorian(number, 0, 1)).toThrow(RangeError);
        expect(() => calendar.convertToGregorian(1400, 0, number)).toThrow(RangeError);
      });
    });
    expect(() => ethiopian.convertFromJulian(1e15)).toThrow(RangeError);
  });

  test("an invalid Date ends; 2.1.1 searched forever for its Persian year", () => {
    expect(() => persian.convertFromGregorian(new Date(NaN))).toThrow(RangeError);
    expect(dayjs("nonsense").toCalendarSystem("persian").isValid()).toBe(false);
  });
});
