# Status

Updated: 2026-12-02
Branch: `feat/0005-integration-branch`
PR: none

## Now
- Open task: T4
- Done this session: skill, SPEC, schema, workflow, configuration, and release notes
- Works: `node --test "tests/*.test.mjs"` — 35 passed. Shared script copies match.
- Broken / unknown: —
- Tree: T3 docs are in this commit

## Next
1. Commit T3, push, and open the draft pull request into main (this repo's lane)
2. Blockers or human decisions: none. Release stays `main`. No `git.release`.

## Founder
In a consuming app's `.agents/workspace.json`, set the integration lane with the existing key:

```json
"git": { "main": "development", "merge": "squash", "sync": "merge", "taskBranches": false }
```

Change branches and draft pull requests then target `development`. Landing on `main` stays an explicit ship step. Do not add `git.release`. If the production branch is not `main`, the agent asks before a hotfix, a ship, or a pull request whose base is `main`.

## Do not redo
- Do not add a `git.release` field.
- Do not retarget hotfix or workspace-release pull requests off `main`.

<!-- Agents: rewrite this file at every handoff. See workspace-continue. -->
