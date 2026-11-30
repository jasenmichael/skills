# workspace-init

Creates a new repository with the [standard layout](../layout.md), agent instructions, linked skills, CI and release automation.

## Use it

> Start a new project called acme: a Nuxt app plus a Rust CLI.
>
> Scaffold a TypeScript library I can publish to npm.
>
> Set up a new repo for a Python service.

Run it in an empty folder (an empty `git init` is fine). For a folder that already has code, use [workspace-adopt](workspace-adopt.md).

## What happens

1. **Preflight**: checks git, Node 20+, mise and, after the interview, each stack's toolchain; lists everything missing at once. It also checks `gh auth status`, which only the GitHub step needs.
2. **Interview**: up to eight questions (name, description, kind, packages, license, GitHub repo, extra profiles, Docker), one at a time. You confirm one summary.
3. **Scaffold**: writes `.agents/workspace.json`, then every missing file from the templates; never overwrites.
4. **Packages**: runs each package's official generator into `src/<name>/` and points its build at `build/<name>/`; pins tools with `mise use --pin`; installs dependencies; syncs versions.
5. **Skills**: installs and links the skills for the chosen profiles; writes the routing table into AGENTS.md.
6. **Docs**: seeds SPEC.md and ROADMAP.md from the interview.
7. **Commit**: `chore: initialize workspace`.
8. **GitHub** (optional, asks first, needs `gh`): creates the repo, pushes, sets squash-only merges with the PR title as the commit, creates labels, offers branch protection. Without `gh`, the project is complete locally; do these steps yourself ([github.md](../../skills/workspace-init/references/github.md)).
9. **Verify**: doctor has no errors, `mise run ci` passes, and, if it was pushed, the first CI run is green.

## Scripts

`S` is the skill's `scripts/` folder. Run these from the project folder (or pass `--root <dir>`); the project gets its own copies in `scripts/workspace/` on `apply`. Each command takes `--json`.

```sh
node S/scaffold.mjs stacks                     # list stacks
node S/scaffold.mjs config --name acme --description "…" --kind app \
    --package app:nuxt --package cli:rust --license MIT --author "Me" --repo me/acme \
    [--profiles core,ui,vue] [--node auto|none|packages|root] [--force] [--dry-run]
node S/scaffold.mjs apply [--dry-run] [--only root,agents,github,docs,scripts,mise] [--force]
node S/scaffold.mjs vendor                     # refresh scripts/workspace/ only
```

`config` derives what it can: `node` mode (root only if every package is node), profiles (`ui` + `vue`/`react` for UI stacks, `api` for services), and version targets (each package's manifest).

## Stacks

`nuxt`, `vue-vite`, `react-vite`, `next`, `ts-library`, `node`, `rust`, `python`, `go`, `other`. Generators and build-output settings: [stacks.md](../../skills/workspace-init/references/stacks.md).

## Generated files

Root: `AGENTS.md`, `CLAUDE.md`, `README.md`, `SPEC.md`, `ROADMAP.md`, `CHANGELOG.md`, `VERSION` (0.0.0), `LICENSE` (MIT only), `.gitignore`, `.gitattributes`, `.editorconfig`, `mise.toml`, plus `package.json` and `pnpm-workspace.yaml` in node-root mode.

`.agents/`: `workspace.json`, `skills/.gitignore`, `docs/backlog.md`, `docs/adrs/0001-record-architecture-decisions.md`, `docs/adrs/0002-workspace-layout-and-workflow.md`, `docs/templates/{spec,plan,adr}.md`, `docs/changes/archive/`.

`.github/`: `workflows/ci.yml` (`mise run ci`, PR title and changelog checks), `workflows/release.yml` (release PR on demand; tag, GitHub release and `mise run publish` on merge), `dependabot.yml`, PR and issue templates, `SECURITY.md`, `CONTRIBUTING.md`.

Also `docs/` (index, install, usage, development), `skills/README.md`, `src/`, `tests/`, `scripts/workspace/*` and the `.claude/skills` link.
