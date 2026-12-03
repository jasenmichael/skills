# Plan: Integration branch is git.main

One task = one commit. A task should be reviewable in one sitting and leave the INTEGRATION branch (`git.main`) releasable.

## Phase 1 — Script

- [x] T1 [docs] Spec, plan, and status for the integration lane — skills: workspace-changes, workspace-continue — verify: test -f .agents/docs/changes/0005-integration-branch/spec.md
- [x] T2 [api] pr-body changelog base follows git.main; keep script copies identical — skills: incremental-implementation, test-driven-development — review: code-review-and-quality — verify: node --test tests/change.test.mjs — depends: T1

## Phase 2 — Docs

- [x] T3 [docs] workspace-git skill, SPEC, schema, workflow, configuration, and the Founder note — skills: documentation-and-adrs, workspace-changes — verify: node --test "tests/*.test.mjs" — depends: T2
- [ ] T4 [docs] Close-out: status.md handoff and draft pull request — skills: workspace-git, workspace-continue — verify: node --test "tests/*.test.mjs" — depends: T3
