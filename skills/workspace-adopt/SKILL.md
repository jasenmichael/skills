---
name: workspace-adopt
description: Audit an existing repository against the standard workspace layout and conventions, write a migration report listing every move, new file, rewrite, risk and open decision, then stop. Only after the user approves, apply it phase by phase on a branch, with a commit per phase and a PR. Use when the user wants to migrate, convert, restructure, standardize or "bring up to our standard" an existing repo, workspace or project, or asks what it would take.
---

# workspace-adopt

Two stages with a hard stop between them. **Stage 1 writes nothing in the repository.**

`S` means this skill's `scripts/` folder. It uses the same scripts and templates as workspace-init.

## Stage 1: audit and report

### 1. Inventory (read-only)

```sh
node S/doctor.mjs --root . --json > "$TMPDIR/adopt-doctor.json"
git status --short                     # must be clean; if not, stop and ask the user to commit or stash
git log --oneline -1
gh pr list --state open --json number,title,headRefName 2>/dev/null
```

Then find what doctor cannot judge:

- **Packages:** every manifest (`package.json`, `Cargo.toml`, `pyproject.toml`, `go.mod`) and the folder that owns it; the stack of each (`node S/scaffold.mjs stacks`; generators and build-output settings in [references/stacks.md](references/stacks.md)).
- **Build outputs and who reads them:** `dist/`, `out/`, `target/`, `.output/`, and the CI steps, Dockerfiles, deploy configs and `files`/`exports` fields that reference them.
- **Path references:** for every path you plan to move, `git grep -n -- '<old path>'` across code, configs, CI and docs.
- **Agent files:** `CLAUDE.md`, `.cursorrules`, `.cursor/rules/`, `.github/copilot-instructions.md`, `.windsurfrules`, `GEMINI.md`, existing `AGENTS.md`, `.claude/skills/`.
- **Versioning and changelog:** where versions live today, existing tags (`git tag --sort=-v:refname | head`), any changelog-like files.
- **Tooling:** `.nvmrc`, `.node-version`, `.tool-versions`, `rust-toolchain.toml`, `Makefile`, `justfile`, `Taskfile.yml`, package scripts.
- **Open PRs** whose changed files (`gh pr view <n> --json files`) touch paths you will move.

### 2. Map

Classify every finding with the rules in [references/mapping.md](references/mapping.md):

| Action | Meaning |
|---|---|
| **create** | New file from the templates (AGENTS.md, VERSION, mise.toml…) |
| **move** | `git mv` to its place; lists every reference that must change with it |
| **merge** | Fold content into an existing target (agent rules → AGENTS.md, HISTORY.md → CHANGELOG.md) |
| **rewrite** | Same file, changed content (CI paths, build output settings) |
| **keep** | Already conforms, or allowed via `root.allow` |
| **decide** | Needs the user: unclear owner, possible deletion, trade-offs |

Nothing is ever classified as delete. Candidates for deletion go under **decide**.

### 3. Write the report

Use [references/report-template.md](references/report-template.md). It is a plan in the workspace's own format: phases of tasks with ids, so after approval it is executed like any other change. Write it **outside the repo** (`$TMPDIR/adopt-<repo>.md`), show it, and give a five-line summary: finding counts, risk level, the riskiest moves, and the decisions needed.

### 4. Stop

Ask the user to approve the report, answer the **decide** items, and say whether to proceed. Do not continue without an explicit yes. If they change the plan, update the report and show it again.

## Stage 2: apply (after approval)

1. **Branch:** `git fetch origin && git switch -c chore/adopt-workspace origin/main`.
2. **Config first:** write `.agents/workspace.json` with `node S/scaffold.mjs config …`, using the packages and stacks from the inventory and the current version.
3. **Phases, in this order, one commit each** (the report's tasks are ticked in the same commit):
   1. **Additive:** `node S/scaffold.mjs apply` (creates only missing files). Write `VERSION` from the current release version. Save the approved report as `.agents/docs/changes/<id>-adopt-workspace/plan.md`, with a short spec beside it.
   2. **Docs and agent files:** merge agent rules into AGENTS.md (keep their meaning; drop duplicates of what AGENTS.md already says); make CLAUDE.md the single line `@AGENTS.md`; move human docs to `docs/` and community files to `.github/`; convert the changelog (keep every entry; map headings to Keep a Changelog sections).
   3. **Source moves:** one package per commit. `git mv`, then update every reference the report listed, then build and test that package before the next.
   4. **Tooling:** `mise.toml` (replacing `.nvmrc`/`.tool-versions`), CI via `mise run ci`, release workflow, build output to `build/<package>/`, `mise run version:sync`.
   5. **Decisions:** only the deletions and changes the user approved.
4. **After every phase:** run the project's existing build and tests, then `node scripts/workspace/doctor.mjs`. If anything fails, fix it inside the phase or stop and report. Never continue on red.
5. **Skills:** `node scripts/workspace/skills-sync.mjs sync`.
6. **PR:** push, open it with the title `chore: adopt workspace layout`, body from `node scripts/workspace/pr-body.mjs`, plus a "Moved paths" table so reviewers can follow the renames.
7. **Open PRs that touch moved paths:** list them in the PR body. After merge, offer to sync them with workspace-git; git's rename detection resolves most of them.

## Rules

- `git mv` for every move, so history follows the file.
- Never rewrite history, delete branches, or force-push.
- Preserve behavior: a move that changes runtime paths (imports, Docker contexts, deploy configs) is not done until those are updated and tested.
- If the repo is large, propose doing Stage 2 across several PRs (one per phase) and let the user choose.
