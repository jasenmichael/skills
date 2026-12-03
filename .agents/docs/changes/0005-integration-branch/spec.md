# Integration branch is git.main

- Change: `0005-integration-branch` · Issue: — · Type: feat
- Branch: `feat/0005-integration-branch`
- Status: Approved
- Created: 2026-12-02

## Summary

workspace-git treats `git.main` as the INTEGRATION branch (default `main`). Change branches fork from it and draft pull requests target it. If the checkout is already on that lane, work starts there. Push, opening or retargeting a GitHub pull request, and merging to release `main` each wait for a short yes unless that action was already asked for. Landing on `main` is an explicit ship step. Founder: in a consuming app's `.agents/workspace.json`, set `"git": { "main": "development" }` and leave `merge`, `sync`, and `taskBranches` as they are. Do not add `git.release`. Hotfixes and the ship step still target `main`. If production is not `main`, the agent asks before a hotfix, a ship, or a pull request whose base is `main`.

## Problem

The skill always branches from `origin/main` and opens pull requests with `--base main`. A long-lived integration lane such as `development` is forced through trunk on every change. Shipping to production and integrating a task are the same step.

## Goals

- `git.main` is INTEGRATION. The field name stays `main`.
- At job start, if the current branch is that lane, stay on it.
- Change branches fork from INTEGRATION. The draft pull request base is INTEGRATION.
- Parallel agents still use task branches off the change branch, then merge into the change branch, then into INTEGRATION.
- Push, GitHub pull request, and merge-to-main are explicit ask steps.
- Hotfix, ship, and release still target `main`. Ask first when production is not `main` or is unclear.
- `pr-body.mjs` diffs the changelog against `origin/<git.main>` unless `--base` is passed.

## Non-goals

- A `git.release` key.
- Changing release automation so it targets INTEGRATION.
- Removing change folders, status.md, one commit per task, changelog rules, draft pull requests, task branches, or the hotfix path.
- Retargeting workspace-adopt's one-time `chore/adopt-workspace` branch in this change.

## Requirements

- R1: workspace-git documents how INTEGRATION is resolved (`git.main`, else `main`; prefer the current branch when it is that lane; ask when another long-lived branch disagrees).
- R2: Start, sync, and `gh pr create --base` use INTEGRATION. Ship and hotfix commands still use `main`, with an ask when production is not `main`.
- R3: Ask-gates for push, GitHub pull request, and merge-to-main are written as steps. Ambiguity is one short question.
- R4: `pr-body.mjs` defaults its changelog base to `origin/<git.main>`. `--base` still wins. Shared copies stay identical.
- R5: SPEC, schema, configuration, workflow, and the workspace-git doc match. The Founder `git.main: development` note is in this change's status and in the pull request summary.

## Acceptance criteria

- [x] R1: An agent can name INTEGRATION from config and from the current branch without guessing.
- [x] R2: Skill steps show `--base <INTEGRATION>` for change pull requests and `--base main` for hotfix and ship.
- [x] R3: Push, pull request, and merge-to-main each have a question to ask and a case that skips it.
- [x] R4: `node --test` covers a repo whose `git.main` is `development`: the delta follows `origin/development`, and `--base origin/main` overrides it.
- [x] R5: Schema description of `git.main` calls it the INTEGRATION branch. Docs do not tell every change to merge straight to `main` when the lane differs.

## Design notes

INTEGRATION is the name of the lane. The config key remains `git.main` so existing workspace.json files keep working. Default `main` means trunk and integration are the same branch, which is today's behavior.

RELEASE is the branch `main`. No second key. When they differ, the change pull request updates INTEGRATION only. One pull request from INTEGRATION into `main` is the ship step, opened only when asked.

`pr-body.mjs` JSON includes `base` and `integration` so agents can read the resolved lane.

## Impact on SPEC.md

workspace-git behavior and rule bullets. They name INTEGRATION, the ask-gates, and that release `main` is a separate ship step.

## Open questions

None. Ship, hotfix, and release stay on `main`. No `git.release` in this pass.
