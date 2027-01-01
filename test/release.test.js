/** What may be published, and that the workflows cannot publish without the full checks. */
import fs from "fs";
import path from "path";
import yaml from "js-yaml";

const ROOT = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");
const DIRECTORY = ".github/workflows";
const workflows = Object.fromEntries(
  fs
    .readdirSync(path.join(ROOT, DIRECTORY))
    .map((file) => [file, yaml.safeLoad(read(`${DIRECTORY}/${file}`))]),
);
const textOf = (job) => JSON.stringify(job);
// YAML 1.1 reads the key `on` as true.
const triggersOf = (workflow) => workflow.true ?? workflow.on;

describe("plan()", () => {
  const { notesOf, plan } = require("../scripts/release");
  const changelog =
    "# Changelog\n\n## [3.0.0](https://x/compare/v2.1.1...v3.0.0) (2027-01-02)\n\n### Features\n\n* new\n\n## 2.1.1\n\nold\n";
  const state = {
    version: "3.0.0",
    published: ["2.1.0", "2.1.1"],
    tags: ["v2.1.1"],
    changelog,
  };

  test("a push is a release if it changes the version", () => {
    expect(plan({ ...state, previous: "2.1.1" })).toEqual({ release: true, version: "3.0.0" });
    expect(plan({ ...state, previous: "3.0.0" })).toEqual({ release: false, version: "3.0.0" });
    // Also a later push, when the version is already published.
    expect(
      plan({ ...state, previous: "3.0.0", published: ["3.0.0"], tags: ["v3.0.0"] }).release,
    ).toBe(false);
  });

  test("a manual start must name the version of package.json", () => {
    expect(plan({ ...state, requested: "3.0.0" }).release).toBe(true);
    ["3.0.1", "2.1.1", "v3.0.0", "", undefined].forEach((requested) =>
      expect(() => plan({ ...state, requested })).toThrow(/package\.json is 3\.0\.0/),
    );
  });

  test.each([{ previous: "2.1.1" }, { requested: "3.0.0" }])("is refused: %j", (start) => {
    const refuse = (change) => expect(() => plan({ ...state, ...start, ...change }));
    refuse({ published: ["3.0.0"] }).toThrow(/already on npm/);
    refuse({ tags: ["v3.0.0"] }).toThrow(/already exists/);
    refuse({ changelog: "# Changelog\n\n## 2.1.1\n\nold\n" }).toThrow(/CHANGELOG/);
  });

  test("a version for testing is refused", () => {
    expect(() => plan({ ...state, version: "3.0.0-rc.1", requested: "3.0.0-rc.1" })).toThrow(
      /Not a version/,
    );
  });

  test("the notes are the section of the version", () => {
    expect(notesOf(changelog, "3.0.0")).toBe("### Features\n\n* new");
    expect(notesOf(changelog, "2.1.1")).toBe("old");
    expect(notesOf(changelog, "3.0")).toBeUndefined();
    expect(notesOf(read("CHANGELOG.md"), "2.1.1")).toMatch("publish to npm");
  });
});

describe("workflows", () => {
  const release = workflows["release.yml"];
  const checks = workflows["release-checks.yml"];
  const icu = workflows["icu-crosscheck.yml"];

  test("only one job can publish", () => {
    const jobs = Object.entries(workflows).flatMap(([file, { jobs: all }]) =>
      Object.entries(all)
        .filter(([, job]) => /(npm|yarn|pnpm) publish|npm-publish|NPM_TOKEN/.test(textOf(job)))
        .map(([name]) => `${file} ${name}`),
    );
    expect(jobs).toEqual(["release.yml publish"]);
  });

  test("it needs all checks, on the commit that is published", () => {
    const { jobs } = release;
    expect(jobs.publish.needs).toEqual(["plan", "checks"]);
    // Without a function such as always(), a job does not run if one that it needs failed.
    expect(jobs.publish.if).toBe("needs.plan.outputs.release == 'true'");
    expect(jobs.checks.uses).toBe(`./${DIRECTORY}/release-checks.yml`);
    expect(jobs.checks.needs).toBe("plan");
    expect(textOf(release)).not.toMatch(/continue-on-error|always\(\)|failure\(\)|cancelled\(\)/);
    Object.values(jobs)
      .flatMap(({ steps = [] }) => steps)
      .filter(({ uses }) => uses?.startsWith("actions/checkout"))
      .forEach((step) => expect(step.with.ref).toBe("${{ github.sha }}"));
  });

  test("a manual start works only on main, and passes its text safely", () => {
    expect(release.jobs.plan.if).toBe("github.ref == 'refs/heads/main'");
    expect(triggersOf(release).push).toEqual({ branches: ["main"] });
    Object.values(release.jobs)
      .flatMap(({ steps = [] }) => steps)
      .forEach(({ run = "" }) => expect(run).not.toMatch("${{"));
  });

  test("the checks have the full tests, and none may fail", () => {
    const text = textOf(checks);
    expect(text).not.toMatch(/continue-on-error|always\(\)/);
    ["npm test", "npm run lint", "npm run test:package", "npm run test:docs"].forEach((command) =>
      expect(text).toMatch(command),
    );
    const jobs = Object.values(checks.jobs);
    expect(jobs.map(({ uses }) => uses)).toContain(`./${DIRECTORY}/icu-crosscheck.yml`);
    jobs.forEach((job) => expect(job.if).toBeUndefined());
  });

  test("the comparison with ICU is complete wherever it runs", () => {
    const { PROCESS_ZONES } = require("../scripts/icu-crosscheck/checks");
    expect(Object.keys(triggersOf(icu))).toEqual(["push", "pull_request", "workflow_call"]);
    const job = icu.jobs["clock-changes"];
    expect(job.if).toBeUndefined();
    expect([...job.strategy.matrix.tz].sort()).toEqual([...PROCESS_ZONES].sort());
    const command = job.steps.find(({ run }) => run === "npm run test:matrix");
    expect(command.env).toEqual({ MATRIX_ZONE: "${{ matrix.tz }}" });
    expect(textOf(icu)).not.toMatch("continue-on-error");
  });

  test("a run on main is never cancelled", () => {
    Object.values(workflows)
      .flatMap((workflow) => [workflow, ...Object.values(workflow.jobs)])
      .filter(({ concurrency }) => concurrency)
      .forEach(({ concurrency }) => {
        // A group of its own for each run: GitHub also cancels one that waits in a group.
        expect(concurrency.group).toMatch("github.event_name == 'pull_request'");
        expect(concurrency.group).toMatch("github.run_id");
        expect(concurrency["cancel-in-progress"]).toBe(
          "${{ github.event_name == 'pull_request' }}",
        );
      });
  });

  test("release-please reads its settings from one place", () => {
    const config = JSON.parse(read("release-please-config.json"));
    const steps = Object.values(workflows["release-please.yml"].jobs).flatMap((job) => job.steps);
    const { with: options } = steps.find(({ uses }) => uses?.includes("release-please-action"));
    expect(options).toEqual({
      "config-file": "release-please-config.json",
      "manifest-file": ".release-please-manifest.json",
      "skip-github-release": true,
      token: "${{ secrets.GITHUB_TOKEN }}",
    });
    expect(config.packages["."]["release-type"]).toBe("node");
    expect(JSON.parse(read(".release-please-manifest.json"))["."]).toBe(
      JSON.parse(read("package.json")).version,
    );
  });
});
