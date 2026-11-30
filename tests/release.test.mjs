import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { computeBump } from '../skills/workspace-init/scripts/release.mjs';
import { readVersion, writeVersion } from '../skills/workspace-init/scripts/version-sync.mjs';
import { read, scaffolded, script, tmp, write } from './helpers.mjs';

test('computeBump follows the changelog', () => {
  assert.equal(computeBump({ Fixed: ['x'] }, '1.2.3'), 'patch');
  assert.equal(computeBump({ Added: ['x'], Fixed: ['y'] }, '1.2.3'), 'minor');
  assert.equal(computeBump({ Removed: ['x'] }, '1.2.3'), 'major');
  assert.equal(computeBump({ Changed: ['**Breaking:** renamed flag'] }, '1.2.3'), 'major');
  assert.equal(computeBump({ Removed: ['x'] }, '0.4.0'), 'minor', 'breaking is minor while 0.x');
});

test('version-sync reads and writes package.json, Cargo.toml and pyproject.toml', () => {
  const dir = tmp();
  const pkg = path.join(dir, 'package.json');
  write(pkg, '{\n    "name": "a",\n    "version": "0.1.0"\n}\n');
  assert.equal(readVersion(pkg), '0.1.0');
  assert.equal(writeVersion(pkg, '1.0.0'), '{\n    "name": "a",\n    "version": "1.0.0"\n}\n');

  const cargo = path.join(dir, 'Cargo.toml');
  write(cargo, '[package]\nname = "cli"\nversion = "0.1.0" # keep\n\n[dependencies]\nserde = { version = "1" }\n');
  assert.equal(readVersion(cargo), '0.1.0');
  assert.equal(writeVersion(cargo, '2.0.0'), '[package]\nname = "cli"\nversion = "2.0.0" # keep\n\n[dependencies]\nserde = { version = "1" }\n');

  const py = path.join(dir, 'pyproject.toml');
  write(py, '[build-system]\nrequires = ["hatchling"]\n\n[project]\nname = "x"\nversion = "0.0.1"\n');
  assert.equal(readVersion(py), '0.0.1');
  assert.match(writeVersion(py, '0.0.2'), /\[project\]\nname = "x"\nversion = "0.0.2"/);
});

test('release prepare cuts Unreleased, bumps VERSION, syncs manifests and links', () => {
  const root = scaffolded({ packages: ['lib:ts-library'] });
  write(path.join(root, 'src', 'lib', 'package.json'), JSON.stringify({ name: 'lib', version: '0.0.0' }, null, 2) + '\n');
  const plan = script('release.mjs', ['plan', '--root', root, '--json']);
  assert.equal(plan.json.next, '0.1.0');
  const r = script('release.mjs', ['prepare', '--root', root, '--date', '2026-12-01', '--json']);
  assert.equal(r.code, 0, r.stderr);
  assert.equal(read(root, 'VERSION').trim(), '0.1.0');
  assert.equal(JSON.parse(read(root, 'src', 'lib', 'package.json')).version, '0.1.0');
  const cl = read(root, 'CHANGELOG.md');
  assert.match(cl, /## \[Unreleased\]\n\n## \[0\.1\.0\] - 2026-12-01\n\n### Added\n\n- Project workspace/);
  assert.match(cl, /\[unreleased\]: https:\/\/github\.com\/me\/acme\/compare\/v0\.1\.0\.\.\.HEAD\n\[0\.1\.0\]: https:\/\/github\.com\/me\/acme\/releases\/tag\/v0\.1\.0/);
  const notes = script('release.mjs', ['notes', '--root', root]);
  assert.match(notes.stdout, /^### Added\n\n- Project workspace/);
  const again = script('release.mjs', ['prepare', '--root', root]);
  assert.equal(again.code, 2, 'nothing to release');
  // Second release links back to the first.
  write(path.join(root, 'CHANGELOG.md'), read(root, 'CHANGELOG.md').replace('## [Unreleased]\n', '## [Unreleased]\n\n### Fixed\n\n- A bug.\n'));
  script('release.mjs', ['prepare', '--root', root, '--date', '2026-12-02']);
  assert.equal(read(root, 'VERSION').trim(), '0.1.1');
  assert.match(read(root, 'CHANGELOG.md'), /\[0\.1\.1\]: https:\/\/github\.com\/me\/acme\/compare\/v0\.1\.0\.\.\.v0\.1\.1/);
  const doc = script('doctor.mjs', ['--root', root, '--json']);
  assert.equal(doc.json.counts.error, 0, JSON.stringify(doc.json.findings));
});
