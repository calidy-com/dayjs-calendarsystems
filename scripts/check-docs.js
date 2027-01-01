/**
 * Runs every code sample of the documentation against the built package, and compares
 * the results written next to the code.
 *
 *   npm run build && npm run test:docs
 *
 * Samples of a page run in their order and see what the samples before them declared.
 *
 * - `expression; // 'result'` is compared. So are `const a = expression; // 'result'` and
 *   `console.log(expression); // 'result'`. A comment after the result is allowed:
 *   `// 6, Saturday`. Comments that do not start like a value are only text.
 * - `expression; // throws RangeError` must throw it.
 * - A sample that starts with `// name.js` is a file, which other samples can import.
 * - ```html Name {"prop":1}``` is what the component in the file `Name` writes.
 * - ```javascript TZ=Europe/London``` runs in that time zone.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const esbuild = require('esbuild');
const { supportedCalendars } = require('../helpers/calendars');
const { icuMonths } = require('./icu-crosscheck/oracle');
const { CALENDARS } = require('./icu-crosscheck/checks');
const {
  PROCESS_ZONES, TARGET_ZONES, instantsNearClockChanges,
} = require('./icu-crosscheck/dayjsDefects');
const defects = require('./icu-crosscheck/dayjsDefects.json');

const ROOT = path.join(__dirname, '..');
const NAME = '@calidy/dayjs-calendarsystems';
const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'check-docs-'));

const problems = [];
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const pagesIn = (folder) => fs.readdirSync(path.join(ROOT, folder), { withFileTypes: true })
  .flatMap((entry) => {
    const name = path.join(folder, entry.name);
    if (entry.isDirectory()) return pagesIn(name);
    return entry.name.endsWith('.md') ? [name] : [];
  });
const PAGES = ['README.md', 'examples/README.md', ...pagesIn('docs')];

/** `{ language, info, code, line }` of every fenced block. */
function samplesOf(text) {
  return [...text.matchAll(/^```(\w+)([^\n]*)\n([\s\S]*?)^```$/gm)].map((match) => ({
    language: match[1],
    info: match[2].trim(),
    code: match[3],
    line: text.slice(0, match.index).split('\n').length + 1,
  }));
}

