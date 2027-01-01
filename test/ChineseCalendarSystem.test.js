/**
 * Tests for Chinese Calendar System
 */

import DangiCalendarSystem from "../src/calendarSystems/DangiCalendarSystem";
import ChineseCalendarSystem from "../src/calendarSystems/ChineseCalendarSystem";

describe("ChineseCalendarSystem", () => {
  let chineseCalendar;

  beforeEach(() => {
    chineseCalendar = new ChineseCalendarSystem();
  });

  describe("Basic Structure", () => {
    test("should create instance with correct properties", () => {
      expect(chineseCalendar).toBeDefined();
      expect(chineseCalendar.intlCalendar).toBe("chinese");
      expect(chineseCalendar.firstDayOfWeek).toBe(1); // Monday
    });

    test("should have month names", () => {
      const monthNames = chineseCalendar.monthNames();
      expect(monthNames).toBeDefined();
      expect(monthNames.length).toBeGreaterThanOrEqual(12);
    });
  });

  describe("Leap Year Calculations", () => {
    test("should identify known leap years correctly", () => {
      // Chinese calendar has leap years approximately 7 times in 19 years
      // These are years with 13 months
      const leapYears = [2020, 2023, 2025, 2028, 2031, 2033, 2036, 2039, 2042, 2044, 2047, 2050];

      leapYears.forEach(year => {
        expect(chineseCalendar.isLeapYear(year)).toBe(true);
      });
    });

    test("should identify non-leap years correctly", () => {
      const nonLeapYears = [2021, 2022, 2024, 2026, 2027, 2029, 2030];

      nonLeapYears.forEach(year => {
        expect(chineseCalendar.isLeapYear(year)).toBe(false);
      });
    });
  });

  describe("Days in Month", () => {
    test("should return valid day count for months", () => {
      for (let month = 0; month < 12; month++) {
        const days = chineseCalendar.daysInMonth(2024, month);
        expect(days).toBeGreaterThanOrEqual(29);
        expect(days).toBeLessThanOrEqual(30);
      }
    });

    test("month lengths of 2025, which has a leap sixth month", () => {
      const lengths = Array.from({ length: 13 }, (_, m) => chineseCalendar.daysInMonth(2025, m));
      // Starts: 29 Jan, 28 Feb, 29 Mar, 28 Apr, 27 May, 25 Jun, 25 Jul (leap), 23 Aug, 22 Sep, 21 Oct, 20 Nov, 20 Dec, 19 Jan
      expect(lengths).toEqual([30, 29, 30, 29, 29, 30, 29, 30, 29, 30, 30, 30, 29]);
    });
  });

  describe("Gregorian to Chinese Conversion", () => {
    test("should convert Gregorian date to Chinese date", () => {
      // January 1, 2024 Gregorian
      const date = new Date(Date.UTC(2024, 0, 1));
      const chinese = chineseCalendar.convertFromGregorian(date);

      expect(chinese).toBeDefined();
      expect(chinese.year).toBe(2023); // the Gregorian year in which it starts
      expect(chinese.month).toBeGreaterThanOrEqual(0);
      expect(chinese.month).toBeLessThan(13);
      expect(chinese.day).toBeGreaterThan(0);
      expect(chinese.day).toBeLessThanOrEqual(30);
    });

    test("should handle Chinese New Year dates", () => {
      // February 10, 2024 - Chinese New Year (Year of the Dragon)
      const cny2024 = new Date(2024, 1, 10);
      const chinese = chineseCalendar.convertFromGregorian(cny2024);

      expect(chinese).toBeDefined();
      expect(chinese).toEqual({ year: 2024, month: 0, day: 1 });
    });

    test("should convert various Gregorian dates", () => {
      const testDates = [
        new Date(Date.UTC(2020, 0, 1)),
        new Date(Date.UTC(2023, 5, 15)),
        new Date(Date.UTC(2025, 11, 31)),
      ];

      testDates.forEach(date => {
        const chinese = chineseCalendar.convertFromGregorian(date);
        expect([date.getFullYear(), date.getFullYear() - 1]).toContain(chinese.year);
        expect(chinese.month).toBeGreaterThanOrEqual(0);
        expect(chinese.month).toBeLessThan(13);
        expect(chinese.day).toBeGreaterThan(0);
      });
    });
  });

  describe("Chinese to Gregorian Conversion", () => {
    test("should convert Chinese date to Gregorian", () => {
      // Chinese year 2024 (Gregorian 2024), Month 1, Day 1
      const gregorian = chineseCalendar.convertToGregorian(2024, 0, 1);

      expect(gregorian).toEqual({ year: 2024, month: 1, day: 10 });
    });

    test("should handle various Chinese dates", () => {
      const testDates = [
        { year: 2023, month: 0, day: 1 },
        { year: 2024, month: 6, day: 15 },
        { year: 2025, month: 11, day: 30 },
      ];

      testDates.forEach(({ year, month, day }) => {
        const gregorian = chineseCalendar.convertToGregorian(year, month, day);
        expect(gregorian.year).toBeGreaterThan(2000);
        expect(gregorian.month).toBeGreaterThanOrEqual(0);
        expect(gregorian.month).toBeLessThan(12);
      });
    });
  });

  describe("Round-trip Conversions", () => {
    test("returns the same date for Gregorian -> Chinese -> Gregorian", () => {
      const testDates = [
        new Date(Date.UTC(2020, 0, 1)),
        new Date(Date.UTC(2024, 1, 10)),
        new Date(Date.UTC(2025, 11, 25)),
      ];

      testDates.forEach(originalDate => {
        const chinese = chineseCalendar.convertFromGregorian(originalDate);
        const backToGregorian = chineseCalendar.convertToGregorian(
          chinese.year,
          chinese.month,
          chinese.day
        );

        expect(backToGregorian).toEqual({
          year: originalDate.getFullYear(),
          month: originalDate.getMonth(),
          day: originalDate.getDate(),
        });
      });
    });
  });

  describe("Leap months", () => {
    test("a leap month has its own position and name", () => {
      // 25 July 2025 starts the leap sixth month
      const date = new Date(2025, 6, 25);
      expect(chineseCalendar.convertFromGregorian(date)).toEqual({ year: 2025, month: 6, day: 1 });
      const names = chineseCalendar.monthNames("zh", undefined, undefined, 2025);
      expect(names).toHaveLength(13);
      expect(names.slice(5, 8)).toEqual(["六月", "闰六月", "七月"]);
      expect(chineseCalendar.monthNames("zh")).toHaveLength(12);
    });

    test("the Korean calendar is computed for Seoul", () => {
      const date = new Date(2028, 0, 26); // new year in Beijing, one day before Seoul
      expect(chineseCalendar.convertFromGregorian(date)).toEqual({ year: 2028, month: 0, day: 1 });
      expect(new DangiCalendarSystem().convertFromGregorian(date)).toEqual({ year: 2027, month: 11, day: 30 });
    });
  });

  describe("Sexagenary Cycle (Stem-Branch System)", () => {
    test("should return correct sexagenary cycle information", () => {
      const cycle = chineseCalendar.getSexagenaryCycle(2024); // Year 2024

      expect(cycle).toBeDefined();
      expect(cycle.stem).toBeDefined();
      expect(cycle.branch).toBeDefined();
      expect(cycle.animal).toBeDefined();
      expect(cycle.cycleName).toBeDefined();
    });

    test("should have correct number of stems and branches", () => {
      // Test that the cycle repeats correctly
      const cycle1 = chineseCalendar.getSexagenaryCycle(2024);
      const cycle61 = chineseCalendar.getSexagenaryCycle(2084); // 60 years later

      // After 60 years, the cycle should repeat
      expect(cycle1.cycleName).toBe(cycle61.cycleName);
      expect(cycle1.animal).toBe(cycle61.animal);
    });

    test("should return valid zodiac animals", () => {
      const validAnimals = [
        "Rat", "Ox", "Tiger", "Rabbit", "Dragon", "Snake",
        "Horse", "Goat", "Monkey", "Rooster", "Dog", "Pig"
      ];

      for (let year = 2004; year < 2016; year++) {
        const cycle = chineseCalendar.getSexagenaryCycle(year);
        expect(validAnimals).toContain(cycle.animal);
      }
    });
  });

  describe("Zodiac Animal", () => {
    test("should return correct zodiac animal for year", () => {
      // 2024 is Year of the Dragon
      const animal = chineseCalendar.getZodiacAnimal(2024);
      expect(animal).toBe("Dragon");
    });

    test("zodiac animals should cycle every 12 years", () => {
      const animal1 = chineseCalendar.getZodiacAnimal(2004);
      const animal2 = chineseCalendar.getZodiacAnimal(2016); // 12 years later

      expect(animal1).toBe(animal2);
    });

    test("should return different animals for consecutive years", () => {
      const animals = [];
      for (let year = 2004; year < 2016; year++) {
        animals.push(chineseCalendar.getZodiacAnimal(year));
      }

      // All 12 animals should be different
      const uniqueAnimals = new Set(animals);
      expect(uniqueAnimals.size).toBe(12);
    });
  });

  describe("Julian Day Conversions", () => {
    test("should convert to Julian Day", () => {
      const jd = chineseCalendar.convertToJulian(2024, 0, 1);
      expect(jd).toBeGreaterThan(2400000); // Reasonable Julian Day number
      expect(jd).toBeLessThan(2500000);
    });

    test("should convert from Julian Day", () => {
      const jd = 2459945.5; // January 1, 2023
      const [year, month, day] = chineseCalendar.convertFromJulian(jd);

      expect(year).toBeGreaterThan(1900);
      expect(month).toBeGreaterThanOrEqual(0);
      expect(month).toBeLessThan(13);
      expect(day).toBeGreaterThan(0);
      expect(day).toBeLessThanOrEqual(30);
    });
  });

  describe("Month Names", () => {
    test("should return all month names", () => {
      const monthNames = chineseCalendar.monthNames();
      expect(monthNames.length).toBeGreaterThanOrEqual(12);

      monthNames.forEach(name => {
        expect(name).toBeDefined();
        expect(typeof name).toBe('string');
        expect(name.length).toBeGreaterThan(0);
      });
    });

    test("should get localized month name by index", () => {
      for (let i = 0; i < 12; i++) {
        const name = chineseCalendar.getLocalizedMonthName(i);
        expect(name).toBeDefined();
        expect(typeof name).toBe('string');
      }
    });

    test("should throw error for invalid month index", () => {
      expect(() => chineseCalendar.getLocalizedMonthName(-1)).toThrow();
      expect(() => chineseCalendar.getLocalizedMonthName(12)).toThrow();
    });
  });

  describe("Locale Override", () => {
    test("should provide locale override configuration", () => {
      const localeConfig = chineseCalendar.localeOverride("en");

      expect(localeConfig).toBeDefined();
      expect(localeConfig.months).toBeDefined();
      expect(localeConfig.monthsShort).toBeDefined();
      expect(localeConfig.gregorianMonths).toBeDefined();
    });

    test("should have correct number of month names in locale override", () => {
      const localeConfig = chineseCalendar.localeOverride("en");

      expect(localeConfig.months.length).toBeGreaterThanOrEqual(12);
      expect(localeConfig.monthsShort.length).toBeGreaterThanOrEqual(12);
    });
  });

  describe("Edge Cases", () => {
    test("should handle year boundaries", () => {
      // Test dates around Chinese New Year
      const beforeCNY = new Date(Date.UTC(2024, 1, 9));
      const onCNY = new Date(Date.UTC(2024, 1, 10));
      const afterCNY = new Date(Date.UTC(2024, 1, 11));

      const chinese1 = chineseCalendar.convertFromGregorian(beforeCNY);
      const chinese2 = chineseCalendar.convertFromGregorian(onCNY);
      const chinese3 = chineseCalendar.convertFromGregorian(afterCNY);

      // Years should be consistent around CNY
      expect(Math.abs(chinese1.year - chinese2.year)).toBeLessThanOrEqual(1);
      expect(Math.abs(chinese2.year - chinese3.year)).toBeLessThanOrEqual(1);
    });

    test("should handle time components in conversions", () => {
      const jd1 = chineseCalendar.convertToJulian(2024, 0, 1, 0, 0, 0);
      const jd2 = chineseCalendar.convertToJulian(2024, 0, 1, 12, 0, 0);
      const jd3 = chineseCalendar.convertToJulian(2024, 0, 1, 23, 59, 59);

      expect(jd2 - jd1).toBeCloseTo(0.5, 2); // 12 hours = 0.5 days
      expect(jd3 - jd1).toBeCloseTo(1.0, 1); // Almost a full day
    });

    test("should handle dates far in the past", () => {
      const oldDate = new Date(Date.UTC(1900, 0, 1));
      const chinese = chineseCalendar.convertFromGregorian(oldDate);

      expect(chinese).toBeDefined();
      expect(chinese.year).toBe(1899);
    });

    test("should handle dates far in the future", () => {
      const futureDate = new Date(Date.UTC(2100, 11, 31));
      const chinese = chineseCalendar.convertFromGregorian(futureDate);

      expect(chinese).toBeDefined();
      expect(chinese.year).toBeGreaterThan(2004);
    });
  });

  describe("Calendar Properties", () => {
    test("should have correct calendar type", () => {
      expect(chineseCalendar.intlCalendar).toBe("chinese");
    });

    test("should have correct first day of week", () => {
      expect(chineseCalendar.firstDayOfWeek).toBe(1); // Monday
    });

    test("should have correct first month name", () => {
      expect(chineseCalendar.firstMonthNameEnglish).toBe("Zhēngyuè");
    });
  });
});
