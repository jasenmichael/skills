import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  bumpSemver, expandGlob, frontmatter, parseArgs, parseChangelog, parsePlan, replaceBlock, setTaskDone, unreleasedOf,
} from '../skills/workspace-init/scripts/lib.mjs';
import { tmp } from './helpers.mjs';

test('parseArgs: repeated flags become arrays, booleans do not eat positionals', () => {
  const a = parseArgs(['new', '--package', 'a:nuxt', '--package', 'b:rust', '--dry-run', 'slug', '--title=Hello world', '--no-vendor']);
  assert.deepEqual(a.package, ['a:nuxt', 'b:rust']);
  assert.equal(a['dry-run'], true);
  assert.deepEqual(a._, ['new', 'slug']);
  assert.equal(a.title, 'Hello world');
  assert.equal(a.vendor, false);
});

test('frontmatter: reads nested metadata.internal', () => {
  const fm = frontmatter('---\nname: x\ndescription: "Does x. Use when y."\nmetadata:\n  internal: true\n---\nbody');
  assert.equal(fm.name, 'x');
  assert.equal(fm.description, 'Does x. Use when y.');
  assert.equal(fm.metadata.internal, true);
});

test('expandGlob: single-segment wildcards, sorted, existing only', () => {
  const root = tmp();
  for (const p of ['src/b/package.json', 'src/a/package.json', 'src/c/Cargo.toml']) {
    fs.mkdirSync(path.join(root, path.dirname(p)), { recursive: true });
    fs.writeFileSync(path.join(root, p), '{}');
  }
  assert.deepEqual(expandGlob(root, 'src/*/package.json'), ['src/a/package.json', 'src/b/package.json']);
  assert.deepEqual(expandGlob(root, 'src/*/nope.json'), []);
});

test('replaceBlock: replaces between markers, or appends', () => {
  assert.equal(replaceBlock('a\n<s>\nold\n<e>\nb', '<s>', '<e>', 'new'), 'a\n<s>\nnew\n<e>\nb');
  assert.equal(replaceBlock('a\n', '<s>', '<e>', 'new'), 'a\n\n<s>\nnew\n<e>\n');
});

test('bumpSemver', () => {
  assert.equal(bumpSemver('1.2.3', 'major'), '2.0.0');
  assert.equal(bumpSemver('1.2.3', 'minor'), '1.3.0');
  assert.equal(bumpSemver('1.2.3', 'patch'), '1.2.4');
  assert.throws(() => bumpSemver('nope', 'patch'));
});

test('parseChangelog: sections, multi-line entries, trailing refs', () => {
  const cl = parseChangelog([
    '# Changelog', '', '## [Unreleased]', '', '### Added', '', '- One', '- Two', '  continued', '', '### Fixed', '', '- Bug',
    '', '## [1.0.0] - 2026-01-01', '', '### Added', '', '- Old', '', '[unreleased]: https://x/compare/v1.0.0...HEAD', '[1.0.0]: https://x/releases/tag/v1.0.0', '',
  ].join('\n'));
  const un = unreleasedOf(cl);
  assert.deepEqual(un.sections.Added, ['One', 'Two\n  continued']);
  assert.deepEqual(un.sections.Fixed, ['Bug']);
  assert.equal(cl.releases[1].name, '1.0.0');
  assert.equal(cl.releases[1].date, '2026-01-01');
  assert.equal(cl.refs.length, 2);
  assert.deepEqual(cl.releases[1].sections.Added, ['Old']);
});

test('parsePlan: tags, skills, review, verify, depends, phases', () => {
  const tasks = parsePlan([
    '## Phase 1: Tokens',
    '- [x] T1 Add tokens — skills: better-colors',
    '- [ ] T2 [ui] [a11y] Toggle (R2) — skills: shadcn-vue, better-ui — review: interface-review — verify: mise run test — depends: T1',
    '## Close-out',
    '- [ ] T3 [docs] Merge spec',
  ].join('\n'));
  assert.equal(tasks.length, 3);
  assert.deepEqual(tasks[0], { id: 'T1', done: true, title: 'Add tokens', tags: [], phase: 'Phase 1: Tokens', line: 1, skills: ['better-colors'], review: [], depends: [] });
  assert.deepEqual(tasks[1].tags, ['ui', 'a11y']);
  assert.equal(tasks[1].title, 'Toggle (R2)');
  assert.deepEqual(tasks[1].skills, ['shadcn-vue', 'better-ui']);
  assert.deepEqual(tasks[1].review, ['interface-review']);
  assert.deepEqual(tasks[1].verify, ['mise run test']);
  assert.deepEqual(tasks[1].depends, ['T1']);
  assert.equal(tasks[2].phase, 'Close-out');
});

test('setTaskDone: ticks only the named task', () => {
  const text = '- [ ] T1 a\n- [ ] T10 b';
  assert.equal(setTaskDone(text, 'T1'), '- [x] T1 a\n- [ ] T10 b');
  assert.throws(() => setTaskDone(text, 'T2'));
});
