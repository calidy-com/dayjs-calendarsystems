/**
 * Dangi Calendar System
 *
 * @file DangiCalendarSystem.js
 * @project dayjs-calendarsystems
 * @license see LICENSE file included in the project
 * @author Calidy.com, Amir Moradi (https://calidy.com/)
 * @description Korean lunisolar calendar. It has the rules of the Chinese calendar
 * but is computed for Seoul, so a month can start on another day.
 */
import ChineseCalendarSystem from "./ChineseCalendarSystem";

export default class DangiCalendarSystem extends ChineseCalendarSystem {
  constructor(locale = "en") {
    super(locale, { intlCalendar: "dangi" });
  }
}
