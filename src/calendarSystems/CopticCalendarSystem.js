/**
 * Coptic calendar
 *
 * The calendar of the Coptic Orthodox Church. It has the year and the leap years of the
 * Ethiopian calendar, and counts from 284 CE (the Era of the Martyrs). The dates equal
 * ICU ("coptic").
 *
 * @license see LICENSE file included in the project
 * @author Calidy.com, Amir Moradi (https://calidy.com/)
 */
import { ethiopicRules } from "../calendarUtils/ethiopicRules";
import RuleCalendarSystem from "../calendarUtils/RuleCalendarSystem";

const MONTH_NAMES = [
  "Tout",
  "Baba",
  "Hator",
  "Kiahk",
  "Toba",
  "Amshir",
  "Baramhat",
  "Baramouda",
  "Bashans",
  "Paona",
  "Epep",
  "Mesra",
  "Nasie",
];

const RULES = ethiopicRules(-276);

export default class CopticCalendarSystem extends RuleCalendarSystem {
  constructor(locale = "en") {
    super(locale, {
      rules: RULES,
      intlCalendar: "coptic",
      englishNames: MONTH_NAMES,
    });
  }
}
