/** Runs the example of the helpers in the README, and compares the results in it. */
import fs from "fs";
import path from "path";
import dayjs from "dayjs";
import calendarSystems from "../src/index";
import PersianCalendarSystem from "../src/calendarSystems/PersianCalendarSystem";

const readme = fs.readFileSync(path.join(__dirname, "../README.md"), "utf8");
const example = readme
  .slice(readme.indexOf("## 🧰 Helpers"))
  .match(/```javascript\n([\s\S]*?)```/)[1];

dayjs.extend(calendarSystems);
dayjs.registerCalendarSystem("persian", new PersianCalendarSystem());

test("the example of the helpers", () => {
  const helpers = {};
  example.replace(/^import .* from '.*\/(helpers\/\w+)';$/gm, (line, file) =>
    Object.assign(helpers, require(`../src/${file}`)),
  );
  let checked = 0;
  const check = (actual, comment) => {
    const expected = /^('.*?'|\{ year.*?\}|null|true)/.exec(comment);
    if (!expected) return;
    checked += 1;
    expect(actual).toEqual(new Function(`return ${expected[1]}`)());
  };
  const code = example
    .replace(/^import .*$/gm, "")
    .replace(
      /^(\w+\(.*\));\s+\/\/ (.*)$/gm,
      (line, call, comment) => `check(${call}, ${JSON.stringify(comment)});`,
    );
  new Function("dayjs", "check", ...Object.keys(helpers), code)(
    dayjs,
    check,
    ...Object.values(helpers),
  );
  expect(checked).toBe(8);
});
