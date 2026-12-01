# skills: specification

What this collection must do. Keep it true: if a skill and this file disagree, one of them is wrong.

## Purpose

A collection of agent skills, installed with `npx skills add jasenmichael/skills`. It gives every repository the same layout and every change the same path from idea to release, and it tells agents which skill to use for each task. The workspace skills are the first set; other skills can join under `skills/`.

## Users and their jobs

- **A developer starting a project** wants a repo that is ready for agents and people on the first commit, without assembling conventions by hand.
- **A developer with existing repos** wants to bring them to the same standard without breaking them, and to see the full cost before anything changes.
- **A coding agent** needs clear answers to five questions: where does this file go, how do I branch and commit, which skills apply to this task, when is a task done, and how does the next agent continue without the chat.

## The layout the skills produce

- One layout for every project (docs/layout.md) with an allowlisted root: `.agents/` (config, skill links, specs, plans, ADRs, backlog, templates), `.github/`, `AGENTS.md`, `CLAUDE.md` (`@AGENTS.md`), `README.md`, `SPEC.md`, `ROADMAP.md`, `CHANGELOG.md`, `VERSION`, `LICENSE`, `mise.toml`, `docs/`, `skills/`, `src/<package>/`, `tests/`, `scripts/`, optional `docker/`, git-ignored `build/` and `data/`.
- Node files go at the project root only when every package is a node package.
- pnpm for node packages; mise pins tool versions.
- Acceptance: a project fresh from workspace-init passes `doctor.mjs` with no errors.

## Skills

### workspace-init

- Behavior: interview (at most eight questions, one summary to confirm), write `.agents/workspace.json`, render templates for missing files only, run each package's own generator into `src/<name>/`, link skills, seed SPEC.md, commit; create the GitHub repo only if the user agrees.
- Rule: never overwrites; asks before anything leaves the machine.

### workspace-adopt

- Behavior: a read-only audit that produces a report in plan format (every move with its references, every risk, every decision), then a hard stop. After approval: phased changes on a branch, one commit per phase, build and tests after each.
- Rule: never deletes without an explicit decision; `git mv` for every move; stops on the first failure.

### workspace-skills

- Behavior: install skill sources into one store per machine (default `~/.agents/skills`), link them into the project's `.agents/skills/` (git-ignored), record the commit per source in `.agents/skills.lock.json`, and generate the skill routing block in AGENTS.md from the active profiles.
- Rule: updates are shown (which skills changed) and confirmed before they are applied.
- Rule: `.claude/skills` links to `.agents/skills` so Claude Code and other agents see the same skills.

### workspace-changes

- Behavior: one folder per change in `.agents/docs/changes/<issue>-<slug>/` with `spec.md`, `plan.md` and `status.md`. Tasks are plan checkboxes in a fixed line format that carries tags, `skills:`, `review:`, `verify:` and `depends:`. ADRs go in `.agents/docs/adrs/`, ideas in `.agents/docs/backlog.md`.
- Rule: a shipped spec is merged into the project's SPEC.md, human docs are updated, and the folder is archived.

### workspace-continue

- Behavior: every agent session on a workspace repo starts by reading the active change's `status.md` and ends by rewriting it (what works, what is next, what not to redo). Claiming done, ready, merge or release without an accurate `status.md` is a failure.
- Rule: chat is not the handoff; the change folder is. Product work without a change folder is not allowed (hotfixes excepted).

### workspace-git

- Behavior: a branch and draft PR per change; one Conventional Commit per task, with its changelog line in the same commit; PR title and body regenerated from the spec, plan and changelog; hotfix branches from main; every open PR synced after main moves. "Just fix/ship it" still goes through a change (or hotfix), not a dump commit.
- Rule: squash merges; the PR title becomes the commit on main. Never rewrite main or force-push someone else's branch.

### workspace-release

- Behavior: `VERSION` is the only version source. The bump comes from the changelog's `[Unreleased]` section. `prepare` cuts the changelog, bumps VERSION and writes it into every package manifest. Merging the release PR tags it and creates the GitHub release.

## Skill routing

- Profiles (`core`, `ui`, `react`, `vue`, `api`, `extras`) decide which skills a project links.
- AGENTS.md carries a generated table: phase → skills, task tag → skills to load and reviews to run, plus precedence rules for overlapping skills. Every phase lists `workspace-continue` when it is installed.
- Each plan task names its skills and reviews; agents building the task follow the task line.
- Precedence puts `workspace-continue` and other `workspace-*` ahead of method skills when paths, handoff or shipping claims conflict.
- The collection works with addyosmani/agent-skills (method), jakubkrehel/skills (interface quality) and shadcn/ui or shadcn-vue (components). It routes to them; it does not replace them.

## Constraints

- Each skill is self-contained: installable alone, with every script, template and reference it uses inside its own folder. Shared files are duplicated across skills and kept identical.
- Scripts: Node 20+, no dependencies, `--dry-run` and `--json` on every command, idempotent.
- SKILL.md: `name` equals the folder; `description` at most 1024 characters with no angle brackets; body under 500 lines.
- The repo itself is just skills, docs and tests. Nothing to build or release.

## Non-goals

- Replacing the method or interface skills it routes to.
- Independent per-package versions (lockstep only).
- Automated prerelease versions.
