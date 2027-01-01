#!/usr/bin/env node
/**
 * Decides whether a commit may be published. Used by .github/workflows/release.yml.
 *
 *   node scripts/release.js plan     writes `release` and `version` to $GITHUB_OUTPUT
 *   node scripts/release.js notes    prints the section of this version in CHANGELOG.md
 *
 * `plan` reads from the environment:
 *   BEFORE     a push: the commit on main before it. It is a release if the version changed.
 *   REQUESTED  a manual start: the version that someone typed. It must be the one in package.json.
 *
 * It fails, so that nothing is published, if the version is on npm (also if it was removed
 * there), has a tag, or is not in the changelog.
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });

/** The text under the heading of a version, or undefined. */
function notesOf(changelog, version) {
  const sections = changelog.split(/^(?=## )/m);
  const section = sections.find((one) => /^## \[?([^\]\s]+)/.exec(one)?.[1] === version);
  return section?.replace(/^.*\n/, '').trim();
}

/**
 * `{ release, version }`, or throws if this version must not be published.
 *
 * `previous` is the version before a push, and undefined for a manual start.
 */
function plan({
  version, previous, requested, published, tags, changelog,
}) {
  if (previous === undefined && requested !== version) {
    throw new Error(`The version in package.json is ${version}, and not ${requested}`);
  }
  if (previous === version) return { release: false, version };
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error(`Not a version to publish: ${version}`);
  if (published.includes(version)) throw new Error(`${version} is already on npm`);
  if (tags.includes(`v${version}`)) throw new Error(`The tag v${version} already exists`);
  if (!notesOf(changelog, version)) throw new Error(`CHANGELOG.md has no text for ${version}`);
  return { release: true, version };
}

/** All versions that npm knows, also those that were removed. */
async function readPublished(name) {
  const response = await fetch(`https://registry.npmjs.org/${name.replace('/', '%2f')}`);
  if (!response.ok) throw new Error(`npm answers ${response.status}`);
  const { versions, time } = await response.json();
  return [...new Set([...Object.keys(versions), ...Object.keys(time)])];
}

async function main(command) {
  const { name, version } = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const changelog = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
  if (command === 'notes') {
    console.log(notesOf(changelog, version));
    return;
  }
  if (command !== 'plan') throw new Error(`Unknown command: ${command}`);
  const { BEFORE, REQUESTED, GITHUB_OUTPUT } = process.env;
  if (!BEFORE === !REQUESTED) throw new Error('Set BEFORE or REQUESTED');
  const result = plan({
    version,
    previous: BEFORE && JSON.parse(git('show', `${BEFORE}:package.json`)).version,
    requested: REQUESTED,
    published: await readPublished(name),
    tags: git('ls-remote', '--tags', 'origin').match(/(?<=refs\/tags\/)[^\s^]+/g) ?? [],
    changelog,
  });
  console.log(result.release ? `Publish ${version}` : `No release: the version is still ${version}`);
  const output = Object.entries(result).map((entry) => `${entry.join('=')}\n`).join('');
  if (GITHUB_OUTPUT) fs.appendFileSync(GITHUB_OUTPUT, output);
}

module.exports = { notesOf, plan };

if (require.main === module) {
  main(process.argv[2]).catch((error) => {
    console.error(`::error::${error.message}`);
    process.exitCode = 1;
  });
}
