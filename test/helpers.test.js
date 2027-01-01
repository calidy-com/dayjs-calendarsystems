/** The helpers. Expected texts are read from `Intl`, or are its documented options. */
import fs from "fs";
import path from "path";
import dayjs from "dayjs";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";
import calendarSystems from "../src/index";
import { supportedCalendars } from "../src/helpers/calendars";
import { getMonthGrid, getYearMonths } from "../src/helpers/grid";
import {
  findDateError,
  isValidDate,
  parseDate,
  toAsciiDigits,
} from "../src/helpers/input";
import {
  formatDate,
  formatDualDate,
  getEra,
  getWeekdayNames,
  toNumerals,
} from "../src/helpers/intl";
import {
  endOfWeek,
  getBundledWeekInfo,
  getWeekInfo,
  isWeekend,
  startOfWeek,
} from "../src/helpers/weeks";
import { CLDR_VERSION } from "../src/calendarUtils/weekTable";

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(calendarSystems);
const CALENDARS = supportedCalendars();
CALENDARS.forEach(({ name, className }) => {
  // eslint-disable-next-line no-undef
  const System = require(`../src/calendarSystems/${className}`).default;
  dayjs.registerCalendarSystem(name, new System());
});
const system = (name) => dayjs.getRegisteredCalendarSystem(name);
const DATE = dayjs("2027-01-01T14:05");

describe("supportedCalendars()", () => {
  test("lists every calendar of the package", () => {
    const files = fs
      .readdirSync(path.join(__dirname, "../src/calendarSystems"))
      .map((file) => file.replace(".js", ""))
      .filter((file) => file !== "CalendarSystemBase");
    expect(CALENDARS.map(({ className }) => className).sort()).toEqual(
      files.sort(),
    );
  });

  test("has the calendar that the class gives to Intl", () => {
    CALENDARS.filter(({ intlCalendar }) => intlCalendar).forEach(
      ({ name, intlCalendar }) => {
        expect([name, system(name).intlCalendar]).toEqual([name, intlCalendar]);
      },
    );
  });
});

describe("formatDate()", () => {
  const intl = (tag, options) =>
    new Intl.DateTimeFormat(tag, options).format(new Date(2027, 0, 1, 14, 5));

  test("writes the date as Intl does", () => {
    CALENDARS.filter(({ intlCalendar }) => intlCalendar).forEach(
      ({ name, intlCalendar }) => {
        const date = DATE.toCalendarSystem(name);
        [
          "en-US",
          "en-GB",
          "fa",
          "ar-SA",
          "he",
          "ja",
          "zh-TW",
          "th",
          "hi",
          "de",
        ].forEach((locale) => {
          const options = { year: "numeric", month: "long", day: "numeric" };
          expect([
            name,
            locale,
            formatDate(date, { locale, era: true, ...options }),
          ]).toEqual([
            name,
            locale,
            intl(`${locale}-u-ca-${intlCalendar}`, options),
          ]);
        });
      },
    );
  });

  test("writes digits also where a language has letters for them", () => {
    const write = (name, options) =>
      formatDate(DATE.toCalendarSystem(name), options);
    const letters = write("hebrew", { locale: "he" });
    expect(letters).not.toMatch(/\p{Nd}/u);
    expect(write("hebrew", { locale: "he", numerals: "latn" })).toBe(
      letters.replace("כ״ב", "22").replace("תשפ״ז", "5787"),
    );
    expect(write("chinese", { locale: "zh", numerals: "latn" })).toBe(
      write("chinese", { locale: "zh" }).replace("廿四", "24"),
    );
    expect(
      write("hebrew", { locale: "he", numerals: "arab", day: "numeric" }),
    ).toBe("٢٢");
  });

  test("uses the numerals, the calendar and the fields that it is given", () => {
    const date = DATE.toCalendarSystem("persian");
    expect(formatDate(date, { locale: "fa", numerals: "latn" })).toBe(
      intl("fa-u-ca-persian-nu-latn", { dateStyle: "long" }),
    );
    expect(formatDate(date, { calendar: "gregory" })).toBe("January 1, 2027");
    expect(
      formatDate(DATE, {
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }),
    ).toBe("14:05");
  });

  test("leaves the era out, except where a year needs it", () => {
    const write = (name, locale) =>
      formatDate(DATE.toCalendarSystem(name), { locale });
    expect(write("persian", "en")).not.toContain("AP");
    expect(write("hijri", "ar")).not.toMatch(/هـ|\s$/);
    expect(write("hijri", "ja")).not.toContain("AH");
    expect(write("japanese", "en")).toContain("Reiwa");
    expect(write("roc", "zh-TW")).toContain("民國");
  });

  test("writes the date and the time of the object, in any zone", () => {
    const options = { dateStyle: "short", timeStyle: "short", locale: "en-GB" };
    const tehran = dayjs("2027-01-01T22:00Z").tz("Asia/Tehran");
    expect(formatDate(tehran, options)).toBe("02/01/2027, 01:30");
    expect(
      formatDate(tehran.toCalendarSystem("persian"), {
        ...options,
        calendar: "gregory",
      }),
    ).toBe("02/01/2027, 01:30");
    expect(() => formatDate(tehran, { timeZone: "UTC" })).toThrow(RangeError);
  });

  test("throws for what Intl does not know", () => {
    expect(() => formatDate(DATE.toCalendarSystem("mars"))).toThrow(RangeError);
    expect(() => formatDate(DATE.toCalendarSystem("amazigh"))).toThrow(
      RangeError,
    );
    expect(() => formatDate(DATE, { calendar: "julian" })).toThrow(RangeError);
    expect(() => formatDate(DATE, { numerals: "nothing" })).toThrow(RangeError);
    expect(() => formatDate(dayjs("nonsense"))).toThrow(RangeError);
  });
});

