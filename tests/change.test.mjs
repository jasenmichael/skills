import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { git, read, scaffolded, script, write } from './helpers.mjs';

test('change lifecycle: new, tasks, tick, list, adr, archive', () => {
  const root = scaffolded();
  const n = script('change.mjs', ['new', 'dark-mode', '--issue', '42', '--title', 'Dark mode', '--root', root, '--json']);
  assert.equal(n.code, 0, n.stderr);
  assert.equal(n.json.dir, '.agents/docs/changes/0042-dark-mode');
  assert.equal(n.json.branch, 'feat/0042-dark-mode');
  const spec = read(root, n.json.dir, 'spec.md');
  assert.match(spec, /^# Dark mode/);
  assert.match(spec, /Issue: #42/);
  assert.match(spec, /Branch: `feat\/0042-dark-mode`/);
  const status = read(root, n.json.dir, 'status.md');
  assert.match(status, /^# Status/);
  assert.match(status, /Branch: `feat\/0042-dark-mode`/);
  const show = script('change.mjs', ['show', '42', '--root', root, '--json']);
  assert.equal(show.json.statusPresent, true);
  assert.equal(show.json.status, '.agents/docs/changes/0042-dark-mode/status.md');

  write(path.join(root, n.json.dir, 'plan.md'), '# Plan: Dark mode\n\n## Phase 1\n\n- [ ] T1 Tokens — skills: better-colors\n- [ ] T2 [ui] Toggle — review: interface-review\n');
  const t = script('change.mjs', ['tasks', '42', '--open', '--root', root, '--json']);
  assert.deepEqual(t.json.tasks.map((x) => x.id), ['T1', 'T2']);
  const tick = script('change.mjs', ['tick', '0042', 't1', '--root', root, '--json']);
  assert.deepEqual(tick.json.progress, { done: 1, total: 2 });
  const list = script('change.mjs', ['list', '--root', root, '--json']);
  assert.equal(list.json.changes[0].state, 'in-progress');
  assert.equal(list.json.changes[0].branch, 'feat/0042-dark-mode');

  const dup = script('change.mjs', ['new', 'other', '--issue', '42', '--root', root]);
  assert.equal(dup.code, 2);
  const noIssue = script('change.mjs', ['new', 'other', '--root', root]);
  assert.equal(noIssue.code, 2, 'needs --issue or --local');
  const local = script('change.mjs', ['new', 'Other Thing', '--local', '--root', root, '--json']);
  assert.equal(local.json.id, '0043');

  const adr = script('change.mjs', ['adr', 'Use SQLite', '--root', root, '--json']);
  assert.equal(adr.json.file, '.agents/docs/adrs/0003-use-sqlite.md');
  assert.match(read(root, adr.json.file), /^# 0003\. Use SQLite\n\n- Status: Proposed/);

  git(root, 'add', '-A');
  git(root, 'commit', '-qm', 'wip');
  const ar = script('change.mjs', ['archive', 'dark-mode', '--root', root, '--json']);
  assert.equal(ar.json.git, true);
  assert.ok(fs.existsSync(path.join(root, '.agents/docs/changes/archive/0042-dark-mode/spec.md')));
  const all = script('change.mjs', ['list', '--all', '--root', root, '--json']);
  assert.equal(all.json.changes.find((c) => c.id === '0042').state, 'shipped');
  assert.equal(script('doctor.mjs', ['--root', root, '--json']).json.counts.error, 0);
});

test('pr-body: summary from spec, changelog delta vs base, tasks, reviews, closes', () => {
  const root = scaffolded();
  git(root, 'add', '-A');
  git(root, 'commit', '-qm', 'init');
  git(root, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
  git(root, 'switch', '-qc', 'feat/0007-export');
  script('change.mjs', ['new', 'export', '--issue', '7', '--title', 'Export to CSV', '--root', root]);
  const dir = path.join(root, '.agents/docs/changes/0007-export');
  write(path.join(dir, 'spec.md'), read(dir, 'spec.md').replace(/<!-- Two or three sentences[^>]*-->/, 'People can export any table as CSV.'));
  write(path.join(dir, 'plan.md'), '# Plan\n\n## Phase 1\n\n- [x] T1 Export endpoint [api] — skills: api-and-interface-design\n- [ ] T2 [ui] Export button — review: interface-review\n');
  write(path.join(root, 'CHANGELOG.md'), read(root, 'CHANGELOG.md').replace('### Added\n\n', '### Added\n\n- Export tables as CSV.\n'));
  const r = script('pr-body.mjs', ['--root', root, '--json']);
  assert.equal(r.code, 0, r.stderr);
  assert.equal(r.json.change, '0007-export');
  assert.equal(r.json.title, 'feat: export to CSV');
  assert.match(r.json.body, /## Summary\n\nPeople can export any table as CSV\./);
  assert.match(r.json.body, /\*\*Added\*\*\n- Export tables as CSV\.\n/);
  assert.doesNotMatch(r.json.body, /- Project workspace/, 'only lines new on this branch');
  assert.match(r.json.body, /## Tasks \(1\/2\)/);
  assert.match(r.json.body, /- \[ \] `interface-review` run \(T2\)/);
  assert.match(r.json.body, /Closes #7/);
});

test('tick and archive honor --dry-run: report, write nothing', () => {
  const root = scaffolded();
  const n = script('change.mjs', ['new', 'dark-mode', '--issue', '42', '--root', root, '--json']);
  const planFile = path.join(root, n.json.dir, 'plan.md');
  write(planFile, '# Plan\n\n## Phase 1\n\n- [ ] T1 Tokens\n- [ ] T2 Toggle\n');
  const before = read(planFile);

  const tick = script('change.mjs', ['tick', '42', 'T1', '--dry-run', '--root', root, '--json']);
  assert.equal(tick.code, 0, tick.stderr);
  assert.equal(tick.json.dryRun, true);
  assert.deepEqual(tick.json.progress, { done: 1, total: 2 }, 'reports the result it would have');
  assert.deepEqual(tick.json.ops.map((o) => o.op), ['update']);
  assert.equal(read(planFile), before, 'plan.md unchanged');
  assert.match(script('change.mjs', ['tick', '42', 'T1', '--dry-run', '--root', root]).stdout, /^\[dry run\] T1 done/);

  git(root, 'add', '-A');
  git(root, 'commit', '-qm', 'wip');
  const ar = script('change.mjs', ['archive', '42', '--dry-run', '--root', root, '--json']);
  assert.equal(ar.code, 0, ar.stderr);
  assert.deepEqual([ar.json.dryRun, ar.json.git, ar.json.to], [true, true, '.agents/docs/changes/archive/0042-dark-mode']);
  assert.ok(fs.existsSync(path.join(root, n.json.dir, 'spec.md')), 'change folder not moved');
  assert.ok(!fs.existsSync(path.join(root, '.agents/docs/changes/archive/0042-dark-mode')));
  assert.equal(git(root, 'status', '--porcelain'), '', 'nothing staged or changed');
  assert.match(script('change.mjs', ['archive', '42', '--dry-run', '--root', root]).stdout, /^\[dry run\] Would move/);
});

test('pr-body: changelog base is origin/<git.main>, and --base overrides it', () => {
  const root = scaffolded();
  git(root, 'add', '-A');
  git(root, 'commit', '-qm', 'init');
  const cfg = path.join(root, '.agents', 'workspace.json');
  const doc = JSON.parse(fs.readFileSync(cfg, 'utf8'));
  doc.git = { ...doc.git, main: 'development' };
  fs.writeFileSync(cfg, JSON.stringify(doc, null, 2) + '\n');
  git(root, 'add', '-A');
  git(root, 'commit', '-qm', 'set integration');
  git(root, 'update-ref', 'refs/remotes/origin/development', 'HEAD');
  write(path.join(root, 'CHANGELOG.md'), read(root, 'CHANGELOG.md').replace('### Added\n\n', '### Added\n\n- Export tables as CSV.\n'));
  git(root, 'add', '-A');
  git(root, 'commit', '-qm', 'changelog');
  git(root, 'update-ref', 'refs/remotes/origin/main', 'HEAD');

  const r = script('pr-body.mjs', ['--root', root, '--json']);
  assert.equal(r.code, 0, r.stderr);
  assert.equal(r.json.base, 'origin/development');
  assert.equal(r.json.integration, 'development');
  assert.match(r.json.body, /- Export tables as CSV\./);

  const forced = script('pr-body.mjs', ['--root', root, '--base', 'origin/main', '--json']);
  assert.equal(forced.code, 0, forced.stderr);
  assert.equal(forced.json.base, 'origin/main');
  assert.equal(forced.json.integration, 'main');
  assert.doesNotMatch(forced.json.body, /- Export tables as CSV\./);
});

test('pr-body: no "Closes #" for a --local change', () => {
  const root = scaffolded();
  git(root, 'add', '-A');
  git(root, 'commit', '-qm', 'init');
  git(root, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
  const n = script('change.mjs', ['new', 'export', '--local', '--root', root, '--json']);
  assert.equal(n.json.id, '0001');
  git(root, 'switch', '-qc', n.json.branch);
  const r = script('pr-body.mjs', ['--root', root, '--json']);
  assert.equal(r.code, 0, r.stderr);
  assert.equal(r.json.change, '0001-export');
  assert.doesNotMatch(r.json.body, /Closes #/);
});
