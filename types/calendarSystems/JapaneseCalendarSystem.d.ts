import RuleCalendarSystem from '../calendarUtils/RuleCalendarSystem';

/** The Japanese calendar. `year()` is the Gregorian year; `getEra()` of `helpers/intl` has the era. */
export default class JapaneseCalendarSystem extends RuleCalendarSystem {
    constructor(locale?: string);
}
