import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { editJSON, fakeUpstream, git, read, scaffolded, script, tmp, writeSkill } from './helpers.mjs';

function setup({ skills = ['alpha', 'beta'], wanted = ['alpha', 'beta'], internal = [] } = {}) {
  const up = fakeUpstream(skills, { internal });
  const root = scaffolded({ packages: ['lib:ts-library'] });
  const home = path.join(tmp('ws-home-'), '.agents', 'skills');
  editJSON(path.join(root, '.agents', 'workspace.json'), (c) => {
    c.skills.profiles = ['core'];
    c.skills.sources = [{ repo: 'test/up', url: up, profile: 'core', skills: wanted }];
  });
  const env = { WORKSPACE_SKILLS_HOME: home };
  return { up, root, home, env, run: (...args) => script('skills-sync.mjs', [...args, '--root', root, '--json'], { env }) };
}

test('sync installs into the store, links, ignores links in git, writes lock and routing', () => {
  const { root, home, run } = setup();
  const r = run('sync');
  assert.equal(r.code, 0, r.stdout + r.stderr);
  assert.ok(fs.existsSync(path.join(home, 'alpha', 'SKILL.md')));
  assert.equal(fs.readlinkSync(path.join(root, '.agents/skills/alpha')), path.join(home, 'alpha'));
  const gi = read(root, '.agents/skills/.gitignore');
  assert.match(gi, /\n\/alpha\n\/beta\n# <<< workspace-skills/);
  assert.doesNotMatch(gi, /\/alpha\//, 'no trailing slash: git treats symlinks as files');
  git(root, 'add', '-A');
  const staged = git(root, 'diff', '--cached', '--name-only');
  assert.doesNotMatch(staged, /\.agents\/skills\/alpha/);
  assert.match(staged, /\.agents\/skills\.lock\.json/);
  const lock = JSON.parse(read(root, '.agents/skills.lock.json'));
  assert.deepEqual(lock.sources['test/up'].skills, ['alpha', 'beta']);
  assert.match(lock.sources['test/up'].commit, /^[0-9a-f]{40}$/);
  assert.match(read(root, 'AGENTS.md'), /### Other installed skills\n\n`alpha`, `beta`/);
  const s = run('status');
  assert.ok(s.json.skills.every((x) => x.installed && x.link === 'ok' && !x.drift));
  assert.equal(script('doctor.mjs', ['--root', root, '--json']).json.counts.error, 0);
});

test('missing upstream skills are reported, not fatal to the rest', () => {
  const { home, run } = setup({ wanted: ['alpha', 'better-motion'] });
  const r = run('install');
  assert.equal(r.code, 1);
  assert.deepEqual(r.json.results[0].missing, ['better-motion']);
  assert.ok(fs.existsSync(path.join(home, 'alpha')));
});

test('"*" installs public skills only, never internal ones', () => {
  const { home, run } = setup({ skills: ['alpha'], wanted: '*', internal: ['secret'] });
  run('install');
  assert.ok(fs.existsSync(path.join(home, 'alpha')));
  assert.ok(!fs.existsSync(path.join(home, 'secret')));
});

test('check sees upstream changes and names the changed skills; update applies them', () => {
  const { up, root, home, run } = setup();
  run('sync');
  writeSkill(path.join(up, 'skills', 'beta'), 'beta', false, 'New body.');
  git(up, 'commit', '-qam', 'change beta');
  const c = run('check');
  assert.equal(c.json.sources[0].upToDate, false);
  assert.deepEqual(c.json.sources[0].changedSkills, ['beta']);
  run('install', '--update');
  assert.match(read(home, 'beta', 'SKILL.md'), /New body/);
  assert.ok(run('status').json.skills.some((x) => x.drift), 'store moved ahead of the lock');
  run('link');
  assert.ok(!run('status').json.skills.some((x) => x.drift), 'link records the new commit');
  void root;
});

test('removing a profile removes its links', () => {
  const { root, run } = setup();
  run('sync');
  editJSON(path.join(root, '.agents', 'workspace.json'), (c) => { c.skills.profiles = []; });
  run('link');
  assert.ok(!fs.existsSync(path.join(root, '.agents/skills/alpha')));
  assert.doesNotMatch(read(root, '.agents/skills/.gitignore'), /\/alpha/);
});

test('a committed folder with a wanted name is reported as shadowing', () => {
  const { root, run } = setup();
  writeSkill(path.join(root, '.agents/skills/alpha'), 'alpha', true);
  run('install');
  const r = run('link');
  assert.equal(r.code, 1);
  assert.match(r.json.problems[0].problem, /already exists/);
});

test('local path sources link relatively and skip internal skills', () => {
  const root = scaffolded({ packages: [] });
  writeSkill(path.join(root, 'skills', 'mine'), 'mine');
  writeSkill(path.join(root, 'skills', 'hidden'), 'hidden', true);
  editJSON(path.join(root, '.agents', 'workspace.json'), (c) => { c.skills.profiles = ['core']; c.skills.sources = [{ path: 'skills', skills: '*', profile: 'core' }]; });
  const r = script('skills-sync.mjs', ['link', '--root', root, '--json']);
  assert.deepEqual(r.json.linked, ['mine']);
  assert.equal(fs.readlinkSync(path.join(root, '.agents/skills/mine')), path.join('..', '..', 'skills', 'mine'));
});

test('when-conditions activate sources only once their file exists', () => {
  const { root, run } = setup();
  editJSON(path.join(root, '.agents', 'workspace.json'), (c) => { c.skills.sources[0].when = ['components.json', 'src/*/components.json']; });
  assert.equal(run('status').json.skills.length, 0);
  fs.writeFileSync(path.join(root, 'src', 'components.json'), '{}');
  assert.equal(run('status').json.skills.length, 0, 'src/components.json is not src/*/components.json');
  fs.mkdirSync(path.join(root, 'src', 'web'), { recursive: true });
  fs.writeFileSync(path.join(root, 'src', 'web', 'components.json'), '{}');
  assert.equal(run('status').json.skills.length, 2);
});

test('skills already in the store from another tool are adopted when identical, reported when different', () => {
  const { home, run } = setup();
  writeSkill(path.join(home, 'alpha'), 'alpha');               // same content as upstream
  writeSkill(path.join(home, 'beta'), 'beta', false, 'Edited.'); // different
  const r = run('install');
  assert.deepEqual(r.json.results[0].installed, ['alpha']);
  assert.deepEqual(r.json.results[0].conflicts, ['beta']);
  const forced = run('install', '--force', '--update');
  assert.deepEqual(forced.json.results[0].conflicts, []);
  assert.match(read(home, 'beta', 'SKILL.md'), /Body\./);
});
