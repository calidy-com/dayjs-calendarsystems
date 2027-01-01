/**
 * Thai Buddhist calendar
 *
 * The official calendar of Thailand. It has the months of the Gregorian calendar, and
 * years that are 543 higher. The dates equal ICU ("buddhist").
 *
 * Thailand started the year in April until 1940. Like ICU, this calendar always
 * starts it on 1 January.
 *
 * Before 15 October 1582, ICU changes to the months of the Julian calendar, and this
 * calendar does not.
 *
 * @license see LICENSE file included in the project
 * @author Calidy.com, Amir Moradi (https://calidy.com/)
 */
import {
  GREGORIAN_MONTHS,
  gregorianRules,
} from "../calendarUtils/gregorianRules";
import RuleCalendarSystem from "../calendarUtils/RuleCalendarSystem";

const RULES = gregorianRules(543);

export default class BuddhistCalendarSystem extends RuleCalendarSystem {
  constructor(locale = "en") {
    super(locale, {
      rules: RULES,
      intlCalendar: "buddhist",
      englishNames: GREGORIAN_MONTHS,
    });
  }
}
