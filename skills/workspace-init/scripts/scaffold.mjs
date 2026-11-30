#!/usr/bin/env node
// scaffold — create the workspace layout. Never overwrites existing files unless told to.
//
//   node scaffold.mjs config --name <n> [--description "…"] [--kind app|library|cli|service]
//        [--package <name>:<stack>]… [--license MIT] [--author "…"] [--repo owner/name]
//        [--profiles core,ui,vue] [--node auto|none|packages|root] [--force]
//        → writes .agents/workspace.json (the only input the other commands need)
//
//   node scaffold.mjs apply [--only root,agents,github,docs,scripts,mise] [--force] [--dry-run]
//        → renders templates for every missing file, creates dirs and the .claude/skills link,
//          writes mise.toml tasks per package, vendors scripts into scripts/workspace/
//
//   node scaffold.mjs vendor [--dry-run]   refresh scripts/workspace/ from this copy of the scripts
//   node scaffold.mjs stacks               list known stacks
//
// Stacks: nuxt, vue-vite, react-vite, next, ts-library, node, rust, python, go, other.

import fs from 'node:fs';
import path from 'node:path';
import {
  Plan, UserError, configPath, emit, isMain, list, loadCatalog, loadConfig, main, parseArgs, readText, render,
  rootFrom, scriptDir, slugify, today,
} from './lib.mjs';
import { renderRouting, ROUTING_END, ROUTING_START } from './skills-sync.mjs';

const HERE = scriptDir(import.meta.url);
export const SCHEMA_URL = 'https://raw.githubusercontent.com/jasenmichael/skills/main/docs/schema/workspace.schema.json';
export const VENDORED = ['lib.mjs', 'doctor.mjs', 'skills-sync.mjs', 'change.mjs', 'release.mjs', 'version-sync.mjs', 'pr-body.mjs', 'catalog.json'];

const NODE_TASKS = { dev: 'pnpm run dev', lint: 'pnpm run --if-present lint', test: 'pnpm run --if-present test', build: 'pnpm run --if-present build' };
export const STACKS = {
  nuxt: { lang: 'node', ui: 'vue', manifest: 'package.json', tasks: NODE_TASKS },
  'vue-vite': { lang: 'node', ui: 'vue', manifest: 'package.json', tasks: NODE_TASKS },
  'react-vite': { lang: 'node', ui: 'react', manifest: 'package.json', tasks: NODE_TASKS },
  next: { lang: 'node', ui: 'react', manifest: 'package.json', tasks: NODE_TASKS },
  'ts-library': { lang: 'node', manifest: 'package.json', tasks: NODE_TASKS },
  node: { lang: 'node', manifest: 'package.json', tasks: NODE_TASKS },
  rust: {
    lang: 'rust', manifest: 'Cargo.toml',
    tasks: { dev: 'cargo run', lint: 'cargo clippy --all-targets -- -D warnings', test: 'cargo test', build: 'cargo build --release' },
    env: (pkg) => ({ CARGO_TARGET_DIR: '{{out}}' }),
  },
  python: {
    lang: 'python', manifest: 'pyproject.toml',
    tasks: { lint: 'uv run ruff check .', test: 'uv run pytest', build: 'uv build --out-dir {{out}}' },
  },
  go: {
    lang: 'go', manifest: null,
    tasks: { dev: 'go run .', lint: 'go vet ./...', test: 'go test ./...', build: 'go build -o {{out}}/ ./...' },
  },
  other: { lang: 'other', manifest: null, tasks: {} },
};
const TOOLS = { node: { node: 'lts', pnpm: 'latest' }, rust: { rust: 'stable' }, python: { python: '3', uv: 'latest' }, go: { go: 'latest' }, other: {} };

// ---------- config ----------

function parsePackages(values) {
  return list(values).map((spec) => {
    const [name, stack = 'other'] = spec.split(':');
    const n = slugify(name);
    if (!n) throw new UserError(`Bad --package "${spec}" (use name:stack, e.g. app:nuxt)`);
    if (!STACKS[stack]) throw new UserError(`Unknown stack "${stack}" for ${n}. Known: ${Object.keys(STACKS).join(', ')}`);
    return { name: n, path: `src/${n}`, stack };
  });
}

export function deriveNode(packages) {
  const langs = packages.map((p) => STACKS[p.stack].lang);
  if (!langs.includes('node')) return 'none';
  return langs.every((l) => l === 'node') ? 'root' : 'packages';
}

export function deriveProfiles(kind, packages) {
  const p = new Set(['core']);
  for (const pkg of packages) {
    const s = STACKS[pkg.stack];
    if (s.ui) { p.add('ui'); p.add(s.ui); }
  }
  if (kind === 'service') p.add('api');
  return [...p];
}

