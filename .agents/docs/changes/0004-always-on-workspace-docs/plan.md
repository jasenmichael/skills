# Plan: Always-on workspace skills + docs every task step

## Phase 1 — Spec + routing

- [x] T1 [docs] Spec + plan + status for #4 — skills: workspace-changes, workspace-continue — review: — verify: test -f .agents/docs/changes/0004-always-on-workspace-docs/spec.md
- [x] T2 [api] Always-on block + every-phase continue/changes in skills-sync renderRouting; sync catalog copies — skills: incremental-implementation, workspace-skills — review: code-review-and-quality — verify: node --test tests/skills-sync.test.mjs — depends: T1

## Phase 2 — Skill bodies + docs

- [x] T3 [docs] Update workspace-* SKILL.md, AGENTS.md.tmpl, SPEC, human docs — skills: documentation-and-adrs, workspace-changes — review: — verify: rg -n "Always on" docs/skill-routing.md SPEC.md skills/workspace-continue/SKILL.md — depends: T2
- [x] T4 [docs] Close-out: SPEC merged, status.md, PR — skills: workspace-git, workspace-continue — review: — verify: node --test "tests/*.test.mjs" — depends: T3
