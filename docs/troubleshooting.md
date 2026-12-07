# Troubleshooting

## Doctor findings

Run `mise run doctor` (or `node scripts/workspace/doctor.mjs --json`). Every finding has an id and a severity (error, warning or note); most also print a fix. Doctor exits 1 on errors, and on warnings too with `--strict`. The common findings:

| Id | Meaning | Fix |
|---|---|---|
| `config.missing` | No `.agents/workspace.json` | `scaffold.mjs config` (workspace-init) or workspace-adopt |
| `file.missing`, `dir.missing` | A required file or folder is missing | `scaffold.mjs apply` (it only creates what is missing) |
| `root.unexpected` | A file at the root that is not allowed | Move it (Docker → `docker/`, docs → `docs/`, tool configs → `src/<pkg>/`), or add it to `root.allow` |
| `root.unexpected` for a node file | Node files at the root while `project.node` is not `root` | Move into `src/<pkg>/`, or set `project.node` to `root` if every package is node |
| `claude.import` | CLAUDE.md does not import AGENTS.md | Make it the single line `@AGENTS.md`; move its content into AGENTS.md |
| `claude.skills` | `.claude/skills` missing or not a link | `ln -s ../.agents/skills .claude/skills` (or `mise run setup`) |
| `agents.routing` | AGENTS.md has no skill routing block | `skills-sync.mjs routing --write` (or `mise run setup`) |
| `skills.unlinked` | Wanted skills are not linked | `mise run setup`. Normal on a fresh clone |
| `skills.broken` | A link in `.agents/skills/` points nowhere | `mise run setup` |
| `skills.unmanaged` | A link to a path outside the repo is committed | `git rm --cached .agents/skills/<name>`, then `mise run setup` |
| `skills.internal` | A committed dev skill would be offered to users | Add `metadata:` / `internal: true` to its SKILL.md frontmatter |
| `version.drift` | A manifest's version differs from VERSION | `mise run version:sync` |
| `changelog.unreleased` | No `## [Unreleased]` | Add it under the intro |
| `changelog.date` | A release heading has no date | Use `## [1.2.0] - YYYY-MM-DD` |
| `gitignore` | `.gitignore` does not ignore `/build/` and `/data/` | Add both lines |
| `gitattributes.union` | Changelog merges will conflict | Add `CHANGELOG.md merge=union` to `.gitattributes` |

## Skills

**"NOT FOUND upstream"**: the skill was renamed or removed in its source repo. Check the repo (`npx skills add owner/repo --list`), then fix the name in `.agents/workspace.json`, or remove it.

**"CONFLICT"**: a skill with that name is already in `~/.agents/skills`, from another source or another tool, with different content. Keep one: remove the name from one source, or `skills-sync.mjs install --force` to replace it.

**Claude Code does not see project skills**: `.claude/skills` must be a symlink to `../.agents/skills`. On Windows, enable Developer Mode (or run git with `core.symlinks=true`) before cloning so symlinks are created as links.

**`npx skills add` / `update` skips a skill with "YAML parse error"**: its `SKILL.md` frontmatter is not strict YAML, usually an unquoted `description:` containing `: `. Quote the value (or use `description: >-`). In this collection `tests/frontmatter.test.mjs` catches it in CI.

**Skills changed under me**: the store is shared by all projects on the machine. `skills-sync.mjs status` shows drift against this project's lock; `link` accepts the current versions and updates the lock.

## Continuity

**Next agent re-asks what we were doing**: the previous session did not rewrite `status.md`. Open the change folder, fill Now / Next / Do not redo ([workspace-continue](skills/workspace-continue.md)), then continue from the open plan task. Always-on means every task step should have refreshed it.

**Agent skipped workspace skills mid-task**: AGENTS.md Always-on was ignored. Reload `workspace-continue` / `workspace-changes` / `workspace-git`, update `status.md` and any lagging plan/CHANGELOG/SPEC docs, then continue.

**Agent dumped a huge commit with no change folder**: stop. `change.mjs new` (or resume an existing change), split work into plan tasks, and keep commits one-task-each ([workspace-git](skills/workspace-git.md)).

**Claimed ready but docs/SPEC lag**: Close-out was skipped. Finish the `[docs]` Close-out task before merge.

**Updated jasenmichael/skills globally but this project still has old routing**: run `mise run setup` in the project (see [Install → Update](install.md#update)).

## Git and PRs

**CHANGELOG.md still conflicts**: the union merge only applies to local merges and rebases. Sync with `git merge origin/<INTEGRATION>` locally (`git.main`; `origin/main` when that is the lane) instead of GitHub's "Update branch" button. After a union merge, check for duplicated lines.

**PR check "Title is a Conventional Commit" fails**: rename the PR, e.g. `feat(app): add dark mode`.

**PR check "CHANGELOG.md updated" fails**: add a line under `[Unreleased]`, or add the `no-changelog` label if nothing user-facing changed.

## Releases

**The release PR has no CI run**: PRs created with the default `GITHUB_TOKEN` do not trigger workflows. Add a `RELEASE_TOKEN` secret ([setup](../skills/workspace-init/references/github.md#release-token-optional)), or close and reopen the PR.

**"Nothing to release"**: `[Unreleased]` has no entries.

**Wrong bump**: `release.mjs prepare --bump minor` (or major/patch) overrides the computed one; explain why in the PR.