export function buildConfig(opts) {
  if (!opts.name) throw new UserError('--name is required');
  const packages = parsePackages(opts.package);
  const kind = opts.kind || 'app';
  const node = !opts.node || opts.node === 'auto' ? deriveNode(packages) : opts.node;
  const catalog = loadCatalog(HERE);
  const profiles = list(opts.profiles).length ? list(opts.profiles) : deriveProfiles(kind, packages);
  const sources = [];
  for (const [profile, def] of Object.entries(catalog.profiles || {})) {
    for (const s of def.sources || []) sources.push({ ...s, profile });
  }
  const targets = [...new Set(packages.map((p) => STACKS[p.stack].manifest && `${p.path}/${STACKS[p.stack].manifest}`).filter(Boolean))];
  return {
    $schema: SCHEMA_URL,
    project: {
      name: slugify(opts.name),
      description: opts.description || '',
      kind,
      repo: opts.repo || null,
      license: opts.license || 'MIT',
      author: opts.author || '',
      node,
      packages,
    },
    version: { strategy: 'lockstep', targets },
    git: { main: 'main', merge: 'squash', sync: 'merge', taskBranches: false },
    changelog: { conflicts: 'union' },
    skills: { home: '~/.agents/skills', engine: 'git', profiles, sources },
    root: { allow: [] },
  };
}

// ---------- mise ----------

const tomlStr = (s) => JSON.stringify(s);

export function renderMise(config) {
  const pkgs = config.project.packages || [];
  const langs = new Set(['node', ...pkgs.map((p) => STACKS[p.stack]?.lang || 'other')]);
  const tools = {};
  for (const l of langs) Object.assign(tools, TOOLS[l] || {});
  const out = [
    '# Tool versions and the task contract for this repo. CI runs `mise run ci`.',
    '# Pin exact versions with `mise use --pin <tool>@<version>`; packages may add their own mise.toml.',
    '',
    '[tools]',
    ...Object.entries(tools).map(([k, v]) => `${k} = ${tomlStr(v)}`),
    '',
    '[tasks.doctor]',
    'description = "Check the repo against the workspace layout"',
    'run = "node scripts/workspace/doctor.mjs"',
    '',
    '[tasks.setup]',
    'description = "Install and link this project\'s agent skills"',
    'run = "node scripts/workspace/skills-sync.mjs sync"',
    '',
    '[tasks."version:sync"]',
    'description = "Write VERSION into every package manifest"',
    'run = "node scripts/workspace/version-sync.mjs"',
    '',
  ];
  const groups = { lint: [], test: [], build: [], dev: [] };
  const nodeRoot = config.project.node === 'root';
  if (nodeRoot) {
    for (const t of ['lint', 'test', 'build']) {
      out.push(`[tasks."${t}:node"]`, `run = ${tomlStr(`pnpm -r run --if-present ${t}`)}`, '');
      groups[t].push(`${t}:node`);
    }
  }
  for (const pkg of pkgs) {
    const s = STACKS[pkg.stack] || STACKS.other;
    if (nodeRoot && s.lang === 'node') continue;
    for (const t of ['lint', 'test', 'build', 'dev']) {
      const cmd = s.tasks[t];
      if (!cmd) continue;
      const name = `${t}:${pkg.name}`;
      // Build output goes to build/<package>/, expressed relative to the package dir.
      const vars = { name: pkg.name, out: path.posix.relative(pkg.path, `build/${pkg.name}`) };
      out.push(`[tasks."${name}"]`, `dir = ${tomlStr(pkg.path)}`, `run = ${tomlStr(render(cmd, vars))}`);
      if (s.env) out.push(`env = { ${Object.entries(s.env(pkg)).map(([k, v]) => `${k} = ${tomlStr(render(v, vars))}`).join(', ')} }`);
      out.push('');
      groups[t].push(name);
    }
  }
  for (const t of ['lint', 'test', 'build']) {
    out.push(`[tasks.${t}]`);
    if (groups[t].length) out.push(`depends = [${groups[t].map(tomlStr).join(', ')}]`);
    else out.push(`run = ${tomlStr(`echo "no ${t} task yet: add one per package in mise.toml"`)}`);
    out.push('');
  }
  out.push('[tasks.ci]', 'description = "Everything CI runs"', 'depends = ["doctor", "lint", "test", "build"]', '');
  return out.join('\n');
}

// ---------- apply ----------

const GROUP_OF = (rel) => {
  if (rel.startsWith('.github/')) return 'github';
  if (rel.startsWith('.agents/')) return 'agents';
  if (rel.startsWith('docs/') || rel.startsWith('skills/')) return 'docs';
  if (rel.startsWith('scripts/')) return 'scripts';
  return 'root';
};

function walk(dir, base = dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(full, base));
    else out.push(path.relative(base, full));
  }
  return out;
}

const destOf = (rel) => rel.split(path.sep).map((s) => (s.startsWith('dot-') ? '.' + s.slice(4) : s)).join('/').replace(/\.tmpl$/, '');

function packagesTable(config) {
  const pkgs = config.project.packages || [];
  if (!pkgs.length) return '_No packages yet. Add them under `src/<name>/` and list them in `.agents/workspace.json`._';
  return ['| Package | Path | Stack |', '|---|---|---|', ...pkgs.map((p) => `| ${p.name} | \`${p.path}/\` | ${p.stack} |`)].join('\n');
}

export const TEMPLATE_DIRS = [path.join(HERE, '..', 'templates', 'project'), path.join(HERE, 'templates', 'project')];

