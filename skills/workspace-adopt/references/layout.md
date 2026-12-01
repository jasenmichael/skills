# Workspace layout

```
<repo>/
  .agents/
    workspace.json          project config: packages, versions, git, skill profiles, root allowlist
    skills.lock.json        commit each skill source was linked at (committed)
    skills/                 development skills: git-ignored links + committed internal skills
    docs/
      changes/<id>-<slug>/  spec.md, plan.md, status.md for each change (<id> = issue number)
      changes/archive/      shipped changes
      adrs/NNNN-title.md    architecture decisions
      templates/            spec.md, plan.md, adr.md (project-owned, editable)
      backlog.md            unrefined ideas
  .claude/skills            symlink → ../.agents/skills (Claude Code reads only .claude/skills)
  .github/                  workflows (ci, release), templates, dependabot, SECURITY, CONTRIBUTING
  AGENTS.md                 instructions for every agent, including the generated skill routing
  CLAUDE.md                 one line: @AGENTS.md
  README.md                 landing page; links into docs/
  SPEC.md                   the product as it should be today
  ROADMAP.md                Now / Next / Later
  CHANGELOG.md              Keep a Changelog 1.1.0
  VERSION                   the only version source
  LICENSE
  mise.toml                 pinned tools + task contract (lint, test, build, ci, doctor, setup)
  docs/                     human docs; also the docs site source
  skills/                   skills for agents that use this project
  src/<package>/            one folder per package (may hold its own mise.toml)
  tests/                    cross-package tests
  scripts/                  repo scripts; scripts/workspace/ is generated
  docker/                   only when the project uses Docker
  build/                    git-ignored; build/<package>/ mirrors src/<package>/
  data/                     git-ignored local data
```

## Root allowlist

Always allowed: `.agents .claude .git .github .gitignore .gitattributes .editorconfig mise.toml .mise.toml mise.lock mise.local.toml AGENTS.md CLAUDE.md README.md SPEC.md ROADMAP.md CHANGELOG.md VERSION LICENSE LICENSE.md docs skills src tests scripts docker data build` License files may also be split per license (`LICENSE-MIT`, `LICENSE-APACHE`, optionally `.md`/`.txt`), as dual-licensed Rust crates do.

Also allowed when `project.node` is `"root"` (every package is a node package): `package.json pnpm-lock.yaml pnpm-workspace.yaml node_modules .npmrc .nvmrc .npmignore tsconfig.json tsconfig.base.json biome.json(c) eslint.config.* prettier config files vitest.config.* vitest.workspace.ts turbo.json dist`

Anything else needs an entry in `root.allow` in `.agents/workspace.json`, with a reason in the PR that adds it. Git-ignored entries are not checked.

## Node modes

| `project.node` | When | Root node files |
|---|---|---|
| `none` | No node packages | None |
| `packages` | Node packages alongside other languages | None; each `src/<pkg>/` is its own pnpm project |
| `root` | Every package is a node package | `package.json` (private), `pnpm-workspace.yaml` (`src/*`), lockfile |

In `packages` mode, node packages cannot link to each other through a pnpm workspace. If two node packages in a polyglot repo depend on each other, set `project.node` to `"root"` and add the non-node packages' tooling to `root.allow` as needed; record the choice in an ADR.
