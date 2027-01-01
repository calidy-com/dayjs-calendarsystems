import dayjs from "dayjs";
import calendarSystems from "../src/index";
import { generateMonthNames } from "../src/calendarUtils/IntlUtils";
import AmazighCalendarSystem from "../src/calendarSystems/AmazighCalendarSystem";
import ChineseCalendarSystem from "../src/calendarSystems/ChineseCalendarSystem";
import EthiopianCalendarSystem from "../src/calendarSystems/EthiopianCalendarSystem";
import GregoryCalendarSystem from "../src/calendarSystems/GregoryCalendarSystem";
import HebrewCalendarSystem from "../src/calendarSystems/HebrewCalendarSystem";
import HijriCalendarSystem from "../src/calendarSystems/HijriCalendarSystem";
import IndianCalendarSystem from "../src/calendarSystems/IndianCalendarSystem";
import BuddhistCalendarSystem from "../src/calendarSystems/BuddhistCalendarSystem";
import RocCalendarSystem from "../src/calendarSystems/RocCalendarSystem";
import JapaneseCalendarSystem from "../src/calendarSystems/JapaneseCalendarSystem";
import CopticCalendarSystem from "../src/calendarSystems/CopticCalendarSystem";
import EthiopianAmeteAlemCalendarSystem from "../src/calendarSystems/EthiopianAmeteAlemCalendarSystem";
import IslamicCivilCalendarSystem from "../src/calendarSystems/IslamicCivilCalendarSystem";
import IslamicTabularCalendarSystem from "../src/calendarSystems/IslamicTabularCalendarSystem";
import MarsCalendarSystem from "../src/calendarSystems/MarsCalendarSystem";
import PersianCalendarSystem from "../src/calendarSystems/PersianCalendarSystem";

const CLASSES = {
  amazigh: AmazighCalendarSystem,
  chinese: ChineseCalendarSystem,
  ethiopian: EthiopianCalendarSystem,
  gregory: GregoryCalendarSystem,
  hebrew: HebrewCalendarSystem,
  hijri: HijriCalendarSystem,
  indian: IndianCalendarSystem,
  buddhist: BuddhistCalendarSystem,
  roc: RocCalendarSystem,
  japanese: JapaneseCalendarSystem,
  coptic: CopticCalendarSystem,
  ethioaa: EthiopianAmeteAlemCalendarSystem,
  "islamic-civil": IslamicCivilCalendarSystem,
  "islamic-tbla": IslamicTabularCalendarSystem,
  mars: MarsCalendarSystem,
  persian: PersianCalendarSystem,
};

dayjs.extend(calendarSystems);

describe.each(Object.entries(CLASSES))("%s", (name, Calendar) => {
  const overwrite = (names) => names.forEach((_, i) => { names[i] = "changed"; });

  test("a caller cannot change the month names of others", () => {
    const system = new Calendar();
    dayjs.registerCalendarSystem(name, system);
    const date = dayjs("2026-08-22").toCalendarSystem(name);
    const names = system.monthNames();
    const formatted = date.format("MMMM");

    overwrite(system.monthNames());
    overwrite(new Calendar().monthNamesLocalized);
    overwrite(generateMonthNames("en", "gregory", "January"));
    const override = system.localeOverride("en", date.year());
    overwrite(override.months);
    overwrite(override.gregorianMonths);

    expect(system.monthNames()).toEqual(names);
    expect(new Calendar().monthNames()).toEqual(names);
    expect(new Calendar().monthNamesLocalized).not.toContain("changed");
    expect(date.format("MMMM")).toBe(formatted);
    expect(system.localeOverride("en", date.year()).gregorianMonths).not.toContain("changed");
  });
});

test("formatters are not created again for every call", () => {
  const system = new HebrewCalendarSystem();
  const create = jest.spyOn(Intl, "DateTimeFormat");
  for (let i = 0; i < 50; i += 1) system.localeOverride("fr", 5784);
  expect(create.mock.calls.length).toBeLessThanOrEqual(3);
  create.mockRestore();
});