const LOOKS_LIKE_VALUE = /^(['"[{]|-?\d|(true|false|null|undefined)\b|throws )/;

/** The source of the value at the start of a comment. */
function valueIn(comment) {
  const ends = [...comment.matchAll(/$|(?=[,:] | \()/g)].map(({ index }) => index).reverse();
  return ends.map((end) => comment.slice(0, end)).find((source) => {
    try {
      // eslint-disable-next-line no-new-func
      new Function(`return (${source})`)();
      return true;
    } catch {
      return false;
    }
  });
}

/** Turns the comments with results into comparisons. */
function withChecks(code, page, firstLine) {
  return code.split('\n').map((line, index) => {
    const where = `${page}:${firstLine + index}`;
    const match = /^(\s*)(.*?);?\s*\/\/ (.*)$/.exec(line);
    if (!match || !match[2] || !LOOKS_LIKE_VALUE.test(match[3])) return line;
    const [, indent, statement, comment] = match;
    if (!/;\s*\/\/ /.test(line)) {
      problems.push(`${where}: a result must follow a whole statement`);
      return line;
    }
    const assigned = /^(?:const|let) (\w+) = /.exec(statement);
    const logged = /^console\.log\((.*)\)$/.exec(statement);
    const expression = logged ? logged[1] : statement;
    const place = JSON.stringify(where);
    const error = /^throws (\w+)/.exec(comment);
    if (error) return `${indent}await $throws(() => ${expression}, "${error[1]}", ${place});`;
    const value = valueIn(comment);
    if (value === undefined) {
      problems.push(`${where}: cannot read the result ${comment}`);
      return line;
    }
    if (assigned) return `${indent}${statement}; $check(${assigned[1]}, ${value}, ${place});`;
    return `${indent}$check(${expression}, ${value}, ${place});`;
  }).join('\n');
}

const RUNTIME = `
import assert from 'node:assert/strict';
let $count = 0;
const $check = (actual, expected, where) => {
  $count += 1;
  // Without prototypes and methods, as they are written in a comment.
  const plain = (value) => (value && typeof value === 'object' ? JSON.parse(JSON.stringify(value)) : value);
  try { assert.deepEqual(plain(actual), plain(expected)); } catch {
    $fail(where + ': ' + JSON.stringify(plain(actual)) + ' instead of ' + JSON.stringify(expected));
  }
};
const $throws = async (run, name, where) => {
  $count += 1;
  try { await run(); } catch (error) {
    if (error.name !== name) $fail(where + ': throws ' + error.name);
    return;
  }
  $fail(where + ': does not throw');
};
const $fail = (message) => { process.stdout.write('FAIL ' + message + '\\n'); process.exitCode = 1; };
console.log = () => {};
console.table = () => {};
`;

const toJs = (code, loader) => esbuild.transformSync(code, {
  loader, jsx: 'automatic', format: 'esm', target: 'node20',
}).code;

/** Compiles a component or a module for the server. */
function compileFile(name, code) {
  if (name.endsWith('.vue')) {
    const { parse, compileScript } = require('@vue/compiler-sfc');
    const { descriptor, errors } = parse(code, { filename: name });
    if (errors.length) throw errors[0];
    return compileScript(descriptor, {
      id: name, inlineTemplate: true, templateOptions: { ssr: true, ssrCssVars: [] },
    }).content;
  }
  if (name.endsWith('.svelte')) {
    return require('svelte/compiler').compile(code, { generate: 'server', filename: name }).js.code;
  }
  return toJs(code, name.split('.').pop());
}

const RENDERERS = {
  jsx: `import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
const html = renderToStaticMarkup(Component.constructor.name === 'AsyncFunction' ? await Component(props) : createElement(Component, props));`,
  vue: `import { createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';
const html = await renderToString(createSSRApp(Component, props));`,
  svelte: `import { render } from 'svelte/server';
const html = render(Component, { props }).body;`,
};
const tidy = (html) => html.replace(/<!--.*?-->/g, '').replace(/\s+/g, ' ').replace(/> | </g, (s) => s.trim()).trim();

/** Runs a file in a process of its own and returns how many results it compared. */
function run(file, code, page, TZ) {
  fs.writeFileSync(path.join(directory, file), code);
  const { status, stdout, stderr } = spawnSync(process.execPath, [file], {
    cwd: directory, encoding: 'utf8', env: { ...process.env, ...(TZ ? { TZ } : {}) },
  });
  const failures = stdout.split('\n').filter((line) => line.startsWith('FAIL ')).map((line) => line.slice(5));
  problems.push(...failures);
  if (status && !failures.length) problems.push(`${page}: ${stderr.trim()}`);
  return Number(/^COUNT (\d+)$/m.exec(stdout)?.[1] ?? 0);
}

function checkPage(page, index) {
  const samples = samplesOf(read(page));
  const imports = new Set();
  const parts = {};
  let compared = 0;
  const components = [];
  // The files of a page, such as those of a component
  const fileName = (name) => `${index}-${name.replace(/\.(vue|svelte|jsx)$/, '.$1.mjs')}`;
  const linked = (code) => code.replace(/(from|import) (['"])\.\/([\w-]+\.\w+)\2/g, (_, word, quote, name) => `${word} './${fileName(name).replace(/\.js$/, '.mjs')}'`);

  samples.forEach(({ language, info, code, line }) => {
    if (language === 'html') {
      components.push({ info, html: code, line });
      return;
    }
    if (!['javascript', 'typescript', 'jsx', 'vue', 'svelte'].includes(language)) return;
    const file = /^(?:\/\/|<!--) ([\w-]+\.(?:js|jsx|vue|svelte))\b/.exec(code);
    if (file) {
      const source = code.replace(/^<!--.*?-->\n/, '');
      fs.writeFileSync(
        path.join(directory, fileName(file[1]).replace(/\.js$/, '.mjs')),
        linked(compileFile(file[1], source)),
      );
      return;
    }
    const zone = /TZ=(\S+)/.exec(info)?.[1] ?? '';
    // It continues the samples without a time zone.
    if (zone && !parts[zone]) parts[zone] = [...(parts[''] ?? [])];
    const checked = withChecks(code, page, line);
    const js = language === 'typescript' ? esbuild.transformSync(checked, { loader: 'ts', target: 'node20', tsconfigRaw: { compilerOptions: { verbatimModuleSyntax: true } } }).code : checked;
    const body = js.replace(/^import [\s\S]*?['"];$/gm, (statement) => {
      imports.add(linked(statement));
      return '';
    });
    parts[zone] = parts[zone] ?? [];
    parts[zone].push(body);
  });

  Object.entries(parts).forEach(([zone, bodies]) => {
    // Each sample is a block inside the one before, so it can use and redeclare its names.
    const code = `${[...imports].join('\n')}\n${RUNTIME}\n${bodies.map((body) => `{\n${body}\n`).join('')}${'}'.repeat(bodies.length)}
process.stdout.write('COUNT ' + $count + '\\n');\n`;
    compared += run(`${index}-page${zone.replace(/\W/g, '')}.mjs`, code, page, zone);
  });
  components.forEach(({ info, html, line }, number) => {
    const [, name, props] = /^(\S+) (.*)$/.exec(info) || [];
    if (!name) {
      problems.push(`${page}:${line}: the component and its props are missing`);
      return;
    }
    const kind = name.split('.').pop();
    compared += run(`${index}-render${number}.mjs`, `import Component from './${fileName(name)}';
const props = ${props};
${RENDERERS[kind]}
const tidy = ${tidy};
${RUNTIME}
// "…" stands for the parts that the page leaves out.
const parts = tidy(${JSON.stringify(html)}).split('…').map((part) => part.trim());
const written = tidy(html);
const hasAll = parts.reduce((from, part) => (from < 0 ? from : written.indexOf(part, from)), 0) >= 0;
$check(parts.length > 1 && hasAll ? '' : written, parts.length > 1 && hasAll ? '' : parts.join('…'), ${JSON.stringify(`${page}:${line}`)});
process.stdout.write('COUNT ' + $count + '\\n');\n`, page);
  });
  return { page, samples: samples.length, compared };
}

/** The numbers about the comparison with ICU. */
function checkNumbers() {
  const expectText = (page, text) => {
    if (!read(page).replace(/\s+/g, ' ').includes(text)) problems.push(`${page}: "${text}" is missing`);
  };
  const names = Object.fromEntries(supportedCalendars().map(({ name, className }) => [className, name]));
  CALENDARS.forEach(({ id, className, from, to }) => {
    const days = icuMonths(id, from, to).reduce((sum, month) => sum + month.length, 0);
    expectText(`docs/calendars/${names[className]}.md`, `${days.toLocaleString('en')} days`);
  });
  const instants = PROCESS_ZONES.flatMap((zone) =>
    TARGET_ZONES.map((target) => instantsNearClockChanges([zone, target]).length))
    .reduce((sum, count) => sum + count, 0);
  const sumOf = (version, kind) => Object.values(defects[version]).flatMap(Object.values)
    .reduce((sum, { [kind]: found }) => sum + (Array.isArray(found) ? found.length : parseInt(found, 10)), 0);
  const limits = 'docs/time-zones.md';
  expectText(limits, `${instants.toLocaleString('en')} objects`);
  const versions = Object.keys(defects);
  const row = (kind) => versions.map((version) => sumOf(version, kind).toLocaleString('en')).join(' | ');
  ['wrongTime', 'wrongInstant', 'twins', 'misread'].forEach((kind) => expectText(limits, `| ${row(kind)} |`));
}

/** Links between the pages, and to headings in them. */
function checkLinks() {
  const anchorsOf = (text) => [...text.replace(/^```[\s\S]*?^```$/gm, '').matchAll(/^#+ (.*)$/gm)]
    .map(([, title]) => title.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-'));
  PAGES.concat('CONTRIBUTING.md').forEach((page) => {
    const text = read(page).replace(/^```[\s\S]*?^```$/gm, '');
    [...text.matchAll(/\]\(([^)\s]+)\)|href="([^"]+)"/g)].map((match) => match[1] || match[2])
      .filter((link) => !/^(https?|mailto):/.test(link))
      .forEach((link) => {
        const [file, anchor] = link.split('#');
        const target = file ? path.join(path.dirname(page), file) : page;
        if (!fs.existsSync(path.join(ROOT, target))) problems.push(`${page}: no file ${link}`);
        else if (anchor && !anchorsOf(read(target)).includes(anchor)) problems.push(`${page}: no heading ${link}`);
      });
  });
  // The changelog of 3.0.0, which is made from the commits, sends readers to this part of the README.
  if (!anchorsOf(read('README.md')).includes('from-version-2-to-3')) problems.push('README.md: no heading "From version 2 to 3"');
}

/** The page of the examples: every calendar there and back, and the code that it shows. */
function checkPlayground() {
  const convert = JSON.stringify(path.join(ROOT, 'examples/playground/convert.mjs'));
  const list = spawnSync(process.execPath, ['--input-type=module', '-e', `
    import { CALENDARS, codeFor, convertToAll, convertToIso, fieldsOf } from ${convert};
    const dates = ['1999-12-31', '2024-02-29', '2027-01-01'];
    console.log(JSON.stringify(dates.flatMap((iso) => convertToAll(iso).map(({ name, text }) => ({
      name, iso, text, back: convertToIso(name, ...fieldsOf(name, iso)).iso, code: codeFor(name, iso),
    })))));
  `], { encoding: 'utf8', cwd: ROOT });
  if (list.status) {
    problems.push(`examples/playground: ${list.stderr}`);
    return;
  }
  const rows = JSON.parse(list.stdout);
  if (rows.length !== 3 * supportedCalendars().length) problems.push('examples/playground: a calendar is missing');
  rows.forEach(({ name, iso, text, back, code }) => {
    if (!text) problems.push(`examples/playground: no text for ${name}`);
    // One day of 37 on Mars has the date of the day before.
    if (back !== iso && name !== 'mars') problems.push(`examples/playground: ${iso} in ${name} gives ${back}`);
  });
  // The code for one date, as a page of samples
  const samples = rows.filter(({ iso }) => iso === '2027-01-01').map(({ name, code }) => [`playground-${name}`, code]);
  samples.forEach(([page, code]) => {
    const imports = code.split('\n').filter((line) => line.startsWith('import')).join('\n');
    const body = code.split('\n').filter((line) => !line.startsWith('import')).join('\n');
    const compared = run(`${page}.mjs`, `${imports}\n${RUNTIME}\n${withChecks(body, page, 1)}
process.stdout.write('COUNT ' + $count + '\\n');\n`, page);
    if (compared !== 2) problems.push(`${page}: ${compared} results instead of 2`);
  });
  const script = spawnSync(process.execPath, ['examples/all-calendars.mjs', '2027-01-01'], { encoding: 'utf8', cwd: ROOT });
  if (!script.stdout.includes('Dey 11, 1405')) problems.push(`examples/all-calendars.mjs: ${script.stderr}`);
}

try {
  const modules = path.join(directory, 'node_modules');
  fs.mkdirSync(path.join(modules, '@calidy'), { recursive: true });
  fs.symlinkSync(ROOT, path.join(modules, NAME), 'dir');
  ['dayjs', 'react', 'react-dom', 'vue', 'svelte'].forEach((name) =>
    fs.symlinkSync(path.join(ROOT, 'node_modules', name), path.join(modules, name), 'dir'));
  const only = process.argv[2];
  // The signatures in the reference are not samples. A test compares them with the types.
  const results = PAGES.filter((page) => page !== 'docs/api.md' && (!only || page.includes(only))).map(checkPage);
  results.forEach(({ page, samples, compared }) =>
    console.log(`${page.padEnd(44)}${String(samples).padStart(4)} samples ${String(compared).padStart(4)} results`));
  checkNumbers();
  checkLinks();
  const reference = spawnSync(process.execPath, [path.join(__dirname, 'generate-api-docs.js'), '--check'], { encoding: 'utf8' });
  if (reference.status) problems.push(reference.stderr.trim());
  checkPlayground();
} finally {
  fs.rmSync(directory, { recursive: true, force: true });
}
if (problems.length) {
  console.error(`\n${problems.join('\n')}`);
  process.exitCode = 1;
} else console.log('\nPASS');
