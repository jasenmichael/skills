# Configuration: `.agents/workspace.json`

One file configures the workspace. `scaffold.mjs config` writes it; after that, edit it by hand. A [JSON Schema](schema/workspace.schema.json) gives editors completion and validation through the `$schema` line.

```json
{
  "$schema": "https://raw.githubusercontent.com/jasenmichael/skills/main/docs/schema/workspace.schema.json",
  "project": {
    "name": "acme",
    "description": "Acme tracks inventory for small shops.",
    "kind": "app",
    "repo": "owner/acme",
    "license": "MIT",
    "author": "Owner",
    "node": "packages",
    "packages": [
      { "name": "app", "path": "src/app", "stack": "nuxt" },
      { "name": "cli", "path": "src/cli", "stack": "rust" }
    ]
  },
  "version": { "strategy": "lockstep", "targets": ["src/app/package.json", "src/cli/Cargo.toml"] },
  "git": { "main": "main", "merge": "squash", "sync": "merge", "taskBranches": false },
  "changelog": { "conflicts": "union" },
  "skills": {
    "home": "~/.agents/skills",
    "engine": "git",
    "profiles": ["core", "ui", "vue"],
    "sources": [
      { "repo": "addyosmani/agent-skills", "profile": "core", "skills": ["interview-me", "spec-driven-development"] },
      { "repo": "unovue/shadcn-vue", "profile": "vue", "skills": ["shadcn-vue"], "when": ["components.json", "src/*/components.json"] }
    ]
  },
  "root": { "allow": [] }
}
```

## `project`

| Field | Meaning |
|---|---|
| `name` | kebab-case name; also used in templates |
| `description` | one sentence; used in README, SPEC, AGENTS |
| `kind` | `app`, `library`, `cli` or `service`; `service` turns on the `api` profile by default |
| `repo` | `owner/name` on GitHub; used for links and changelog compare URLs |
| `license`, `author` | for LICENSE (MIT is rendered; other licenses: add the file yourself) |
| `node` | `none`, `packages` or `root`: whether node files may sit at the root ([layout](layout.md#node-at-the-root-or-not)) |
| `packages[]` | `name`, `path` (always `src/<name>`), `stack` (`nuxt`, `vue-vite`, `react-vite`, `next`, `ts-library`, `node`, `rust`, `python`, `go`, `other`) |

## `version`

| Field | Meaning |
|---|---|
| `strategy` | `lockstep`: every package takes `VERSION` |
| `targets` | manifests `version-sync.mjs` writes; globs with `*` inside one path segment (`src/*/package.json`). Supports `package.json`, `Cargo.toml` (`[package]` / `[workspace.package]`), `pyproject.toml` (`[project]` / `[tool.poetry]`) |

## `git`

| Field | Default | Meaning |
|---|---|---|
| `main` | `main` | INTEGRATION branch. Change branches fork from it and draft pull requests target it. Default `main` means trunk is the lane. Set to `development` (or another long-lived branch) to keep a lane that ships to release `main` only as an explicit step. The key name stays `main`. There is no `git.release` key. |
| `merge` | `squash` | how pull requests land; the pull request title becomes the squash commit on that pull request's base |
| `sync` | `merge` | how a branch catches up with its base (INTEGRATION, or `main` for a release pull request): `merge` (no force-push) or `rebase` |
| `taskBranches` | `false` | `true` when several agents work one change in parallel: each task gets a branch and worktree off the change branch, then merges back. The change pull request still targets INTEGRATION |

Founder apps that integrate on `development` set the lane in that app's `.agents/workspace.json`:

```json
"git": { "main": "development", "merge": "squash", "sync": "merge", "taskBranches": false }
```

Hotfixes, the ship pull request, and release pull requests still target `main`. If production is not `main`, the agent asks before those.

## `changelog`

| Field | Default | Meaning |
|---|---|---|
| `conflicts` | `union` | `union`: doctor expects `CHANGELOG.md merge=union` in `.gitattributes`; `manual`: no check |

## `skills`

| Field | Default | Meaning |
|---|---|---|
| `home` | `~/.agents/skills` | the per-machine store; `WORKSPACE_SKILLS_HOME` overrides it, and `--home` overrides both |
| `engine` | `git` | `git`: clone, check out the locked commit, copy; `cli`: delegate to `npx skills add -g` (experimental) |
| `profiles` | `["core"]` | which sources are active; `scaffold.mjs config` picks them from the stacks and kind unless you pass `--profiles` |
| `sources[]` | from the catalog | see below |

A source:

| Field | Meaning |
|---|---|
| `repo` | GitHub `owner/name` |
| `url` | any git remote, instead of `repo` |
| `path` | a folder in this repo holding skills (linked relatively, never installed) |
| `ref` | branch to follow (default: the remote's default branch) |
| `skills` | list of names, or `"*"` (or omitted) for every public skill in the source |
| `profile` | the profile that activates it; omit to make it always active |
| `when` | globs; the source is active only if one matches (e.g. `components.json`) |

`scaffold.mjs config` writes the sources of every profile in the catalog, so turning a profile on is a one-word edit.

## `root`

| Field | Meaning |
|---|---|
| `allow` | extra root entries doctor accepts. Add one only when a tool requires the file at the root, and say why in the PR |
