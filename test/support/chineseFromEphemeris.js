/**
 * The Chinese calendar from the positions of the sun and the moon, with the rules of the
 * standard GB/T 33661-2017: a month starts on the day of the new moon, month 11 has the
 * winter solstice, and if there are 13 months between two solstices, the first
 * without a major solar term is the leap month.
 */
const {
  SearchMoonPhase,
  SearchSunLongitude,
} = require("astronomy-engine");

const MS_PER_DAY = 86400000;
// Since 1929 the calendar is that of UTC+8. Before, it was the mean time of Beijing.
const CHANGE = Date.UTC(1928, 11, 31, 16);
const offsetAt = (time) =>
  time < CHANGE ? ((7 * 60 + 45) * 60 + 40) * 1000 : 8 * 3600000;
const dayOf = ({ date }) =>
  Math.floor((date.getTime() + offsetAt(date.getTime())) / MS_PER_DAY);

/** `[{ start, month, isLeap }]`, where `start` is days since 1970-01-01. */
module.exports = function chineseFromEphemeris(from, to) {
  const before = new Date(Date.UTC(from - 2, 10, 1));
  const end = Date.UTC(to + 2, 0, 1);

  const months = [];
  let moon = SearchMoonPhase(0, before, 40);
  while (moon.date < end) {
    months.push({ start: dayOf(moon), longitudes: [], isLeap: false });
    moon = SearchMoonPhase(0, moon.AddDays(25), 10);
  }
  let longitude = 270;
  let term = SearchSunLongitude(longitude, before, 60);
  let index = 0;
  while (term.date < end) {
    const day = dayOf(term);
    while (months[index + 1]?.start <= day) index += 1;
    if (months[index].start <= day) months[index].longitudes.push(longitude);
    longitude = (longitude + 30) % 360;
    term = SearchSunLongitude(longitude, term.AddDays(20), 25);
  }

  const solstices = months.flatMap(({ longitudes }, i) =>
    longitudes.includes(270) ? [i] : [],
  );
  solstices.slice(1).forEach((next, i) => {
    const between = months.slice(solstices[i], next);
    const leap =
      between.length === 13
        ? between.findIndex(({ longitudes }) => !longitudes.length)
        : -1;
    between.forEach((month, n) => {
      const number = 11 + n - (leap >= 0 && n >= leap ? 1 : 0);
      month.month = ((number - 1) % 12) + 1;
      month.isLeap = n === leap;
    });
  });
  const [first, last] = [from, to + 1].map(
    (year) => Date.UTC(year, 0, 1) / MS_PER_DAY,
  );
  return months
    .filter(({ start }) => start >= first && start < last)
    .map(({ start, month, isLeap }) => ({ start, month, isLeap }));
};
