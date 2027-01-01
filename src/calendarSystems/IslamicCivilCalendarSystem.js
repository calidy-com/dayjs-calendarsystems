/**
 * Islamic civil calendar
 *
 * A tabular calendar: its months follow a fixed cycle of 30 years, and not the moon or
 * an announcement. It starts on Friday 16 July 622 (Julian). The dates equal ICU
 * ("islamic-civil").
 *
 * For dates in Saudi Arabia use the Umm al-Qura calendar, `HijriCalendarSystem`. Dates
 * that depend on seeing the new moon can differ from both by a day or two.
 *
 * @license see LICENSE file included in the project
 * @author Calidy.com, Amir Moradi (https://calidy.com/)
 */
import {
  CIVIL_EPOCH,
  ISLAMIC_MONTHS,
  islamicRules,
} from "../calendarUtils/islamicRules";
import RuleCalendarSystem from "../calendarUtils/RuleCalendarSystem";

const RULES = islamicRules(CIVIL_EPOCH);

export default class IslamicCivilCalendarSystem extends RuleCalendarSystem {
  constructor(locale = "en") {
    super(locale, {
      rules: RULES,
      intlCalendar: "islamic-civil",
      englishNames: ISLAMIC_MONTHS,
    });
  }
}
