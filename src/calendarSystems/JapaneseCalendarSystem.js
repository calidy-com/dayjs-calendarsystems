/**
 * Japanese calendar
 *
 * It has the months of the Gregorian calendar and counts years by era, for example
 * Reiwa 9. An era can start on any day of a year, so `year()` is the Gregorian year,
 * and arithmetic works across eras. `getEra()` and `formatDate()` of `helpers/intl`
 * return the era and its year, which they read from `Intl` ("japanese").
 *
 * @license see LICENSE file included in the project
 * @author Calidy.com, Amir Moradi (https://calidy.com/)
 */
import {
  GREGORIAN_MONTHS,
  gregorianRules,
} from "../calendarUtils/gregorianRules";
import RuleCalendarSystem from "../calendarUtils/RuleCalendarSystem";

const RULES = gregorianRules(0);

export default class JapaneseCalendarSystem extends RuleCalendarSystem {
  constructor(locale = "en") {
    super(locale, {
      rules: RULES,
      intlCalendar: "japanese",
      englishNames: GREGORIAN_MONTHS,
    });
  }
}
