/**
 * Islamic tabular calendar, astronomical epoch
 *
 * Like the civil calendar, but it starts a day earlier, on Thursday 15 July 622
 * (Julian). So its dates are always one day ahead. The dates equal ICU ("islamic-tbla").
 *
 * @license see LICENSE file included in the project
 * @author Calidy.com, Amir Moradi (https://calidy.com/)
 */
import {
  ASTRONOMICAL_EPOCH,
  ISLAMIC_MONTHS,
  islamicRules,
} from "../calendarUtils/islamicRules";
import RuleCalendarSystem from "../calendarUtils/RuleCalendarSystem";

const RULES = islamicRules(ASTRONOMICAL_EPOCH);

export default class IslamicTabularCalendarSystem extends RuleCalendarSystem {
  constructor(locale = "en") {
    super(locale, {
      rules: RULES,
      intlCalendar: "islamic-tbla",
      englishNames: ISLAMIC_MONTHS,
    });
  }
}