test("formatDualDate() writes both calendars", () => {
  const date = DATE.toCalendarSystem("persian");
  expect(formatDualDate(date, { locale: "en-GB" })).toBe(
    "11 Dey 1405 (1 January 2027)",
  );
  expect(
    formatDualDate(DATE, {
      locale: "en-GB",
      calendars: ["gregory", "islamic-umalqura"],
    }),
  ).toBe("1 January 2027 (23 Rajab 1448)");
  const one = (calendar) => formatDate(date, { locale: "fa", calendar });
  expect(formatDualDate(date, { locale: "fa" })).toBe(
    `${one("persian")} (${one("gregory")})`,
  );
});

test("getEra() knows the days on which an era of Japan starts", () => {
  const era = (text, options) =>
    getEra(dayjs(text).toCalendarSystem("japanese"), options);
  expect([era("2019-04-30"), era("2019-05-01")]).toEqual([
    { name: "Heisei", year: 31 },
    { name: "Reiwa", year: 1 },
  ]);
  expect([era("1989-01-07").year, era("1989-01-08").year]).toEqual([64, 1]);
  expect(era("2019-05-01", { locale: "ja" })).toEqual({
    name: "令和",
    year: 1,
  });
  expect(
    getEra(dayjs("1911-12-31").toCalendarSystem("roc"), { locale: "zh-TW" })
      .year,
  ).toBe(1);
});

test("getWeekdayNames() starts on Sunday", () => {
  expect(getWeekdayNames("en", "short")).toEqual([
    "Sun",
    "Mon",
    "Tue",
    "Wed",
    "Thu",
    "Fri",
    "Sat",
  ]);
  expect(getWeekdayNames("fa")[6]).toBe(
    new Intl.DateTimeFormat("fa", { weekday: "long" }).format(
      new Date(2027, 0, 2),
    ),
  );
});