export function apply(root, config, { only = [], force = false, dryRun = false, vendor = true, templatesDir = TEMPLATE_DIRS.find((d) => fs.existsSync(d)) } = {}) {
  if (!templatesDir || !fs.existsSync(templatesDir)) throw new UserError(`Project templates not found next to ${HERE}`);
  const plan = new Plan(root, { dryRun });
  const groups = new Set(list(only));
  const want = (g) => !groups.size || groups.has(g);
  const p = config.project;
  const repo = p.repo || `OWNER/${p.name}`;
  const vars = {
    name: p.name,
    title: p.name.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
    description: p.description || 'One sentence: what this is and who it is for.',
    year: new Date().getFullYear(),
    date: today(),
    author: p.author || repo.split('/')[0],
    license: p.license || 'MIT',
    repo,
    repo_url: `https://github.com/${repo}`,
    packages_table: packagesTable(config),
    node_mode: p.node,
    routing: '',
  };
  vars.routing = renderRouting(root, config, loadCatalog(HERE));

  const conditions = {
    'package.json': p.node === 'root',
    'pnpm-workspace.yaml': p.node === 'root',
    LICENSE: (p.license || 'MIT').toUpperCase() === 'MIT',
  };

  for (const rel of walk(templatesDir)) {
    const dest = destOf(rel);
    if (conditions[dest] === false) continue;
    if (!want(GROUP_OF(dest))) continue;
    const src = path.join(templatesDir, rel);
    const target = path.join(root, dest);
    if (rel.endsWith('.tmpl')) plan.write(target, render(fs.readFileSync(src, 'utf8'), vars), { overwrite: force });
    else plan.copy(src, target, { overwrite: force });
  }

  if (want('agents') || want('root')) {
    for (const d of ['.agents/skills', '.agents/docs/changes/archive', '.agents/docs/adrs', 'docs', 'src', 'tests', 'scripts']) plan.mkdir(path.join(root, d));
    plan.symlink(path.join(root, '.claude', 'skills'), path.join('..', '.agents', 'skills'));
  }

  if (want('mise')) plan.write(path.join(root, 'mise.toml'), renderMise(config), { overwrite: force });

  if (vendor && want('scripts')) {
    for (const f of VENDORED) {
      const src = path.join(HERE, f);
      if (fs.existsSync(src)) plan.copy(src, path.join(root, 'scripts', 'workspace', f), { overwrite: true });
    }
  }

  // Keep AGENTS.md routing current if AGENTS.md already existed.
  const agents = path.join(root, 'AGENTS.md');
  const current = readText(agents);
  if (current && current.includes(ROUTING_START) && !dryRun) {
    const i = current.indexOf(ROUTING_START);
    const j = current.indexOf(ROUTING_END);
    if (j > i) plan.write(agents, current.slice(0, i) + `${ROUTING_START}\n${vars.routing}\n${ROUTING_END}` + current.slice(j + ROUTING_END.length), { overwrite: true });
  }
  return { ops: plan.ops, summary: plan.summary(), dryRun };
}

// ---------- cli ----------

export async function cli(argv) {
  const args = parseArgs(argv, { boolean: ['vendor'] });
  const cmd = args._[0] || 'apply';
  const root = rootFrom(args);
  switch (cmd) {
    case 'config': {
      const file = configPath(root);
      if (fs.existsSync(file) && !args.force) throw new UserError(`${path.relative(root, file)} already exists (use --force to replace it)`);
      const config = buildConfig(args);
      if (!args['dry-run']) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(config, null, 2) + '\n'); }
      emit(args, config, (c) => `${args['dry-run'] ? '[dry run] would write' : 'Wrote'} .agents/workspace.json\nproject: ${c.project.name} (${c.project.kind}, node: ${c.project.node})\npackages: ${c.project.packages.map((x) => `${x.name}:${x.stack}`).join(', ') || 'none'}\nprofiles: ${c.skills.profiles.join(', ')}\nNext: node scaffold.mjs apply --dry-run`);
      return 0;
    }
    case 'apply': {
      const config = loadConfig(root);
      const r = apply(root, config, { only: args.only, force: args.force, dryRun: args['dry-run'], vendor: args.vendor !== false });
      const plan = new Plan(root, { dryRun: r.dryRun }); plan.ops = r.ops;
      emit(args, r, () => plan.human());
      return r.ops.some((o) => o.op === 'conflict') ? 1 : 0;
    }
    case 'vendor': {
      const config = loadConfig(root);
      const r = apply(root, config, { only: ['scripts'], dryRun: args['dry-run'] });
      const plan = new Plan(root, { dryRun: r.dryRun }); plan.ops = r.ops;
      emit(args, r, () => plan.human());
      return 0;
    }
    case 'stacks':
      emit(args, STACKS, (s) => Object.entries(s).map(([k, v]) => `${k.padEnd(11)} ${v.lang}${v.ui ? ` (ui: ${v.ui})` : ''}`).join('\n'));
      return 0;
    default:
      throw new UserError(`Unknown command "${cmd}". Use config, apply, vendor or stacks.`);
  }
}

if (isMain(import.meta.url)) main(cli);
