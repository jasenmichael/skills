# Session continuity via status.md

- Status: Approved
- Type: feat
- Issue: —
- Branch: `feat/0001-workspace-continue`
- Created: 2026-12-01

## Summary

Agents skip the workspace workflow, dump huge commits, and leave no handoff. Add `workspace-continue` plus `status.md` so the next agent continues from the change folder, not from chat.

## Problem

Coding agents treat workspace-* as optional when asked to "just ship it", skip Close-out docs/SPEC updates, and leave no durable status. The next session re-derives intent from a truncated chat.

## Goals

- R1: A skill with a description that fires on session start, resume, handoff, and "ready/merge/release" claims.
- R2: Every new change gets `status.md`; `change.mjs show` surfaces it.
- R3: Catalog/routing/precedence put `workspace-continue` on every phase.
- R4: Docs and SPEC describe the handoff; Close-out requires human docs + SPEC.

## Non-goals

- New CI rules or linters that fail PRs for missing status.md.
- Replacing method skills (addyosmani) or inventing a second workflow.

## Impact on SPEC.md

- Skills section: add workspace-continue; extend workspace-changes/git.
- Skill routing: precedence and phase listing.

## Acceptance

- 33 script tests pass.
- `change.mjs new` creates status.md.
- Docs list the skill; PR targets main.
