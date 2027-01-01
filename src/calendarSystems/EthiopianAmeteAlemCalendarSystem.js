/**
 * Ethiopian calendar, Amete Alem era
 *
 * The Ethiopian calendar with years since the creation of the world, which are 5500
 * higher. The dates equal ICU ("ethioaa").
 *
 * @license see LICENSE file included in the project
 * @author Calidy.com, Amir Moradi (https://calidy.com/)
 */
import { ethiopicRules } from "../calendarUtils/ethiopicRules";
import RuleCalendarSystem from "../calendarUtils/RuleCalendarSystem";

const MONTH_NAMES = [
  "Meskerem",
  "Tekemt",
  "Hedar",
  "Tahsas",
  "Ter",
  "Yekatit",
  "Megabit",
  "Miazia",
  "Genbot",
  "Sene",
  "Hamle",
  "Nehasse",
  "Pagumen",
];

const RULES = ethiopicRules(5500);

export default class EthiopianAmeteAlemCalendarSystem extends RuleCalendarSystem {
  constructor(locale = "en") {
    super(locale, {
      rules: RULES,
      intlCalendar: "ethioaa",
      englishNames: MONTH_NAMES,
    });
  }
}
