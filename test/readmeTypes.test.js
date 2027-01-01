/** The custom calendar in the README must compile against the published types, and work. */
import fs from "fs";
import path from "path";
import ts from "typescript";

const ROOT = path.join(__dirname, "..");
const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
const example = readme
  .match(/```(?:javascript|typescript)\n[\s\S]*?```/g)
  .find((block) => block.includes("extends CalendarSystemBase"))
  .replace(/^```.*\n|```$/g, "");

// The example continues the setup shown at the top of the README.
const source = `
  import dayjs from 'dayjs';
  import calendarSystems from '@calidy/dayjs-calendarsystems';
  dayjs.extend(calendarSystems);
  ${example}
  export { customDate, MyCustomCalendarSystem };
`;

const compile = (fileName, options) => {
  const file = path.join(ROOT, "test", fileName);
  const settings = {
    strict: true,
    noEmit: true,
    target: ts.ScriptTarget.ES2020,
    module: ts.ModuleKind.CommonJS,
    moduleResolution: ts.ModuleResolutionKind.Node10,
    esModuleInterop: true,
    types: [],
    baseUrl: ROOT,
    paths: {
      "@calidy/dayjs-calendarsystems": ["types"],
      "@calidy/dayjs-calendarsystems/*": ["types/*"],
    },
    ...options,
  };
  const host = ts.createCompilerHost(settings);
  const { fileExists, readFile, getSourceFile } = host;
  host.fileExists = (name) => name === file || fileExists(name);
  host.readFile = (name) => (name === file ? source : readFile(name));
  host.getSourceFile = (name, target, ...rest) =>
    name === file
      ? ts.createSourceFile(name, source, target, true)
      : getSourceFile.call(host, name, target, ...rest);
  return ts
    .getPreEmitDiagnostics(ts.createProgram([file], settings, host))
    .map(({ code, messageText }) => `TS${code}: ${ts.flattenDiagnosticMessageText(messageText, " ")}`);
};

test("as TypeScript", () => {
  // The parameter types are in JSDoc comments, which only count in JavaScript files.
  expect(compile("readme.ts", { noImplicitAny: false })).toEqual([]);
}, 60000);

test("as JavaScript with strict type checks", () => {
  expect(compile("readme.js", { allowJs: true, checkJs: true })).toEqual([]);
}, 60000);

test("the class exists at run time as the types say", () => {
  const module = jest.requireActual("../src/calendarSystems/CalendarSystemBase");
  expect(Object.keys(module)).toEqual(["default"]);
});
