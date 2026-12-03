# skills: specification

What this collection must do. Keep it true: if a skill and this file disagree, one of them is wrong.

## Purpose

A collection of agent skills, installed with `npx skills add jasenmichael/skills`. It gives every repository the same layout and every change the same path from idea to release, and it tells agents which skill to use for each task. The workspace skills are the first set; other skills can join under `skills/`.

## Users and their jobs

- **A developer starting a project** wants a repo that is ready for agents and people on the first commit, without assembling conventions by hand.
- **A developer with existing repos** wants to bring them to the same standard without breaking them, and to see the full cost before anything changes.
- **A coding agent** needs clear answers to five questions: where does this file go, how do I branch and commit, which skills apply to this task (including always-on workspace skills every step), when is a task done, and how does the next agent continue without the chat.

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

- Behavior: one folder per change in `.agents/docs/changes/<issue>-<slug>/` with `spec.md`, `plan.md` and `status.md`. Tasks are plan checkboxes in a fixed line format that carries tags, `skills:`, `review:`, `verify:` and `depends:`. ADRs go in `.agents/docs/adrs/`, ideas in `.agents/docs/backlog.md`. Always-on with workspace-continue for every phase and every task step.
- Rule: keep change docs current in the same step as the work (plan ticks, honest Impact on SPEC.md). A shipped spec is merged into the project's SPEC.md, human docs are updated, and the folder is archived.

### workspace-continue

- Behavior: always-on for every phase and every step of every plan task. Every session starts by reading the active change's `status.md`; every meaningful step and every stop rewrites it (what works, what is next, what not to redo). Claiming done, ready, merge or release without an accurate `status.md` is a failure.
- Rule: chat is not the handoff; the change folder is. Product work without a change folder is not allowed (hotfixes excepted).

### workspace-git

- Behavior: INTEGRATION is `git.main` (default `main`). At job start, if the current branch is that lane, stay on it; if another long-lived branch disagrees with the config, ask. Change branches fork from INTEGRATION and the draft pull request targets it. Push, opening or retargeting a GitHub pull request, and merging to release `main` each wait for a short yes unless that action was already asked for. Landing on `main` is an explicit ship step (one pull request from INTEGRATION into `main` when they differ). Hotfixes and release pull requests still target `main`; if production is not `main`, ask first. One Conventional Commit per task, with its changelog line in the same commit; PR title and body regenerated from the spec, plan and changelog; status.md refreshed after every pushed task; parallel agents use task branches off the change branch, then that branch merges into INTEGRATION; every open pull request synced after its base moves. "Just fix/ship it" still goes through a change (or hotfix), not a dump commit, and does not by itself merge INTEGRATION into `main` when those differ. Always-on with workspace-continue for build/verify/review steps.
- Rule: squash merges; the PR title becomes the commit on the pull request's base. Never rewrite INTEGRATION or `main`, or force-push someone else's branch. Never merge into `main` without an explicit go-ahead. There is no `git.release` key.

### workspace-release

- Behavior: `VERSION` is the only version source. The bump comes from the changelog's `[Unreleased]` section. `prepare` cuts the changelog, bumps VERSION and writes it into every package manifest. Merging the release PR tags it and creates the GitHub release.

## Skill routing

- Profiles (`core`, `ui`, `react`, `vue`, `api`, `extras`) decide which skills a project links.
- AGENTS.md carries a generated **Always on** block (when workspace skills are installed), then phase → skills, task tag → skills to load and reviews to run, plus precedence rules for overlapping skills. Every phase lists `workspace-continue` and `workspace-changes` when installed; build/verify/review also list `workspace-git`; ship lists `workspace-release`.
- Always-on means: for every plan task and every step inside it, load the workspace skills and update workspace docs in the same step (`status.md`, plan tick, CHANGELOG when user-facing, SPEC/human docs on Close-out). Method/UI skills on the task line do not replace Always-on.
- Each plan task names its method/UI skills and reviews; agents building the task follow the task line **and** Always-on. Workspace skills need not be repeated on every `skills:` line.
- Precedence puts Always-on / `workspace-continue` and other `workspace-*` ahead of method skills when paths, handoff, docs currency or shipping claims conflict.
- After a global skills reinstall or collection update, each project runs `mise run setup` (or `skills-sync` sync/link + routing) so links, lock and AGENTS.md Always-on match.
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