test("toNumerals() and toAsciiDigits()", () => {
  const systems = Intl.supportedValuesOf("numberingSystem")
    // Chinese numerals, which are letters and not digits for Unicode
    .filter((name) => name !== "hanidec");
  expect(systems.length).toBeGreaterThan(50);
  systems.forEach((name) => {
    expect([name, toAsciiDigits(toNumerals("1405/10/29 6378", name))]).toEqual([
      name,
      "1405/10/29 6378",
    ]);
  });
  const text = DATE.toCalendarSystem("persian").format("YYYY/MM/DD");
  expect(toNumerals(text, "arabext")).toBe("۱۴۰۵/۱۰/۱۱");
  expect(() => toNumerals("1", "hebr")).toThrow(RangeError);
});

describe("weeks", () => {
  test("equal Intl, in both tables", () => {
    const names = new Intl.DisplayNames("en", {
      type: "region",
      fallback: "none",
    });
    const letters = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
    const regions = letters
      .flatMap((a) => letters.map((b) => a + b))
      .filter((r) => names.of(r) && r !== "ZZ");
    expect(regions.length).toBeGreaterThan(240);
    regions.forEach((region) => {
      const locale = new Intl.Locale(`und-${region}`);
      const { firstDay, weekend } = locale.getWeekInfo?.() ?? locale.weekInfo;
      const expected = {
        firstDay: firstDay % 7,
        weekend: weekend.map((day) => day % 7),
      };
      expect([region, getWeekInfo(`und-${region}`)]).toEqual([
        region,
        expected,
      ]);
      // Other versions of CLDR can differ from the bundled table.
      if (process.versions.cldr === CLDR_VERSION) {
        expect([region, getBundledWeekInfo(`und-${region}`)]).toEqual([
          region,
          expected,
        ]);
      }
    });
  });

  test("the bundled table is used without getWeekInfo()", () => {
    const methods = ["getWeekInfo", "weekInfo"].map((name) => [
      name,
      Object.getOwnPropertyDescriptor(Intl.Locale.prototype, name),
    ]);
    methods.forEach(([name]) => delete Intl.Locale.prototype[name]);
    expect(getWeekInfo("fa")).toEqual({ firstDay: 6, weekend: [5] });
    expect(getWeekInfo("fr")).toEqual({ firstDay: 1, weekend: [6, 0] });
    methods.forEach(
      ([name, method]) =>
        method && Object.defineProperty(Intl.Locale.prototype, name, method),
    );
  });

  test("startOfWeek() and endOfWeek() follow the region", () => {
    // 1 January 2027 is a Friday.
    ["persian", "hijri", "gregory"].forEach((name) => {
      const date = DATE.toCalendarSystem(name);
      const range = (locale) =>
        [startOfWeek(date, locale), endOfWeek(date, locale)].map((day) =>
          day.toCalendarSystem("gregory").format("MM-DD HH:mm:ss"),
        );
      expect(range("fa-IR")).toEqual(["12-26 00:00:00", "01-01 23:59:59"]);
      expect(range("en-US")).toEqual(["12-27 00:00:00", "01-02 23:59:59"]);
      expect(range("fr-FR")).toEqual(["12-28 00:00:00", "01-03 23:59:59"]);
      expect([isWeekend(date, "fa-IR"), isWeekend(date, "fr-FR")]).toEqual([
        true,
        false,
      ]);
    });
  });
});

