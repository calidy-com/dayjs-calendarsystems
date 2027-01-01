/**
 * Installs the package as npm would publish it, and uses every import of it: as ES
 * module and as CommonJS, with and without ".js", and from TypeScript.
 *
 *   npm run build && npm run test:package
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const rollup = require('rollup');

const ROOT = path.join(__dirname, '..');
const NAME = '@calidy/dayjs-calendarsystems';
const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'check-package-'));
const modules = path.join(directory, 'node_modules');
const target = path.join(modules, NAME);

const run = (command, args) => execFileSync(command, args, { cwd: directory, stdio: 'pipe', encoding: 'utf8' });
const write = (name, text) => fs.writeFileSync(path.join(directory, name), text);

const filesOf = (folder) => fs.readdirSync(path.join(ROOT, 'types', folder)).map((file) => file.replace('.d.ts', ''));
const CALENDARS = filesOf('calendarSystems').filter((name) => name !== 'CalendarSystemBase');
const HELPERS = filesOf('helpers');

const USE = `
dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem('persian', new PersianCalendarSystem());
const date = dayjs('2027-01-01').toCalendarSystem('persian');
if (formatDate(date, { locale: 'en-GB' }) !== date.format('D MMMM YYYY')) throw new Error('formatDate()');
`;

async function main() {
  // What npm would publish
  const [{ files }] = JSON.parse(execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
  files.forEach((file) => {
    const to = path.join(target, file.path);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(path.join(ROOT, file.path), to);
  });
  fs.cpSync(path.join(ROOT, 'node_modules/dayjs'), path.join(modules, 'dayjs'), { recursive: true, dereference: true });

  const imports = [
    ...CALENDARS.map((name) => [name, `calendarSystems/${name}`]),
    ...HELPERS.map((name) => [name, `helpers/${name}`]),
  ];
  // ES modules
  write('all.mjs', `
import dayjs from 'dayjs';
import calendarSystems from '${NAME}';
${imports.map(([name, file]) => `import * as ${name} from '${NAME}/${file}';\nimport * as ${name}Js from '${NAME}/${file}.js';`).join('\n')}
${imports.map(([name]) => `if (${name} !== ${name}Js) throw new Error('${name}');`).join('\n')}
${CALENDARS.map((name) => `dayjs.extend(calendarSystems); dayjs.registerCalendarSystem('${name}', new ${name}.default());`).join('\n')}
const { PersianCalendarSystem: { default: Persian }, } = { PersianCalendarSystem };
const { formatDate } = intl;
{ const PersianCalendarSystem = Persian; ${USE} }
`);
  run(process.execPath, ['all.mjs']);
  // CommonJS
  write('all.cjs', `
const dayjs = require('dayjs');
const calendarSystems = require('${NAME}');
${CALENDARS.map((name) => `const ${name} = require('${NAME}/calendarSystems/${name}');\nif (${name} !== require('${NAME}/calendarSystems/${name}.js')) throw new Error('${name}');\nnew ${name}();`).join('\n')}
${HELPERS.map((name) => `if (!Object.keys(require('${NAME}/helpers/${name}')).length) throw new Error('${name}');`).join('\n')}
const { formatDate } = require('${NAME}/helpers/intl');
require('${NAME}/package.json');
${USE}
`);
  run(process.execPath, ['all.cjs']);

  // TypeScript, as bundlers and as Node.js resolve it
  const source = `
import dayjs, { Dayjs } from 'dayjs';
import calendarSystems, { type CalendarSystem } from '${NAME}';
import PersianCalendarSystem from '${NAME}/calendarSystems/PersianCalendarSystem';
import { formatDate } from '${NAME}/helpers/intl';
import { getMonthGrid } from '${NAME}/helpers/grid';
${CALENDARS.filter((name) => name !== 'PersianCalendarSystem').map((name) => `import ${name} from '${NAME}/calendarSystems/${name}';\nnew ${name}('en').daysInMonth(2000, 0);`).join('\n')}
${USE}
const name: CalendarSystem = 'persian';
const days: Dayjs[] = getMonthGrid(date, { firstDay: 6 }).flat().map((day) => day.date);
export { name, days };
`;
  ['esm.mts', 'cjs.cts', 'any.ts'].forEach((file) => write(file, source));
  const tsc = path.join(ROOT, 'node_modules/typescript/bin/tsc');
  const options = ['--noEmit', '--strict', '--esModuleInterop', '--target', 'es2022'];
  run(process.execPath, [tsc, ...options, '--module', 'node16', '--moduleResolution', 'node16', 'esm.mts', 'cjs.cts']);
  run(process.execPath, [tsc, ...options, '--module', 'es2022', '--moduleResolution', 'bundler', 'any.ts']);
  run(process.execPath, [tsc, ...options, '--module', 'commonjs', '--moduleResolution', 'node10', 'any.ts']);

  // A bundle has only what it uses
  const bundled = async (code) => {
    write('entry.mjs', code);
    const bundle = await rollup.rollup({
      input: path.join(directory, 'entry.mjs'),
      external: ['dayjs'],
      plugins: [require('@rollup/plugin-node-resolve').nodeResolve({ exportConditions: ['import'] })],
      onwarn: (warning) => { if (warning.code !== 'EMPTY_BUNDLE') throw new Error(warning.message); },
    });
    const { output: [{ modules: used, code: text }] } = await bundle.generate({ format: 'esm' });
    return { text, used: Object.keys(used).filter((id) => used[id].renderedLength).map((id) => path.basename(id)) };
  };
  const unused = await bundled(`import '${NAME}';\nimport { formatDate } from '${NAME}/helpers/intl';\n`);
  if (unused.text.trim()) throw new Error(`Left in a bundle that uses nothing: ${unused.used}`);
  const { used } = await bundled(`import { isWeekend } from '${NAME}/helpers/weeks';\nconsole.log(isWeekend);\n`);
  if (used.sort().join() !== 'entry.mjs,weekTable.mjs,weeks.mjs') throw new Error(`isWeekend() bundles ${used}`);

  console.log(`PASS: ${imports.length} imports, as ES modules, CommonJS and TypeScript. ${files.length} files.`);
}

main()
  .catch((error) => {
    console.error([error.message, error.stdout, error.stderr].filter(Boolean).join('\n'));
    process.exitCode = 1;
  })
  .finally(() => fs.rmSync(directory, { recursive: true, force: true }));
