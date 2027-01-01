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
import * as weekHelpers from "../src/helpers/weeks";
import { CLDR_VERSION } from "../src/calendarUtils/weekTable";

const { endOfWeek, getWeekInfo, isWeekend, startOfWeek } = weekHelpers;

/** Runs a function as in a browser whose `Intl` does not know weeks. */
const withoutWeekInfo = (run) => {
  const methods = ["getWeekInfo", "weekInfo"].map((name) => [
    name,
    Object.getOwnPropertyDescriptor(Intl.Locale.prototype, name),
  ]);
  methods.forEach(([name]) => delete Intl.Locale.prototype[name]);
  try {
    return run();
  } finally {
    methods.forEach(
      ([name, method]) =>
        method && Object.defineProperty(Intl.Locale.prototype, name, method),
    );
  }
};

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
        expect([
          region,
          withoutWeekInfo(() => getWeekInfo(`und-${region}`)),
        ]).toEqual([region, expected]);
      }
    });
  });

  test("the bundled table is used without getWeekInfo()", () => {
    withoutWeekInfo(() => {
      expect(Intl.Locale.prototype.getWeekInfo).toBeUndefined();
      expect(getWeekInfo("fa")).toEqual({ firstDay: 6, weekend: [5] });
      expect(getWeekInfo("fr")).toEqual({ firstDay: 1, weekend: [6, 0] });
    });
    expect(Object.keys(weekHelpers).sort()).toEqual(
      ["endOfWeek", "getWeekInfo", "isWeekend", "startOfWeek"],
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
      getMonthGrid(dayjs("nonsense").toCalendarSystem("persian"), {
        firstDay: 6,
      }),
    ).toThrow(RangeError);
  });

  test("getMonthGrid() takes the first day from a region, and never guesses it", () => {
    const date = DATE.toCalendarSystem("persian");
    const firstDayOf = (options) => getMonthGrid(date, options)[0][0].date.day();
    const inRegions = () =>
      ["fa-IR", "en-US", "fr-FR"].map((locale) => firstDayOf({ locale }));
    expect(inRegions()).toEqual([6, 0, 1]);
    expect(withoutWeekInfo(inRegions)).toEqual([6, 0, 1]);
    expect(firstDayOf({ locale: "fa-IR", firstDay: 0 })).toBe(0);
    [undefined, {}, { weeks: 6 }, { firstDay: undefined }].forEach((options) =>
      expect(() => getMonthGrid(date, options)).toThrow(/firstDay.*locale/),
    );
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
    expect(parseDate("١١‏/١٠‏/١٤٠٥", persian, { order: "DMY" })).toEqual(expected);
    expect(parseDate(" 10-11-1405 ", persian, { order: "MDY" })).toEqual(expected);
    expect(parseDate("1405/10/31", persian)).toBeNull();
    expect(
      ["", "1405/10", "1405/10/11/12", "x", "14051011"].map((text) =>
        parseDate(text, persian),
      ),
    ).toEqual([null, null, null, null, null]);
    ["ymd", null].forEach((order) =>
      expect(() => parseDate("1405/10/11", persian, { order })).toThrow(
        RangeError,
      ),
    );
    expect(() => parseDate("11/10/1405", persian, "DMY")).toThrow(TypeError);
  });

  test("parseDate() accepts only the documented form", () => {
    const persian = system("persian");
    const isRead = (text) => parseDate(text, persian) !== null;
    expect(
      ["1405/10/11", "1405-10-11", "1405.10.11", "1405 10 11", "1405/1/1"].map(
        isRead,
      ),
    ).toEqual([true, true, true, true, true]);
    [
      "1405/-1/5",
      "1405/10/-5",
      "-1405/10/11",
      "+1405/10/11",
      "1405-10--5",
      "1405 -10 -5",
      "1405 foo 10 bar 11",
      "1405/10-11",
      "1405//10/11",
      "1405/10/11/",
      "1405/10/11 12:00",
      "1405/10/11T00",
      "1405/10/1.5",
      "1405/010/11",
      "1405/10/011",
      "1405,10,11",
      "1405/10",
      "0x57D/10/11",
      "1405\n10\n11",
    ].forEach((text) => expect([text, isRead(text)]).toEqual([text, false]));
  });

  // The documented form, written again without a regular expression for the whole text.
  const isDocumentedForm = (text) => {
    const plain = toAsciiDigits(text)
      .split("")
      .filter((c) => !"\u200e\u200f\u061c\u2066\u2067\u2068\u2069".includes(c))
      .join("")
      .trim();
    return ["/", "-", ".", " "].some((separator) => {
      const parts = plain.split(separator);
      return (
        parts.length === 3 &&
        parts.every((part) => part && [...part].every((c) => "0123456789".includes(c))) &&
        parts[0].length >= 3 &&
        parts[0].length <= 6 &&
        parts[1].length <= 2 &&
        parts[2].length <= 2
      );
    });
  };

  test("parseDate() accepts nothing else, for 200,000 texts", () => {
    const persian = system("persian");
    let seed = 1405;
    const random = (n) => {
      seed = (seed * 48271) % 2147483647;
      return seed % n;
    };
    const pieces = [
      ..."0123456789۱۰١٠//--..  +,:T_年",
      "\u200f", "\n", "\u00a0", "1405", "1405", "10", "11", "1", "foo", "−", "٫",
    ];
    const counts = { read: 0, invalid: 0 };
    for (let i = 0; i < 200000; i += 1) {
      let text = "";
      if (i % 2) {
        for (let n = 1 + random(8); n; n -= 1) text += pieces[random(pieces.length)];
      } else {
        // A valid date with up to two changes.
        const separator = "/-. "[random(4)];
        const characters = [...["1405", 1 + random(12), 1 + random(29)].join(separator)];
        for (let n = random(3); n; n -= 1) {
          characters.splice(random(characters.length + 1), random(2), pieces[random(pieces.length)]);
        }
        text = characters.join("");
      }
      const date = parseDate(text, persian);
      if (date) counts.read += 1;
      else counts.invalid += 1;
      if (date && !isDocumentedForm(text)) throw new Error(`Accepted: ${JSON.stringify(text)}`);
      if (!date && isDocumentedForm(text)) {
        // Then the date itself does not exist.
        const [year, month, day] = toAsciiDigits(text)
          .replace(/\u200f/g, "")
          .match(/\d+/g)
          .map(Number);
        expect([text, isValidDate(persian, year, month, day)]).toEqual([text, false]);
      }
    }
    expect(Math.min(counts.read, counts.invalid)).toBeGreaterThan(20000);
  });

  test("parseDate() does not guess the century of a short year", () => {
    const persian = system("persian");
    const expected = { year: 1405, month: 10, day: 11 };
    expect(parseDate("05/10/11", persian)).toBeNull();
    expect(parseDate("5/10/11", persian)).toBeNull();
    expect(parseDate("11/10/05", persian, { order: "DMY" })).toBeNull();
    const expandYear = (year) => 1400 + year;
    expect(parseDate("05/10/11", persian, { expandYear })).toEqual(expected);
    expect(parseDate("۱۱/۱۰/۰۵", persian, { order: "DMY", expandYear })).toEqual(expected);
    // Only short years are passed to it.
    expect(parseDate("1405/10/11", persian, { expandYear })).toEqual(expected);
    expect(parseDate("005/10/11", persian, { expandYear })).toEqual({ ...expected, year: 5 });
    // The year 99 of the Minguo calendar.
    expect(parseDate("99/10/11", system("roc"), { expandYear: (year) => year })).toEqual({ ...expected, year: 99 });
    expect(parseDate("05/10/11", persian, { expandYear: () => NaN })).toBeNull();
  });
});
