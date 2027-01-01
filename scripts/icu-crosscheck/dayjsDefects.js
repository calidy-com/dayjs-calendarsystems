#!/usr/bin/env node
/**
 * What Day.js itself gets wrong close to clock changes, without this plugin.
 *
 * `dayjsDefects.json` lists it for each zone of the process and each zone of the
 * object. The comparison with ICU fails if one case more or one less is found, so
 * that no mistake of the plugin can pass for one of Day.js.
 *
 *   node scripts/icu-crosscheck/dayjsDefects.js <folder of Day.js 1.11.12> <of 1.11.23>
 *
 * writes the file again, for example after a change of the time zone data.
 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { clockChanges, offsetAt, instantsOf } = require('./oracle');

const FILE = path.join(__dirname, 'dayjsDefects.json');
const HOUR = 3600000;
const VIEW = 'YYYY-MM-DD HH:mm:ss.SSS';

/** Zones of the process, and zones of the objects. */
const PROCESS_ZONES = [
  'UTC', 'Europe/London', 'America/Sao_Paulo', 'Asia/Tehran', 'Pacific/Auckland', 'Australia/Lord_Howe',
];
const TARGET_ZONES = ['UTC', 'Asia/Tehran', 'Asia/Riyadh', 'Europe/Paris', 'Asia/Kolkata', 'Australia/Lord_Howe'];

/** Since 1.11.22, objects in a zone keep its exact offset, so that other cases go wrong. */
const familyOf = (version) => {
  const [major, minor, patch] = version.split('.').map(Number);
  if (major !== 1 || minor !== 11) throw new Error(`Day.js ${version}: run dayjsDefects.js for it first`);
  return patch >= 22 ? '1.11.22 and later' : '1.11.21 and earlier';
};

/**
 * Instants at which a mistake about a clock change shows: every hour within two
 * days of each clock change of the zones since 1948, every half hour and the last
 * millisecond close to it, and a spread over 1900–1947, when offsets had seconds.
 */
const instantsNearClockChanges = (zones) => {
  const instants = new Set();
  zones.forEach((zone) => clockChanges(zone).forEach(({ at }) => {
    if (at < Date.UTC(1948, 0, 1) || at > Date.UTC(2037, 0, 1)) return;
    for (let hour = -48; hour <= 48; hour += 1) instants.add(at + hour * HOUR);
    for (let half = -5; half <= 5; half += 2) instants.add(at + (half * HOUR) / 2);
    instants.add(at - 1);
  }));
  for (let t = Date.UTC(1900, 0, 1); t < Date.UTC(1948, 0, 1); t += 9 * 24 * HOUR + 19043456) instants.add(t);
  return [...instants].sort((a, b) => a - b);
};

/** Gregorian date and time in a zone, according to ICU, like `format(VIEW)`. */
const gregorianAt = (zone, instant) =>
  new Date(instant + offsetAt(zone, instant)).toISOString().slice(0, -1).replace('T', ' ');

const identity = (d) => [+d.$d, d.$offset, d.$u, d.$ms, d.$x.$localOffset].join();

/**
 * The two ways to an object in a zone, and what is wrong with them:
 *
 * - `twins`: the clock of the process skips a time, and `.tz(zone)` gives the same
 *   object for two instants.
 * - `misread`: `dayjs.tz(text, zone)` takes a time next to a clock change for one that
 *   the clock skips, and moves it.
 * - `wrongTime`: the object of `.tz(zone)` shows another time than the zone had.
 * - `wrongInstant`: its `valueOf()` is not the instant that it was made from.
 */
const inspect = (dayjs, zone, instant) => {
  const converted = dayjs(instant).tz(zone);
  const twin = [-HOUR, HOUR, -HOUR / 2, HOUR / 2, -2 * HOUR, 2 * HOUR].map((distance) => instant + distance)
    .find((other) => identity(dayjs(other).tz(zone)) === identity(converted));
  // From whole seconds: dayjs.tz() reads fractions of a second before 1970 a second late.
  const second = Math.floor(instant / 1000) * 1000;
  const parsed = dayjs.tz(gregorianAt(zone, second).slice(0, 19), zone);
  const meant = parsed.$offset === undefined ? +parsed.$d
    : Math.round(parsed.$d - (parsed.$offset + parsed.$x.$localOffset) * 60000);
  return {
    converted,
    parsed,
    defects: {
      twins: twin !== undefined,
      misread: !instantsOf(zone, second + offsetAt(zone, second)).includes(meant),
      wrongTime: converted.format(VIEW) !== gregorianAt(zone, instant),
      wrongInstant: converted.valueOf() !== instant,
    },
  };
};

/** Collects the defects of many instants in the form of the file. */
class Defects {
  constructor() {
    this.found = { twins: [], misread: [], wrongTime: [], wrongInstant: [] };
  }

  add(instant, defects) {
    Object.keys(this.found).forEach((name) => {
      if (defects[name]) this.found[name].push(new Date(instant).toISOString());
    });
  }

  /** Lists of instants; of the long ones, which the plugin does not rely on, a hash. */
  summary() {
    const digest = (list) =>
      `${list.length} ${crypto.createHash('sha256').update(list.join()).digest('hex').slice(0, 16)}`;
    const { twins, misread, wrongTime, wrongInstant } = this.found;
    return { twins, misread, wrongTime: digest(wrongTime), wrongInstant: digest(wrongInstant) };
  }
}

/** The expected defects, or those of a sample of the instants. */
const expectedDefects = (version, processZone, zone) =>
  JSON.parse(fs.readFileSync(FILE, 'utf8'))[familyOf(version)][processZone][zone];

module.exports = {
  PROCESS_ZONES, TARGET_ZONES, HOUR, VIEW, Defects, expectedDefects, inspect, instantsNearClockChanges,
};

/** All zones of the objects, in the zone of this process. */
const measure = (folder) => {
  const dayjs = require(folder);
  dayjs.extend(require(path.join(folder, 'plugin/utc')));
  dayjs.extend(require(path.join(folder, 'plugin/timezone')));
  return Object.fromEntries(TARGET_ZONES.map((zone) => {
    const defects = new Defects();
    instantsNearClockChanges([process.env.TZ, zone])
      .forEach((instant) => defects.add(instant, inspect(dayjs, zone, instant).defects));
    return [zone, defects.summary()];
  }));
};

const measureIn = (TZ, folder) => new Promise((resolve, reject) => {
  const child = spawn(process.execPath, [__filename, '--child', folder], {
    env: { ...process.env, TZ }, stdio: ['ignore', 'pipe', 'inherit'],
  });
  let output = '';
  child.stdout.on('data', (chunk) => { output += chunk; });
  child.on('close', (code) => (code ? reject(new Error(`${TZ} failed`)) : resolve([TZ, JSON.parse(output)])));
});

async function main(folders) {
  const result = {};
  for (const folder of folders.map((name) => path.resolve(name))) {
    const { version } = require(path.join(folder, 'package.json'));
    result[familyOf(version)] = Object.fromEntries(
      await Promise.all(PROCESS_ZONES.map((zone) => measureIn(zone, folder)))
    );
  }
  fs.writeFileSync(FILE, `${JSON.stringify(result, null, 1)}\n`);
}

if (require.main === module) {
  const [first, ...rest] = process.argv.slice(2);
  if (first === '--child') process.stdout.write(JSON.stringify(measure(rest[0])));
  else {
    main([first, ...rest]).catch((e) => {
      console.error(e);
      process.exitCode = 1;
    });
  }
}
