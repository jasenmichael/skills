# Status

Updated: 2026-12-01
Branch: feat/0004-always-on-workspace-docs
PR: #5 (https://github.com/jasenmichael/skills/pull/5)

## Now
- Open task: all tasks ticked; open PR
- Done this session: Always-on routing, catalog/precedence, SKILL.md + docs + SPEC, AGENTS.tmpl, tests (34 pass), copies identical
- Works: `node --test tests/*.test.mjs`
- Broken / unknown: none
- Tree: dirty until commit/push

## Next
1. Commit, push, `gh pr create` for #4
2. After merge: user reinstalls skills globally, then `mise run setup` in each project (e.g. stackr)
3. Blockers: none

## Do not redo
- Do not require workspace-continue on every plan task `skills:` line — Always-on covers it
- Consumer projects still need `mise run setup` after global reinstall

<!-- Agents: rewrite this file at every handoff. See workspace-continue. -->
