/** Every object is the same as itself in every unit, also in those that plugins add. */
import dayjs from "dayjs";
import isoWeek from "dayjs/plugin/isoWeek";
import quarterOfYear from "dayjs/plugin/quarterOfYear";
import calendarSystems from "../src/index";
import GregoryCalendarSystem from "../src/calendarSystems/GregoryCalendarSystem";
import MarsCalendarSystem from "../src/calendarSystems/MarsCalendarSystem";
import PersianCalendarSystem from "../src/calendarSystems/PersianCalendarSystem";

dayjs.extend(isoWeek);
dayjs.extend(quarterOfYear);
dayjs.extend(calendarSystems);

const SYSTEMS = {
  mars: new MarsCalendarSystem(),
  persian: new PersianCalendarSystem(),
  // The built-in one is called "gregory", and another name takes another way.
  "another name": new GregoryCalendarSystem(),
};
const UNITS = [
  undefined, "millisecond", "second", "minute", "hour", "day", "date", "week",
  "isoWeek", "month", "quarter", "year",
];

test.each(Object.keys(SYSTEMS))("%s", (name) => {
  dayjs.registerCalendarSystem(name, SYSTEMS[name]);
  const wrong = new Set();
  for (let day = 0; day < 1400; day += 3) {
    const date = dayjs("2022-06-01T08:30").add(day, "day").toCalendarSystem(name);
    UNITS.forEach((unit) => {
      if (!date.isSame(date, unit)) wrong.add(`isSame ${unit}`);
      if (date.isBefore(date, unit)) wrong.add(`isBefore ${unit}`);
      if (date.isAfter(date, unit)) wrong.add(`isAfter ${unit}`);
    });
    // The week has the same seven days as in the Gregorian calendar. Not on Mars: the plugin
    // sets the date, and one sol can have two days on Earth.
    const week = dayjs(date.valueOf()).startOf("isoWeek");
    if (name !== "mars" && !date.startOf("isoWeek").isSame(week)) wrong.add("startOf isoWeek");
  }
  expect([...wrong]).toEqual([]);
});
