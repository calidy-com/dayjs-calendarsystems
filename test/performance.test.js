import dayjs from "dayjs";
import calendarSystems from "../src/index";
import ChineseCalendarSystem from "../src/calendarSystems/ChineseCalendarSystem";
import DangiCalendarSystem from "../src/calendarSystems/DangiCalendarSystem";

dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem("chinese", new ChineseCalendarSystem());
dayjs.registerCalendarSystem("dangi", new DangiCalendarSystem());

const start = dayjs("1950-01-15");
const formatMany = (calendar, count, years) => {
  for (let i = 0; i < count; i += 1) {
    start.add(i % years, "year").add(i % 365, "day").toCalendarSystem(calendar).format("YYYY MMMM D");
  }
};

describe.each(["chinese", "dangi"])("%s", (calendar) => {
  test("format() creates no Intl formatter once the names are known", () => {
    formatMany(calendar, 400, 20);
    const create = jest.spyOn(Intl, "DateTimeFormat");
    formatMany(calendar, 400, 20);
    expect(create).not.toHaveBeenCalled();
    create.mockRestore();
  });

  test("more years than the caches hold need no more formatters", () => {
    const create = jest.spyOn(Intl, "DateTimeFormat");
    formatMany(calendar, 700, 700);
    expect(create.mock.calls.length).toBeLessThan(5);
    create.mockRestore();
  });

  test("format() takes well under a millisecond", () => {
    formatMany(calendar, 200, 20);
    // The best of five, because other processes can slow down a run. It takes less
    // than 0.1 ms; with a new formatter for every month name it took 1.8 ms.
    const times = [1, 2, 3, 4, 5].map(() => {
      const before = performance.now();
      formatMany(calendar, 200, 20);
      return (performance.now() - before) / 200;
    });
    expect(Math.min(...times)).toBeLessThan(0.7);
  });
});

test("month names of the first century belong to the right year", () => {
  const system = new ChineseCalendarSystem();
  // Year 50 has its own leap month; 1950 has none.
  expect(system.monthNames("en", "chinese", undefined, 50)).toHaveLength(system.monthsInYear(50));
  const names = system.monthNames("en", "chinese", undefined, 50);
  expect(names[0]).toBe(system.monthNames()[0]);
  expect(new Set(names).size).toBe(names.length);
});
