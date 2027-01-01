/**
 * Writes docs/api.md from the types, or checks with `--check` that it is current.
 *
 *   npm run docs:api
 */
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const TARGET = path.join(ROOT, 'docs/api.md');
const NAME = '@calidy/dayjs-calendarsystems';

const parse = (file) => ts.createSourceFile(
  file, fs.readFileSync(path.join(ROOT, 'types', file), 'utf8'), ts.ScriptTarget.Latest, true
);
const filesIn = (folder) => fs.readdirSync(path.join(ROOT, 'types', folder)).map((file) => `${folder}/${file}`);

/** The text of the comment of a declaration. */
const commentOf = (node) => (node.jsDoc ?? [])
  .map(({ comment }) => ts.getTextOfJSDocComment(comment) ?? '').join('\n').trim();
/** The code of a declaration, without the comment before it and without common indentation. */
const codeOf = (node) => {
  const lines = node.getText().split('\n');
  const indent = Math.min(...lines.slice(1).filter((line) => line.trim()).map((line) => /^ */.exec(line)[0].length));
  return [lines[0], ...lines.slice(1).map((line) => line.slice(indent))].join('\n')
    .replace(/^(export|declare|abstract|default) /gm, '');
};
const fence = (code) => `\`\`\`ts\n${code}\n\`\`\``;
const nameOf = (node) => node.name?.getText() ?? 'constructor';
const isPrivate = (node) => nameOf(node).startsWith('_');

/** Functions and methods: heading, signature, comment. Overloads share a heading. */
const describe = (node, prefix = '', level = '###') =>
  [`${level} \`${prefix}${nameOf(node)}()\``, commentOf(node), fence(codeOf(node))].filter(Boolean).join('\n\n');

/** All declarations of the module `dayjs` in the types of the plugin. */
function describePlugin() {
  const source = parse('index.d.ts');
  const module = source.statements.find(ts.isModuleDeclaration);
  const objects = module.body.statements.find(ts.isInterfaceDeclaration);
  const types = source.statements.filter(ts.isModuleDeclaration)[1].body.statements;
  return [
    '## Plugin',
    `\`\`\`ts\nimport calendarSystems from '${NAME}';\n\`\`\``,
    'Pass it to `dayjs.extend()`. It adds these functions to `dayjs`:',
    ...module.body.statements.filter(ts.isFunctionDeclaration).map((node) => describe(node, 'dayjs.')),
    'And these methods to its objects:',
    ...objects.members.map((node) => describe(node, '.')),
    '### Types',
    ...types.map((node) => [commentOf(node), fence(codeOf(node))].join('\n\n')),
  ];
}

/** Functions of the helpers, each after the types that only it uses. */
function describeHelpers(file) {
  const name = file.replace('.d.ts', '');
  return [
    `## ${name}`,
    `\`import { … } from '${NAME}/${name}';\``,
    ...parse(file).statements.flatMap((node) => {
      if (ts.isFunctionDeclaration(node)) return [describe(node)];
      if (ts.isInterfaceDeclaration(node)) return [fence(codeOf(node))];
      return [];
    }),
  ];
}

const classOf = (file) => parse(file).statements.find(ts.isClassDeclaration);
const base = classOf('calendarSystems/CalendarSystemBase.d.ts');
const baseMembers = new Set(base.members.map(nameOf));
const INTERNAL = new Set(['firstDayOfWeek', 'monthNamesLocalized']);

function describeBase() {
  return [
    '## Calendars',
    `\`import PersianCalendarSystem from '${NAME}/calendarSystems/PersianCalendarSystem';\``,
    'Each is a class whose constructor takes a language for the names, `"en"` by default. They share these members of '
      + `\`${NAME}/calendarSystems/CalendarSystemBase\`:`,
    ...base.members.filter((node) => !isPrivate(node) && !ts.isConstructorDeclaration(node)).map((node) =>
      (ts.isPropertyDeclaration(node)
        ? [`### \`${nameOf(node)}\``, commentOf(node), fence(codeOf(node))].join('\n\n')
        : describe(node))),
  ];
}

/** A row for each class, and what it has more than the base. */
function describeCalendars() {
  const classes = filesIn('calendarSystems').map(classOf).filter((node) => node !== base);
  const own = classes.map((node) => ({
    node,
    members: node.members.filter((member) =>
      !baseMembers.has(nameOf(member)) && !INTERNAL.has(nameOf(member)) && !ts.isPropertyDeclaration(member)),
  })).filter(({ members }) => members.length);
  const firstLine = (node) => commentOf(node).split('\n\n')[0].replace(/\n/g, ' ');
  return [
    '### All classes',
    `| Class | |\n|---|---|\n${classes.map((node) => `| \`${nameOf(node)}\` | ${firstLine(node)} |`).join('\n')}`,
    ...own.flatMap(({ node, members }) => [
      `### Only in \`${nameOf(node)}\``,
      ...members.map((member) => describe(member, '', '####')),
    ]),
  ];
}

const text = `${[
  '# Reference',
  '<!-- Written by `npm run docs:api` from the files in types/. Change those. -->',
  'For explanations and examples, see [the other pages](README.md).',
  ...describePlugin(),
  ...filesIn('helpers').flatMap(describeHelpers),
  ...describeBase(),
  ...describeCalendars(),
].filter(Boolean).join('\n\n')}\n`;

if (!process.argv.includes('--check')) {
  fs.writeFileSync(TARGET, text);
} else if (fs.readFileSync(TARGET, 'utf8') !== text) {
  console.error('docs/api.md is not current. Run npm run docs:api');
  process.exitCode = 1;
}
