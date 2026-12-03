# The workflow

```
  DEFINE         PLAN          BUILD         VERIFY        REVIEW        SHIP
 ┌──────┐      ┌──────┐      ┌──────┐      ┌──────┐      ┌──────┐      ┌──────┐
 │ Idea │ ───▶ │ Spec │ ───▶ │ Code │ ───▶ │ Test │ ───▶ │  QA  │ ───▶ │  Go  │
 │Refine│      │  PRD │      │ Impl │      │Debug │      │ Gate │      │ Live │
 └──────┘      └──────┘      └──────┘      └──────┘      └──────┘      └──────┘
  /spec          /plan         /build        /test        /review       /ship
```

The method for each phase comes from [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills). These skills add *where* each phase writes, *how* work reaches INTEGRATION (`git.main`, default `main`), and *which* skills each task uses. Landing on release `main` is a separate ship step when that branch is not the lane.

## Where everything is

| Thing | Where | Created by |
|---|---|---|
| Idea | `.agents/docs/backlog.md` or a GitHub issue | you |
| Spec | `.agents/docs/changes/<issue>-<slug>/spec.md` | `change.mjs new` |
| Plan and tasks | `.agents/docs/changes/<issue>-<slug>/plan.md` | `change.mjs new` (from the template), filled in by the agent |
| Session handoff | `.agents/docs/changes/<issue>-<slug>/status.md` | `change.mjs new` seeds it; agents rewrite it (`workspace-continue`) |
| Decision | `.agents/docs/adrs/NNNN-title.md` | `change.mjs adr` |
| Work | branch `<type>/<issue>-<slug>` (e.g. `feat/0042-dark-mode`) off INTEGRATION, one draft PR into that branch | workspace-git |
| What shipped | `CHANGELOG.md`, in the same commit as the change | workspace-git |
| The product today | `SPEC.md` and `docs/`, updated when a change ships | workspace-changes Close-out |
| Version | `VERSION` | workspace-release |

## Phase by phase

### Define (`/spec`)

```sh
node scripts/workspace/change.mjs new dark-mode --issue 42 --title "Dark mode"
```

This creates `spec.md` and `plan.md` from the templates. Without a GitHub issue, use `--local` instead of `--issue`; the change gets the next free number.

Then write the spec with `spec-driven-development` (and `interview-me` while the idea is still vague): summary, problem, goals, non-goals, numbered requirements, acceptance criteria, design notes, and which SPEC.md sections it changes. Resolve the open questions and set `Status: Approved`.

### Plan (`/plan`)

`planning-and-task-breakdown` writes phases of small tasks into `plan.md`, one line each:

```
- [ ] T2 [ui] [a11y] Theme toggle (R2) — skills: shadcn-vue, better-ui, better-accessibility — review: interface-review — verify: mise run test — depends: T1
```

Tags decide the skills ([how](skill-routing.md)). The last phase is always Close-out.

### Build (`/build`)

[workspace-continue](skills/workspace-continue.md) is **always on**: every session starts by reading `status.md`, and **every task step** rewrites it. Load Always-on workspace skills plus the task's method/UI skills. For each task, workspace-git:

1. syncs the change branch with INTEGRATION (`git.main`);
2. loads Always-on + the task's `skills:`, implements it, runs `verify:` and `mise run test`;
3. runs the task's `review:` skills and fixes what they find;
4. adds the changelog line, ticks the task, and commits once: `feat(app): add theme toggle (T2)`;
5. asks before pushing, then pushes and regenerates the PR title and body (`pr-body.mjs`) against INTEGRATION;
6. rewrites `status.md` (and keeps SPEC impact / Close-out docs honest) so the next agent can continue without the chat.

### Verify (`/test`) and review (`/review`)

Per task, as above. The PR is marked ready when every task is ticked (including Close-out), CI is green, and `status.md` says so. For the change as a whole, the Review row of the routing table in AGENTS.md lists the review skills (`code-review-and-quality` and others).

### Ship (`/ship`)

Squash-merge into INTEGRATION, with your go-ahead. The pull request title becomes that squash commit (a Conventional Commit), and the body becomes its description (workspace-init sets this up when it configures the GitHub repo). If INTEGRATION is not `main`, landing on `main` is a later pull request from the lane into `main`, opened only when you ask. The Close-out task has already merged the spec into `SPEC.md` and updated human docs; the change folder moves to `changes/archive/`. Then every other open pull request is synced with its base.

Release when it makes sense, not on every merge: [workspace-release](skills/workspace-release.md).

## Hotfixes

For urgent, small fixes that are not part of a change:

```
main ──●─────────────●──── (squash: fix(api): reject empty tokens)
        \           /
         hotfix/empty-token
```

1. `hotfix/<slug>` from `main`; a failing test first, then the fix. If the production branch is not `main`, ask before starting.
2. A `Fixed` or `Security` changelog line; commit `fix(<scope>): …`; pull request labelled `hotfix`, base `main`.
3. After merge: if INTEGRATION is not `main`, merge `main` into it. Sync every open pull request with its base and fix anything the hotfix broke in them; offer a patch release.

## Commits and the changelog

| Commit type | Changelog section |
|---|---|
| `feat` | Added (Changed if it alters existing behavior) |
| `fix` | Fixed (Security for vulnerabilities) |
| visible `perf` / `refactor` | Changed |
| deprecations / removals | Deprecated / Removed |
| `test`, `ci`, `chore`, invisible refactors | nothing |

Breaking entries start with `**Breaking:**`. CI checks that a PR's title is a Conventional Commit and that it touched CHANGELOG.md (label `no-changelog` to skip).

`CHANGELOG.md merge=union` in `.gitattributes` lets parallel PRs add lines under `[Unreleased]` without conflicts when branches are synced locally.
