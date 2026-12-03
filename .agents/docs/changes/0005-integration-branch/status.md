# Status

Updated: 2026-12-02
Branch: `feat/0005-integration-branch`
PR: none

## Now
- Open task: T3
- Done this session: pr-body defaults to origin/<git.main>
- Works: change.test.mjs covers development vs an explicit --base
- Broken / unknown: —
- Tree: pr-body copies and the new test

## Next
1. Document INTEGRATION in the skill, SPEC, schema, and workflow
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
