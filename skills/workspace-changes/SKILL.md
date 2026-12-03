---
name: workspace-changes
description: Where and how to write specs, plans, tasks, status handoffs, ADRs and backlog items in a workspace repo (.agents/docs/), including the task line format with tags, skills and reviews that tells agents which skills to load for each task, and closing out a shipped change into SPEC.md and human docs. Always-on with workspace-continue for every phase and every task step — keep change docs current in the same step as the work. Use when specifying, planning or breaking down an idea, feature or issue, recording an architecture decision, adding to the backlog, checking progress on a change, finishing one, or when product work has no change folder yet — open a change before coding. Works alongside spec-driven-development and planning-and-task-breakdown (method) and workspace-continue (handoff); this skill supplies the files.
---

# workspace-changes

Every change in flight has one folder: `.agents/docs/changes/<id>-<slug>/` with `spec.md`, `plan.md`, and `status.md`. `<id>` is the GitHub issue number, zero-padded to four digits. Tasks are the checkboxes in `plan.md`; there is no separate task file.

**Always on:** load this skill (with `workspace-continue`) for every phase and every task step. Agents keep `status.md` current via `workspace-continue`, tick `plan.md` when a task finishes, and never leave SPEC impact / Close-out human docs for "later".

Run the scripts from the project: `node scripts/workspace/change.mjs …` (this skill's `scripts/` has the same file if the project has none yet).

## Define: spec

1. Make sure there is an issue (`gh issue create`, or the one the user named). Use `--local` only when there is no GitHub repo, or no `gh` to create the issue and the user has none to name.
2. `node scripts/workspace/change.mjs new <slug> --issue <n> --title "<Title>" [--type feat|fix|refactor|perf|docs|chore]`
3. Write `spec.md` with `spec-driven-development` (and `interview-me` if the idea is still vague). Requirements are numbered (`R1`…) and testable, and **Impact on SPEC.md** says which sections of the root SPEC.md will change.
4. Resolve **Open questions** with the user, then set `Status: Approved`. Do not plan an unapproved spec.

## Plan: tasks

Write `plan.md` with `planning-and-task-breakdown`. Phases of small tasks; each task is one commit that leaves INTEGRATION (`git.main`, default `main`) releasable. Keep this exact line shape, because the scripts parse it:

```
- [ ] T3 [ui] [a11y] Theme toggle in header (R2) — skills: shadcn-vue, better-ui, better-accessibility — review: interface-review — verify: mise run test — depends: T1
```

For each task, choose the fields like this:

1. **Tags:** what the task touches: `ui`, `a11y`, `copy`, `motion`, `api`, `security`, `perf`, `data`, `docs`, `infra`. No tag is fine for plain logic.
2. **skills:** one method skill (`test-driven-development` for logic, `incremental-implementation` otherwise), plus the tag's **Load while building** skills from the routing table in AGENTS.md that fit this task. Three or four at most; pick the concerns the task actually has. For `[ui]` tasks always include the component library skill (`shadcn` or `shadcn-vue`, if installed) and the `better-*` skill for each concern.
3. **review:** the tag's **Run before marking done** skills. Every `[ui]` task gets `interface-review`; whole screens or flows also get `better-interface`.
4. **verify:** the command that proves it works.
5. **depends:** only when order matters.

List only skills that are installed (the routing table shows them). The last phase is always **Close-out**, with a `[docs]` task to merge the spec into SPEC.md.

Check the plan reads back correctly: `node scripts/workspace/change.mjs tasks <id>`.

## During the build

- Next open task: `node scripts/workspace/change.mjs tasks <id> --open`
- Each step: Always-on workspace skills + the task's `skills:` / `review:` / `verify:` (see AGENTS.md Always-on). Do not skip workspace skills because a method skill is loaded.
- Tick it, in the same commit as the work: `node scripts/workspace/change.mjs tick <id> T3`
- Same step: rewrite `status.md` (`workspace-continue`); CHANGELOG if user-facing; refresh PR body after push.
- Progress across changes: `node scripts/workspace/change.mjs list`

Branching, commits and PRs are workspace-git's job. Always-on workspace skills do not need repeating on every plan `skills:` line — AGENTS.md Always-on covers them.

## Decisions: ADRs

When a change makes a decision with lasting consequences (a dependency, a data format, an architecture boundary, a convention), record it:

```sh
node scripts/workspace/change.mjs adr "Use SQLite for local storage" --status Proposed
```

Fill in Context, Decision, Consequences and Alternatives; set `Accepted` when the PR merges. Never edit an accepted ADR's decision. Write a new one that supersedes it and set the old one's status to `Superseded by NNNN`.

## Backlog

Ideas that are not ready go in `.agents/docs/backlog.md`, one line each: `- <idea> — <why it matters> (YYYY-MM-DD)`. When one is picked up, open an issue, create the change, and delete the line.

## Close-out (ship)

When the PR is merged or about to be:

1. Merge the spec into **SPEC.md**: update the sections named in **Impact on SPEC.md** so SPEC.md describes the product as it now is. Describe behavior; leave history to the changelog and the archived spec.
2. Update human docs under `docs/` (and README if needed) so they match the product a stranger would use today.
3. Set the spec's `Status: Shipped`; set any ADRs from this change to `Accepted`.
4. Move the item in ROADMAP.md (Now → gone; it is in the changelog now).
5. Final `status.md`: all tasks ticked, tree clean, what shipped in one line.
6. `node scripts/workspace/change.mjs archive <id>`

Do steps 1–5 in the PR's final task commit so SPEC, docs and code land together; archive in the same commit or straight after merge.
