# Layout

```
<repo>/
  .agents/
    workspace.json          project config (see configuration.md)
    skills.lock.json        commit each skill source was linked at
    skills/                 development skills: git-ignored links + committed internal skills
    docs/
      changes/<id>-<slug>/  spec.md + plan.md + status.md per change (<id> = issue number)
      changes/archive/      shipped changes
      adrs/NNNN-title.md    architecture decisions
      templates/            spec, plan and ADR templates (edit them to suit the project)
      backlog.md            unrefined ideas
  .claude/skills            symlink → ../.agents/skills
  .github/                  CI, release, dependabot, PR and issue templates, SECURITY, CONTRIBUTING
  AGENTS.md                 instructions for every agent, incl. generated skill routing
  CLAUDE.md                 @AGENTS.md
  README.md                 landing page, links into docs/
  SPEC.md                   the product as it should be today
  ROADMAP.md                Now / Next / Later / Not planned
  CHANGELOG.md              Keep a Changelog 1.1.0
  VERSION                   the only version source
  LICENSE
  mise.toml                 pinned tools + tasks (lint, test, build, ci, doctor, setup, version:sync)
  docs/                     human docs; docs site source
  skills/                   skills for agents that USE this project
  src/<package>/            one folder per package; may have its own mise.toml
  tests/                    cross-package tests
  scripts/                  repo scripts; scripts/workspace/ is generated
  docker/                   only if the project uses Docker
  build/                    git-ignored; build/<package>/ mirrors src/<package>/
  data/                     git-ignored local data
```

## Why this shape

- **Two audiences, two doc folders.** `docs/` is for people (and a docs site). `.agents/docs/` is the working memory of the project: specs, plans, decisions. Keeping them apart stops agent working files from cluttering user docs, and the reverse.
- **Two skill folders.** `skills/` ships with the project for people who build on it (`npx skills add owner/repo` finds it). `.agents/skills/` is for developing the project. Committed folders there are marked `metadata.internal: true` so the skills CLI does not offer them to users.
- **`.claude/skills` is a link.** Claude Code reads project skills only from `.claude/skills/`; most other agents read `.agents/skills/`. One link serves both.
- **One folder per change.** A change's spec and plan move together and are archived together. Tasks live in the plan, so there is one place to look.
- **A clean root.** The root is what people see first on GitHub. It holds the files that tools and GitHub require there, plus a few human entry points.

## Root allowlist

Always allowed:

```
.agents .claude .git .github .gitignore .gitattributes .editorconfig
mise.toml .mise.toml mise.lock mise.local.toml
AGENTS.md CLAUDE.md README.md SPEC.md ROADMAP.md CHANGELOG.md VERSION LICENSE LICENSE.md
docs skills src tests scripts docker data build
```

License files may also be `LICENSE.txt` or split per license (`LICENSE-MIT`, `LICENSE-APACHE`, optionally with `.md`/`.txt`), as dual-licensed Rust crates do. Doctor accepts any of these as the root license.

When `project.node` is `"root"` (every package is a node package), also: `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `node_modules`, `.npmrc`, `.nvmrc`, `.npmignore`, `tsconfig.json`, `tsconfig.base.json`, Biome, ESLint and Prettier configs, Vitest configs, `turbo.json`, `dist`.

Anything else needs an entry in `root.allow`. Git-ignored files (`.env`, editor folders) are not checked. `mise run doctor` enforces this locally and in CI.

## Node at the root, or not

| `project.node` | Use when | Root node files |
|---|---|---|
| `none` | No node packages | none |
| `packages` | Node packages next to other languages | none: each `src/<pkg>/` is its own pnpm project |
| `root` | Every package is a node package (including a single npm package) | private `package.json`, `pnpm-workspace.yaml` (`src/*`), lockfile |

An npm package still lives in `src/<name>/` and is published from there; the root `package.json` is private and only holds the workspace.

In `packages` mode, node packages cannot depend on each other through a pnpm workspace. If a polyglot repo needs that, set `project.node` to `"root"` and record the choice in an ADR.

## Build output

Every package builds into `build/<package>/`. The generated mise tasks do this for Rust (`CARGO_TARGET_DIR`), Python (`uv build --out-dir`) and Go (`go build -o`); for node packages, set the bundler's output directory ([stack notes](../skills/workspace-init/references/stacks.md)).
