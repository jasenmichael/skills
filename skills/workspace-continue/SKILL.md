---
name: workspace-continue
description: Keep a workspace change continuable across agents and sessions. Use at the start of every coding session on a workspace repo, when resuming or picking up work, before ending a turn with unfinished work, when context is low, before claiming done ready merge or release, or when the user says continue, status, handoff, or pick up where we left off. Reads and writes the active change's status.md so the next agent does not re-derive intent from chat. Prefer this over guessing from conversation history.
---

# workspace-continue

Chat is not the record. The change folder is. Every session on a workspace repo starts and ends here so the next agent can continue without you.

Companion skills: `workspace-changes` (files), `workspace-git` (branch/commits/PR), `workspace-release` (versions).

## Start or resume (do this first)

```sh
node scripts/workspace/change.mjs list
node scripts/workspace/change.mjs show <id>
```

1. Pick the in-flight change (or create one with `workspace-changes` before coding — never invent a parallel process).
2. Read, in order: `status.md` (if present) → open tasks in `plan.md` → `git status` / `git log -5 --oneline` on the change branch → open PR if any.
3. Tell the user in one sentence what you are picking up (task id + outcome).
4. Load `workspace-git` and the open task's `skills:` line. Do that task only.

If there is no change folder and the user wants product work: stop and open one (`change.mjs new …`) before editing code. Hotfixes stay on `hotfix/<slug>` per workspace-git.

## While you work

- One open plan task at a time. Tick + changelog + commit per workspace-git. No "while I'm here" dump outside the task.
- User-facing behavior → `CHANGELOG.md` `[Unreleased]` in the same commit.
- Lasting product truth → keep **Impact on SPEC.md** honest; Close-out merges it. Human docs under `docs/` update in `[docs]` tasks or Close-out, not "later".
- After each pushed task: refresh the PR body (`pr-body.mjs`) and rewrite **status.md** (below).

## Before you stop, hand off, or claim done

Update `.agents/docs/changes/<id>-<slug>/status.md` every time you:

- finish a task commit,
- hit a blocker,
- run low on context,
- end the session,
- or are about to say "done", "ready", "GTG", "merge", or "release".

Use this shape (seeded by `change.mjs new` as `status.md`):

```markdown
# Status

Updated: YYYY-MM-DD
Branch: feat/0042-dark-mode
PR: #123 (draft|ready|none)

## Now
- Open task: T3 … (or "all tasks ticked")
- Done this session: …
- Works: …
- Broken / unknown: …
- Tree: clean | list uncommitted paths

## Next
1. Exact next action (task id + command to run first)
2. Blockers or human decisions (or "none")

## Do not redo
- …
```

**Done when:** a cold agent can open `status.md` + `plan.md` and continue without reading the chat.

## Before "ready to merge" or "release"

All must be true — otherwise update `status.md` with what is left and do not claim ready:

1. Every plan task ticked (including Close-out: SPEC.md, ROADMAP, ADRs).
2. Working tree clean on the change branch; PR body current; CI green.
3. Human docs and SPEC match the product you are shipping.
4. Release only via `workspace-release` (or the project's documented Version workflow) — never hand-edit `VERSION`.

## Done when

- Active change has an accurate `status.md`.
- Next agent needs no chat transcript to continue or ship.
