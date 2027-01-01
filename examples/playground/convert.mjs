/** What the page shows, without the page. */
import dayjs from 'dayjs';
import calendarSystems from '@calidy/dayjs-calendarsystems';
import { supportedCalendars } from '@calidy/dayjs-calendarsystems/helpers/calendars';
import { findDateError } from '@calidy/dayjs-calendarsystems/helpers/input';
import { formatDate } from '@calidy/dayjs-calendarsystems/helpers/intl';
import Amazigh from '@calidy/dayjs-calendarsystems/calendarSystems/AmazighCalendarSystem';
import Buddhist from '@calidy/dayjs-calendarsystems/calendarSystems/BuddhistCalendarSystem';
import Chinese from '@calidy/dayjs-calendarsystems/calendarSystems/ChineseCalendarSystem';
import Coptic from '@calidy/dayjs-calendarsystems/calendarSystems/CopticCalendarSystem';
import Dangi from '@calidy/dayjs-calendarsystems/calendarSystems/DangiCalendarSystem';
import Ethiopian from '@calidy/dayjs-calendarsystems/calendarSystems/EthiopianCalendarSystem';
import EthiopianAmeteAlem from '@calidy/dayjs-calendarsystems/calendarSystems/EthiopianAmeteAlemCalendarSystem';
import Hebrew from '@calidy/dayjs-calendarsystems/calendarSystems/HebrewCalendarSystem';
import Hijri from '@calidy/dayjs-calendarsystems/calendarSystems/HijriCalendarSystem';
import Indian from '@calidy/dayjs-calendarsystems/calendarSystems/IndianCalendarSystem';
import IslamicCivil from '@calidy/dayjs-calendarsystems/calendarSystems/IslamicCivilCalendarSystem';
import IslamicTabular from '@calidy/dayjs-calendarsystems/calendarSystems/IslamicTabularCalendarSystem';
import Japanese from '@calidy/dayjs-calendarsystems/calendarSystems/JapaneseCalendarSystem';
import Mars from '@calidy/dayjs-calendarsystems/calendarSystems/MarsCalendarSystem';
import Persian from '@calidy/dayjs-calendarsystems/calendarSystems/PersianCalendarSystem';
import Roc from '@calidy/dayjs-calendarsystems/calendarSystems/RocCalendarSystem';

const CLASSES = {
  Amazigh, Buddhist, Chinese, Coptic, Dangi, Ethiopian, EthiopianAmeteAlem, Hebrew, Hijri, Indian,
  IslamicCivil, IslamicTabular, Japanese, Mars, Persian, Roc,
};

dayjs.extend(calendarSystems);
export const CALENDARS = supportedCalendars();
CALENDARS.forEach(({ name, className }) => {
  const System = CLASSES[className.replace('CalendarSystem', '')];
  if (System) dayjs.registerCalendarSystem(name, new System());
});

const ISO = 'YYYY-MM-DD';

/** A Gregorian date, such as "2027-01-01", in every calendar. */
export function convertToAll(iso, locale = 'en') {
  return CALENDARS.map(({ name, intlCalendar }) => {
    const date = dayjs(iso).toCalendarSystem(name);
    return {
      name,
      fields: date.format(ISO),
      text: intlCalendar ? formatDate(date, { locale }) : date.format('D MMMM YYYY'),
      // Only for calendars that `Intl` does not know
      isEnglish: !intlCalendar,
    };
  });
}

/** `{ iso }` of a date in a calendar, whose months count from 1, or `{ error }`. */
export function convertToIso(name, year, month, day) {
  const error = findDateError(dayjs.getRegisteredCalendarSystem(name), year, month, day);
  if (error) return { error };
  return { iso: dayjs.fromCalendarSystem(name, year, month, day).format(ISO) };
}

/** `[year, month, day]` of a Gregorian date in a calendar. The month counts from 1. */
export function fieldsOf(name, iso) {
  const date = dayjs(iso).toCalendarSystem(name);
  return [date.year(), date.month() + 1, date.date()];
}

/** The program that converts this date. */
export function codeFor(name, iso) {
  const { className } = CALENDARS.find((calendar) => calendar.name === name);
  const isGregorian = name === 'gregory';
  const [year, month, day] = fieldsOf(name, iso);
  return [
    "import dayjs from 'dayjs';",
    "import calendarSystems from '@calidy/dayjs-calendarsystems';",
    ...(isGregorian ? [] : [`import ${className} from '@calidy/dayjs-calendarsystems/calendarSystems/${className}';`]),
    '',
    'dayjs.extend(calendarSystems);',
    ...(isGregorian ? [] : [`dayjs.registerCalendarSystem('${name}', new ${className}());`]),
    '',
    `const date = dayjs('${iso}').toCalendarSystem('${name}');`,
    `date.format('YYYY-MM-DD');  // '${dayjs(iso).toCalendarSystem(name).format(ISO)}'`,
    '',
    '// And back. Months count from 1 here',
    `dayjs.fromCalendarSystem('${name}', ${year}, ${month}, ${day}).format('YYYY-MM-DD');  // '${convertToIso(name, year, month, day).iso}'`,
  ].join('\n');
}
