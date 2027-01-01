#!/usr/bin/env node
/**
 * Compares a built package with ICU and exits 1 on any mismatch.
 *
 *   npm run build && npm run crosscheck
 *   node scripts/icu-crosscheck --lib <dir>   another build of the package
 *   node scripts/icu-crosscheck --verbose     with examples of each mismatch
 *
 * `TZ` is read when a process starts, so each time zone gets its own process.
 */
const path = require('path');
const { spawn } = require('child_process');
const { hasCalendar } = require('./oracle');
const checks = require('./checks');

const args = process.argv.slice(2);
const lib = path.resolve(
  args.includes('--lib') ? args[args.indexOf('--lib') + 1] : path.join(__dirname, '../..')
);

/** All checks in the zone of this process: `{ calendar: { check: { checked, mismatches } } }`. */
function run() {
  const load = (file) => {
    const module = require(path.join(lib, file));
    return module.default || module;
  };
  const dayjs = require('dayjs');
  dayjs.extend(require('dayjs/plugin/utc'));
  dayjs.extend(require('dayjs/plugin/timezone'));
  const options = args.includes('--options') ? JSON.parse(args[args.indexOf('--options') + 1]) : undefined;
  dayjs.extend(load('dayjs-calendarsystems.cjs.min.js'), options);
  const report = {};
  checks.CALENDARS.filter((c) => hasCalendar(c.id)).forEach((calendar) => {
    const System = load(`calendarSystems/${calendar.className}.js`);
    dayjs.registerCalendarSystem(calendar.name, new System('en', calendar.options));
    report[calendar.id] = {
      ...checks.checkSystem(new System('en', calendar.options), calendar),
      ...checks.checkFactory(dayjs, calendar),
      ...checks.checkInstances(dayjs, calendar),
      ...(calendar.onlyLocal ? {} : checks.checkZones(dayjs, calendar)),
      ...(calendar.onlyLocal ? {} : checks.checkZonedArithmetic(dayjs, calendar)),
    };
  });
  return report;
}

/** Runs this file again in another time zone. */
const runIn = (TZ) => new Promise((resolve, reject) => {
  const child = spawn(process.execPath, [__filename, '--child', ...args], {
    env: { ...process.env, TZ }, stdio: ['ignore', 'pipe', 'inherit'],
  });
  let output = '';
  child.stdout.on('data', (chunk) => { output += chunk; });
  child.on('close', (code) => (code ? reject(new Error(`${TZ} failed`)) : resolve(JSON.parse(output))));
});

async function main() {
  const results = await Promise.all(checks.TIME_ZONES.map(runIn));
  let total = 0;
  console.log(`Node ${process.version}, ICU ${process.versions.icu}. Mismatches / checks by time zone of the process.`);
  Object.keys(results[0]).forEach((id) => {
    console.log(`\n${id.padEnd(38)}${checks.TIME_ZONES.map((z) => z.padStart(17)).join('')}`);
    Object.keys(results[0][id]).forEach((name) => {
      const rows = results.map((r) => r[id][name]);
      total += rows.reduce((sum, r) => sum + r.mismatches, 0);
      console.log(`  ${name.padEnd(36)}${rows.map((r) => `${r.mismatches}/${r.checked}`.padStart(17)).join('')}`);
      const bad = rows.find((r) => r.mismatches);
      if (bad && args.includes('--verbose')) bad.examples.forEach((e) => console.log(`      ${e}`));
    });
  });
  console.log(total ? `\nFAIL: ${total} mismatches with ICU.` : '\nPASS: the library equals ICU.');
  process.exitCode = total ? 1 : 0;
}

if (args.includes('--child')) {
  console.log = () => {};
  process.stdout.write(JSON.stringify(run()));
} else {
  main().catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
}
