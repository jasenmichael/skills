import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { editJSON, git, read, scaffolded, script, tmp, write } from './helpers.mjs';

test('config derives node mode and profiles from packages', () => {
  const root = tmp();
  const r = script('scaffold.mjs', ['config', '--root', root, '--name', 'Acme App', '--package', 'web:nuxt', '--package', 'cli:rust', '--json']);
  assert.equal(r.code, 0, r.stderr);
  assert.equal(r.json.project.name, 'acme-app');
  assert.equal(r.json.project.node, 'packages');
  assert.deepEqual(r.json.skills.profiles, ['core', 'ui', 'vue']);
  assert.deepEqual(r.json.version.targets, ['src/web/package.json', 'src/cli/Cargo.toml']);
  const again = script('scaffold.mjs', ['config', '--root', root, '--name', 'x']);
  assert.equal(again.code, 2, 'refuses to overwrite without --force');
});

test('node-only projects get root node files; polyglot projects do not', () => {
  const nodeOnly = scaffolded({ packages: ['app:react-vite', 'lib:ts-library'] });
  assert.ok(fs.existsSync(path.join(nodeOnly, 'package.json')));
  assert.ok(fs.existsSync(path.join(nodeOnly, 'pnpm-workspace.yaml')));
  assert.match(read(nodeOnly, 'mise.toml'), /pnpm -r run --if-present build/);

  const poly = scaffolded({ packages: ['app:nuxt', 'cli:rust'] });
  assert.ok(!fs.existsSync(path.join(poly, 'package.json')));
  const mise = read(poly, 'mise.toml');
  assert.match(mise, /\[tasks\."build:cli"\]\ndir = "src\/cli"\nrun = "cargo build --release"\nenv = \{ CARGO_TARGET_DIR = "..\/..\/build\/cli" \}/);
  assert.match(mise, /\[tasks\.ci\]/);
});

test('a scaffolded repo passes doctor with no errors', () => {
  const root = scaffolded();
  const r = script('doctor.mjs', ['--root', root, '--json']);
  assert.equal(r.json.counts.error, 0, JSON.stringify(r.json.findings, null, 2));
  assert.equal(r.code, 0);
  assert.equal(fs.readlinkSync(path.join(root, '.claude', 'skills')), path.join('..', '.agents', 'skills'));
  assert.equal(read(root, 'CLAUDE.md').trim(), '@AGENTS.md');
  assert.match(read(root, 'AGENTS.md'), /<!-- workspace:routing:start -->[\s\S]*### Task tags[\s\S]*<!-- workspace:routing:end -->/);
  assert.ok(fs.existsSync(path.join(root, 'scripts', 'workspace', 'doctor.mjs')));
});

test('routing Always-on lists workspace skills on every phase with docs-every-step rules', () => {
  const root = scaffolded();
  const agents = read(root, 'AGENTS.md');
  assert.match(agents, /### Always on \(every phase, every task step\)/);
  assert.match(agents, /Update workspace docs in the \*\*same\*\* step/);
  const phaseLines = agents.split('\n').filter((l) => l.startsWith('| ') && l.includes('paths/git:'));
  assert.ok(phaseLines.length >= 6, `expected a paths/git line per phase, got ${phaseLines.length}`);
  for (const line of phaseLines) {
    assert.match(line, /`workspace-continue`/);
    assert.match(line, /`workspace-changes`/);
  }
  assert.match(agents, /Always-on: when this project has workspace skills installed/);
});

test('apply is idempotent and never overwrites', () => {
  const root = scaffolded();
  write(path.join(root, 'SPEC.md'), 'mine\n');
  const r = script('scaffold.mjs', ['apply', '--root', root, '--json']);
  assert.equal(r.code, 0);
  assert.equal(read(root, 'SPEC.md'), 'mine\n');
  const changed = r.json.ops.filter((o) => !['skip'].includes(o.op) && !o.path.startsWith('scripts/workspace/'));
  assert.deepEqual(changed, []);
});

test('doctor flags root clutter, node files in the wrong mode, and a bad CLAUDE.md', () => {
  const root = scaffolded();
  write(path.join(root, 'Dockerfile'), 'FROM scratch\n');
  write(path.join(root, 'package.json'), '{}\n');
  write(path.join(root, 'CLAUDE.md'), 'Be nice.\n');
  const r = script('doctor.mjs', ['--root', root, '--json']);
  const ids = r.json.findings.map((f) => `${f.id}:${f.message.split(' ')[0]}`);
  assert.ok(ids.includes('root.unexpected:Dockerfile'));
  assert.ok(ids.includes('root.unexpected:package.json'));
  assert.ok(ids.some((i) => i.startsWith('claude.import')));
  assert.equal(r.code, 1);
});

test('doctor ignores git-ignored root entries and honors root.allow', () => {
  const root = scaffolded();
  write(path.join(root, '.env'), 'X=1\n');
  write(path.join(root, 'Procfile'), 'web: x\n');
  editJSON(path.join(root, '.agents', 'workspace.json'), (c) => { c.root.allow = ['Procfile']; });
  const r = script('doctor.mjs', ['--root', root, '--json']);
  assert.equal(r.json.findings.filter((f) => f.id === 'root.unexpected').length, 0, JSON.stringify(r.json.findings));
});

test('doctor accepts per-license files (LICENSE-MIT, LICENSE-APACHE) as the root license', () => {
  const root = scaffolded();
  fs.rmSync(path.join(root, 'LICENSE'), { force: true });
  let r = script('doctor.mjs', ['--root', root, '--json']);
  assert.ok(r.json.findings.some((f) => f.id === 'file.license'), 'no license file: warns');
  write(path.join(root, 'LICENSE-MIT'), 'MIT\n');
  write(path.join(root, 'LICENSE-APACHE'), 'Apache-2.0\n');
  r = script('doctor.mjs', ['--root', root, '--json']);
  const ids = r.json.findings.map((f) => `${f.id}:${f.message.split(' ')[0]}`);
  assert.ok(!ids.includes('file.license:No'), JSON.stringify(r.json.findings));
  assert.ok(!ids.some((i) => i.startsWith('root.unexpected:LICENSE')), 'allowed at the root without root.allow');
  // Not a license file: still flagged.
  write(path.join(root, 'LICENSE-notes extra'), 'x\n');
  r = script('doctor.mjs', ['--root', root, '--json']);
  assert.ok(r.json.findings.some((f) => f.id === 'root.unexpected' && f.message.startsWith('LICENSE-notes extra')));
});

test('doctor reports version drift between VERSION and manifests', () => {
  const root = scaffolded({ packages: ['lib:ts-library'] });
  write(path.join(root, 'src', 'lib', 'package.json'), JSON.stringify({ name: 'lib', version: '9.9.9' }, null, 2));
  const r = script('doctor.mjs', ['--root', root, '--json']);
  assert.ok(r.json.findings.some((f) => f.id === 'version.drift'));
});

test('doctor warns when a committed dev skill is not internal', () => {
  const root = scaffolded();
  write(path.join(root, '.agents', 'skills', 'mine', 'SKILL.md'), '---\nname: mine\ndescription: x\n---\n');
  git(root, 'add', '-A');
  const r = script('doctor.mjs', ['--root', root, '--json']);
  assert.ok(r.json.findings.some((f) => f.id === 'skills.internal'));
});
