import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'workspace-init', 'scripts');

export function tmp(prefix = 'ws-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

export function git(cwd, ...args) {
  return execFileSync('git', ['-c', 'user.email=test@example.com', '-c', 'user.name=Test', '-c', 'init.defaultBranch=main', ...args], { cwd, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim();
}

/** Run a workspace script; returns { code, stdout, stderr, json }. */
export function script(name, args, { cwd, env = {} } = {}) {
  const r = spawnSync(process.execPath, [path.join(SRC, name), ...args], { cwd, encoding: 'utf8', env: { ...process.env, ...env } });
  let json = null;
  try { json = JSON.parse(r.stdout); } catch { /* not json */ }
  return { code: r.status, stdout: r.stdout, stderr: r.stderr, json };
}

/** A fresh git repo with a scaffolded workspace. */
export function scaffolded({ packages = ['app:nuxt', 'cli:rust'], extra = [] } = {}) {
  const root = tmp('ws-proj-');
  git(root, 'init', '-q');
  const pk = packages.flatMap((p) => ['--package', p]);
  const c = script('scaffold.mjs', ['config', '--root', root, '--name', 'acme', '--description', 'Acme.', '--repo', 'me/acme', ...pk, ...extra]);
  if (c.code !== 0) throw new Error(c.stderr || c.stdout);
  const a = script('scaffold.mjs', ['apply', '--root', root]);
  if (a.code !== 0) throw new Error(a.stderr || a.stdout);
  return root;
}

/** A local git repo that looks like an upstream skills repo. */
export function fakeUpstream(skills, { internal = [] } = {}) {
  const dir = tmp('ws-up-');
  for (const name of skills) writeSkill(path.join(dir, 'skills', name), name);
  for (const name of internal) writeSkill(path.join(dir, '.agents', 'skills', name), name, true);
  git(dir, 'init', '-q');
  git(dir, 'add', '-A');
  git(dir, 'commit', '-qm', 'init');
  return dir;
}

export function writeSkill(dir, name, internal = false, body = 'Body.') {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'SKILL.md'), `---\nname: ${name}\ndescription: Test skill ${name}. Use when testing.\n${internal ? 'metadata:\n  internal: true\n' : ''}---\n\n${body}\n`);
}

export const read = (...p) => fs.readFileSync(path.join(...p), 'utf8');
export const write = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); };
export const editJSON = (file, fn) => { const d = JSON.parse(fs.readFileSync(file, 'utf8')); fn(d); fs.writeFileSync(file, JSON.stringify(d, null, 2) + '\n'); };
