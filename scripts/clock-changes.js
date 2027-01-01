#!/usr/bin/env node
/**
 * Compares every hour near every clock change with ICU, in parallel processes. Exits 1 if one of
 * them fails.
 *
 *   MATRIX_ZONE=Europe/London node scripts/clock-changes.js    one time zone of the process
 *   node scripts/clock-changes.js                              all of them, which takes hours
 */
const { spawn } = require('child_process');
const os = require('os');
const { PROCESS_ZONES, TARGET_ZONES } = require('./icu-crosscheck/checks');

const zones = process.env.MATRIX_ZONE ? [process.env.MATRIX_ZONE] : PROCESS_ZONES;
const cases = ['persian', 'islamic'].flatMap((calendar) => zones.flatMap((zone) =>
  TARGET_ZONES.map((target) => ({
    MATRIX_EVERY: '1', MATRIX_ZONE: zone, MATRIX_TARGET: target, MATRIX_CALENDAR: calendar,
  }))));
const total = cases.length;
const jest = require.resolve('jest/bin/jest');
let passed = 0;

const run = (one) => new Promise((resolve) => {
  const name = `${one.MATRIX_CALENDAR}, process in ${one.MATRIX_ZONE}, object in ${one.MATRIX_TARGET}`;
  const started = Date.now();
  const child = spawn(process.execPath, [jest, '--coverage=false', '--runInBand', 'clockChangeMatrix'], {
    env: { ...process.env, ...one }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  [child.stdout, child.stderr].forEach((stream) => stream.on('data', (chunk) => { output += chunk; }));
  child.on('close', (code) => {
    // One test, which ran. A name that matches nothing must not count as a success.
    const isPassed = code === 0 && /^Tests: +1 passed, 1 total$/m.test(output);
    if (isPassed) passed += 1;
    console.log(`${isPassed ? 'PASS' : 'FAIL'} ${name}, ${Math.round((Date.now() - started) / 1000)} s`);
    if (!isPassed) console.log(output);
    resolve();
  });
});
const work = async () => {
  while (cases.length) await run(cases.shift()); // eslint-disable-line no-await-in-loop
};

Promise.all(Array.from({ length: os.availableParallelism() }, work)).then(() => {
  console.log(`${passed} of ${total} passed`);
  process.exitCode = passed === total ? 0 : 1;
});
