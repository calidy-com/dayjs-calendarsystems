/**
 * The calendars of this package. This list imports none of them.
 *
 * @license see LICENSE file included in the project
 * @author Calidy.com, Amir Moradi (https://calidy.com/)
 */

// Name to register it with, class, and calendar of `Intl`
const CALENDARS = [
  ["amazigh", "Amazigh"],
  ["buddhist", "Buddhist", "buddhist"],
  ["chinese", "Chinese", "chinese"],
  ["coptic", "Coptic", "coptic"],
  ["dangi", "Dangi", "dangi"],
  ["ethiopian", "Ethiopian", "ethiopic"],
  ["ethiopian-amete-alem", "EthiopianAmeteAlem", "ethioaa"],
  ["gregory", "Gregory", "gregory"],
  ["hebrew", "Hebrew", "hebrew"],
  ["hijri", "Hijri", "islamic-umalqura"],
  ["indian", "Indian", "indian"],
  ["islamic-civil", "IslamicCivil", "islamic-civil"],
  ["islamic-tabular", "IslamicTabular", "islamic-tbla"],
  ["japanese", "Japanese", "japanese"],
  ["mars", "Mars"],
  ["persian", "Persian", "persian"],
  ["roc", "Roc", "roc"],
];

/**
 * `{ name, className, intlCalendar }` of every calendar. The class is the file name in
 * `calendarSystems/`; `intlCalendar` is undefined for calendars that `Intl` lacks.
 */
export const supportedCalendars = () =>
  CALENDARS.map(([name, prefix, intlCalendar]) => ({
    name,
    className: `${prefix}CalendarSystem`,
    intlCalendar,
  }));