describe("grids", () => {
  const all = CALENDARS.map(({ name }) => name);

  test.each(all)(
    "getMonthGrid() has every day of 60 months once, %s",
    (name) => {
      for (let month = 0; month < 60; month += 1) {
        const date = DATE.add(month * 29, "day").toCalendarSystem(name);
        [0, 1, 6].forEach((firstDay) => {
          const weeks = getMonthGrid(date, { firstDay });
          const days = weeks.flat();
          const inMonth = days.filter((day) => day.isInMonth);
          expect(
            weeks.every(
              (week) => week.length === 7 && week[0].date.day() === firstDay,
            ),
          ).toBe(true);
          expect(inMonth[0].day).toBe(1);
          expect(inMonth[inMonth.length - 1].day).toBe(date.daysInMonth());
          expect(
            days.every(
              (day) =>
                day.isInMonth ===
                (day.month === date.month() && day.year === date.year()),
            ),
          ).toBe(true);
          expect(
            days.every(
              ({ date: day }, i) =>
                !i || day.diff(days[i - 1].date, "day") === 1,
            ),
          ).toBe(true);
          expect(
            weeks[0].some((day) => day.isInMonth) &&
              weeks[weeks.length - 1].some((day) => day.isInMonth),
          ).toBe(true);
        });
      }
    },
  );

  test("getMonthGrid() can keep its height, and checks its options", () => {
    const date = DATE.toCalendarSystem("persian");
    expect(getMonthGrid(date, { firstDay: 6, weeks: 6 })).toHaveLength(6);
    expect(() => getMonthGrid(date, { firstDay: 7 })).toThrow(RangeError);
    expect(() =>
      getMonthGrid(dayjs("nonsense").toCalendarSystem("persian")),
    ).toThrow(RangeError);
  });

  test.each(all)("getYearMonths() has the months of the year, %s", (name) => {
    const date = DATE.toCalendarSystem(name);
    const months = getYearMonths(date);
    expect(months).toHaveLength(system(name).monthsInYear(date.year()));
    months.forEach((month, i) => {
      expect(month.date.date()).toBe(1);
      expect(month.date.year()).toBe(date.year());
      expect(month.name).toBe(month.date.format("MMMM"));
      const next = months[i + 1]?.date ?? date.endOf("year").add(1, "ms");
      // One sol of Mars can have two days on Earth.
      if (name !== "mars")
        expect(next.diff(month.date, "day")).toBe(month.days);
    });
  });
});

describe("input", () => {
  test("finds what is wrong in a date", () => {
    const persian = system("persian");
    // 1403 is a leap year, 1404 is not.
    expect(findDateError(persian, 1403, 12, 30)).toBeUndefined();
    expect(findDateError(persian, 1404, 12, 30)).toBe("day");
    expect(findDateError(persian, 1404, 13, 1)).toBe("month");
    expect(findDateError(persian, 1404, 0, 1)).toBe("month");
    expect(findDateError(persian, 1404.5, 1, 1)).toBe("year");
    expect(findDateError(persian, 999999, 1, 1)).toBe("year");
    expect(findDateError(persian, NaN, 1, 1)).toBe("year");
    expect(
      [0, 1.5, NaN, "1"].map((day) => isValidDate(persian, 1404, 1, day)),
    ).toEqual([false, false, false, false]);
  });

  test.each(CALENDARS.map(({ name }) => name))(
    "accepts every day of a year, %s",
    (name) => {
      for (let day = 0; day < 400; day += 1) {
        const date = DATE.add(day, "day").toCalendarSystem(name);
        const fields = [date.year(), date.month() + 1, date.date()];
        expect([fields, findDateError(system(name), ...fields)]).toEqual([
          fields,
          undefined,
        ]);
        expect(
          isValidDate(
            system(name),
            fields[0],
            fields[1],
            date.daysInMonth() + 1,
          ),
        ).toBe(false);
      }
    },
  );

  test("parseDate() reads digits of any script, in the order that it is given", () => {
    const persian = system("persian");
    const expected = { year: 1405, month: 10, day: 11 };
    expect(parseDate("۱۴۰۵/۱۰/۱۱", persian)).toEqual(expected);
    expect(parseDate("١١‏/١٠‏/١٤٠٥", persian, "DMY")).toEqual(expected);
    expect(parseDate(" 10-11-1405 ", persian, "MDY")).toEqual(expected);
    expect(parseDate("1405/10/31", persian)).toBeNull();
    expect(
      ["", "1405/10", "1405/10/11/12", "x", "14051011"].map((text) =>
        parseDate(text, persian),
      ),
    ).toEqual([null, null, null, null, null]);
    expect(() => parseDate("1405/10/11", persian, "ymd")).toThrow(RangeError);
  });
});
