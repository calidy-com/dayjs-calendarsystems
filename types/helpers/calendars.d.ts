export interface SupportedCalendar {
  /** The name to register it with. */
  name: string;
  /** The class, which is the file name in `calendarSystems/`. */
  className: string;
  /** The calendar of `Intl`, or undefined if `Intl` does not have it. */
  intlCalendar: string | undefined;
}

/** The calendars of this package. It imports none of them. */
export function supportedCalendars(): SupportedCalendar[];
