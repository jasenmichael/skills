# Status

Updated: 2026-12-02
Branch: `feat/0005-integration-branch`
PR: https://github.com/jasenmichael/skills/pull/6 (ready, base `main`)

## Now
- Open task: none (T1–T4 ticked)
- Done this session: INTEGRATION is `git.main`; ask-gates are in the skill; `pr-body.mjs` defaults to `origin/<git.main>`
- Works: `node --test "tests/*.test.mjs"` — 35 passed. PR #6 is ready for review and targets `main`, which is this repo's lane.
- Broken / unknown: none. GitHub check `test` succeeded before this status update.
- Tree: close-out commit records the pull request

## Next
1. Watch #6 checks. Merge only with an explicit go-ahead.
2. Blockers or human decisions: none in this pass. No `git.release` key. If a consuming app's production branch is not `main`, the agent asks before a hotfix, a ship, or a pull request whose base is `main`.

## Founder
In a consuming app's `.agents/workspace.json`, set the integration lane with the existing key:

```json
"git": { "main": "development", "merge": "squash", "sync": "merge", "taskBranches": false }
```

Change branches and draft pull requests then target `development`. Landing on `main` stays an explicit ship step. Do not add `git.release`. If the production branch is not `main`, the agent asks before a hotfix, a ship, or a pull request whose base is `main`.

## Do not redo
- Do not add a `git.release` field.
- Do not retarget hotfix or workspace-release pull requests off `main`.
- workspace-adopt still branches `chore/adopt-workspace` from `origin/main`. That was left alone on purpose.

<!-- Agents: rewrite this file at every handoff. See workspace-continue. -->
