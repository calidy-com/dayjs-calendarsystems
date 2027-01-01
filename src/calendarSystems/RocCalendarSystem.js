/**
 * Calendar of the Republic of China (Minguo)
 *
 * Used in Taiwan. It has the months of the Gregorian calendar, and the year 1 is 1912.
 * The dates equal ICU ("roc"). The years before 1912 are 0, -1 and so on, where ICU
 * counts back from 1 in another era.
 *
 * @license see LICENSE file included in the project
 * @author Calidy.com, Amir Moradi (https://calidy.com/)
 */
import {
  GREGORIAN_MONTHS,
  gregorianRules,
} from "../calendarUtils/gregorianRules";
import RuleCalendarSystem from "../calendarUtils/RuleCalendarSystem";

const RULES = gregorianRules(-1911);

export default class RocCalendarSystem extends RuleCalendarSystem {
  constructor(locale = "en") {
    super(locale, {
      rules: RULES,
      intlCalendar: "roc",
      englishNames: GREGORIAN_MONTHS,
    });
  }
}
