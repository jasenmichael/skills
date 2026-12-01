# Plan: Session continuity via status.md

Branch: `feat/0001-workspace-continue`

## Phase 1 — Skill and tooling

- [x] T1 [docs] Add workspace-continue skill, status.md template, change.mjs seeding, catalog/routing — skills: documentation-and-adrs — verify: node --test tests/*.test.mjs
- [x] T2 [docs] Harden workspace-git/changes descriptions; update SPEC, README, workflow, troubleshooting — skills: documentation-and-adrs — verify: node --test tests/*.test.mjs — depends: T1

## Close-out

- [x] T3 [docs] SPEC + docs/index + skill pages match behavior; status.md current — skills: workspace-changes — verify: node --test tests/*.test.mjs — depends: T2
