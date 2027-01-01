/** Compiled by `npm run test:types`; never run. */
import dayjs, { Dayjs } from "dayjs";
import calendarSystems, { CalendarSystem } from "../../types";
import PersianCalendarSystem from "../../types/calendarSystems/PersianCalendarSystem";

dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem("persian", new PersianCalendarSystem());
const name: CalendarSystem = "my own calendar";

const system: string = dayjs().getCalendarSystem().intlCalendar;
const date: Dayjs = dayjs().toCalendarSystem("persian").add(1, "month").locale("fa");
const nowruz: Dayjs = dayjs.fromCalendarSystem("persian", 1403, 1, 1, 14, 30);
const fromText: Dayjs = dayjs.fromCalendarSystem("persian", "1403", "01", "01");
const length: number = dayjs.getRegisteredCalendarSystem(name).daysInMonth(1403, 0);

// The types of Day.js itself stay as they are.
const day: number = dayjs().date();
const moved: Dayjs = dayjs().date(3);
const locale: string = dayjs().locale();

// @ts-expect-error there is no default calendar
dayjs.toCalendarSystem("persian");

export { system, date, nowruz, fromText, length, day, moved, locale };
