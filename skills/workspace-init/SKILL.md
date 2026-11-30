---
name: workspace-init
description: Create a new repository or project with the standard workspace layout (a src folder per package, docs/, skills/, .agents/ with specs, plans and ADRs, SPEC.md, VERSION, CHANGELOG.md, mise.toml), agent instructions that route every task to the right skills, linked skills, CI and release automation. Use when the user wants to start, scaffold, bootstrap, set up or initialize a new repo, workspace, project or monorepo. For an existing codebase use workspace-adopt instead.
---

# workspace-init

Creates a project that passes the layout check on its first commit and whose agents already know which skills to use for every phase and task.

`S` means this skill's `scripts/` folder (next to this file). Every script supports `--dry-run` and `--json`.

## Rules

- **Ask before anything leaves the machine:** creating the GitHub repo, pushing, changing repo settings.
- **Generators own their files.** Create each package with its official generator inside `src/<package>/` ([references/stacks.md](references/stacks.md)). Never hand-write what a generator produces.
- **Never overwrite.** If the target folder already has files (other than an empty git repo), stop and use workspace-adopt.
- **Node files at the root only when every package is a node package** (`project.node: "root"`). `mise.toml` is always at the root.
- **One confirmation, not ten.** Collect answers, show one summary, get one yes, then work without further questions unless something fails.

## Steps

### 1. Preflight

Check `git`, `node` (20 or newer), `mise`, and `gh auth status` (needed only for step 8). After step 2, check each stack's toolchain. Report everything missing in one message, with the install command for each.

### 2. Interview

Use `interview-me` if it is installed. One question at a time, at most eight, skipping anything the user already said:

1. Name (kebab-case; also the repo name)
2. One sentence: what it is and who it is for
3. Kind: `app`, `library`, `cli` or `service`
4. Packages, as `name:stack` (`app:nuxt`, `core:ts-library`, `cli:rust`). List stacks with `node S/scaffold.mjs stacks`.
5. License (default MIT)
6. GitHub `owner/repo`, public or private
7. Skill profiles beyond the defaults (defaults: `core`; plus `ui` and `vue`/`react` for UI stacks; plus `api` for services; `extras` is opt-in)
8. Docker? (creates `docker/` only if yes)

Write the config, which every later step reads:

```sh
node S/scaffold.mjs config --name acme --description "…" --kind app \
  --package app:nuxt --package core:ts-library --license MIT --author "Name" --repo owner/acme
```

Show the summary it prints (packages, node mode, profiles) and get the one confirmation. Later edits go straight into `.agents/workspace.json`.

### 3. Scaffold

```sh
node S/scaffold.mjs apply --dry-run   # show the list
node S/scaffold.mjs apply
```

This creates everything in [references/layout.md](references/layout.md): root files, `.agents/` (docs, templates, ADR 0001–0002), `.github/` (CI, release, templates), `docs/`, `skills/`, `.claude/skills → ../.agents/skills`, `mise.toml` with tasks per package, and the scripts in `scripts/workspace/`.

### 4. Packages

For each package, follow its entry in [references/stacks.md](references/stacks.md):

1. Run the generator into `src/<name>/`.
2. Point build output at `build/<name>/` and make sure `lint`, `test` and `build` scripts exist (mise tasks call them).
3. For a UI package using shadcn, run its init. That creates `components.json`, which activates the `react` or `vue` skill profile.

Then, at the root:

```sh
mise use --pin node@lts pnpm@latest     # and each other tool in mise.toml, so versions are exact
pnpm install                             # at the root if project.node is "root", else per node package
mise run version:sync                    # VERSION → every manifest
```

### 5. Skills

```sh
node scripts/workspace/skills-sync.mjs sync
```

Installs missing skills into `~/.agents/skills`, links them into `.agents/skills/`, and rewrites the routing block in AGENTS.md. If it reports a skill as **NOT FOUND upstream**, tell the user and continue; remove it from `.agents/workspace.json` if they agree. The workspace-skills skill covers updates and troubleshooting.

### 6. Seed the docs

- **SPEC.md:** from the interview, using `spec-driven-development`: purpose, users, first capabilities, non-goals, constraints. Only what is true or decided; no tasks.
- **ROADMAP.md:** the first milestone under Now.
- **README.md and docs/:** leave the placeholders that are not yet true; do not invent install steps.
- **First feature:** if the user described one, create its change folder (workspace-changes) and stop at the spec.

### 7. First commit

```sh
git add -A
git status --short      # must not list .agents/skills/<name> links; they are git-ignored
git commit -m "chore: initialize workspace"
```

### 8. GitHub (ask first)

Follow [references/github.md](references/github.md): create the repo, push, set squash-only merges with the PR title as the commit, create labels, and offer branch protection. Skip this step if the user declines or `gh` is not installed; the project is complete without it. Point them to references/github.md for doing it later.

### 9. Verify

- `mise run doctor` reports no errors.
- `mise run ci` passes locally.
- If pushed, `gh run watch` until the first CI run passes.

## Done when

Report in a few lines: path and repo URL, packages and stacks, profiles and how many skills are linked (and any not found), doctor and CI results, and the next step: *"Run /spec for your first feature."*

## If something fails

| Symptom | Fix |
|---|---|
| `already exists (use --force…)` on config | The folder is not new. Use workspace-adopt. |
| Generator refuses a non-empty `src/<name>/` | Generate into a temp folder and move its contents in. |
| `skills-sync` cannot reach GitHub | Finish the init. Run `mise run setup` later; doctor will warn until then. |
| Doctor: `root.unexpected` | Something wrote to the root (often a generator). Move it into `src/<name>/`, or add it to `root.allow` if it must live there. |
