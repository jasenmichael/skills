---
id: "0004"
slug: always-on-workspace-docs
title: Always-on workspace skills + docs every task step
type: feat
status: Approved
branch: feat/0004-always-on-workspace-docs
issue: https://github.com/jasenmichael/skills/issues/4
created: 2026-12-01
---

# Always-on workspace skills + docs every task step

## Summary

Make workspace-* skills mandatory for every phase and every step of every plan task, and require workspace docs (`status.md`, plan ticks, CHANGELOG, SPEC impact, human docs) to stay current at each step so any agent can continue from the change folder alone.

## Problem

Agents can load method skills only, skip `workspace-continue` / `workspace-changes` / `workspace-git` mid-task, and leave handoff and product docs stale. The next agent then re-derives intent from chat.

## Goals

- Generated AGENTS.md routing has an **Always on** block when workspace skills are installed.
- Every lifecycle phase lists `workspace-continue` and `workspace-changes` (plus git/release where relevant).
- Skill bodies, SPEC, and human docs say: run workspace skills every task step; update docs in the same step.
- After a global skills reinstall, projects pick up new routing via `mise run setup` / `skills-sync sync`.

## Non-goals

- Forcing `workspace-continue` onto every plan task `skills:` line (Always-on + precedence is enough).
- Changing store layout or install engines.

## Requirements

- R1: `renderRouting` emits Always-on section when any of continue/changes/git/release is active.
- R2: Every phase row includes `workspace-continue` and `workspace-changes` when installed.
- R3: SPEC and SKILL.md / docs state always-on + docs-every-step.
- R4: Tests assert Always-on and paths/git include continue+changes.
- R5: Shared copies (catalog, skills-sync, AGENTS.md.tmpl) stay identical.

## Impact on SPEC.md

- Skills: workspace-continue, workspace-changes, workspace-git, Skill routing — strengthen always-on and docs currency.

## Acceptance

- `node --test tests/*.test.mjs` passes.
- Cold agent reading AGENTS.md Always-on + status.md can continue without chat.
