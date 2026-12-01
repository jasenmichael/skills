---
name: workspace-continue
description: Keep a workspace change continuable across agents and sessions. Always-on for every phase and every step of every plan task on a workspace repo — not only session start/end. Use at session start, before each task step, after implement/verify/review/tick/commit/push/PR updates, before ending a turn with unfinished work, when context is low, before claiming done ready merge or release, or when the user says continue, status, handoff, or pick up where we left off. Reads and writes the active change's status.md so the next agent does not re-derive intent from chat. Prefer this over guessing from conversation history.
---

# workspace-continue

Chat is not the record. The change folder is. This skill is **always on** for product work: every phase, every plan task, every step inside a task. Load it with the step's other skills; rewrite `status.md` in the same step so the next agent continues without you.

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

## Every task step (mandatory)

For each open plan task, run this loop — do not skip workspace skills mid-task:

1. **Before the step:** confirm open task from `status.md` / `plan.md`; load Always-on workspace skills + the task's `skills:`.
2. **Do the step:** implement, verify, review, or docs work for that task only.
3. **Update workspace docs in the same step:**
   - Rewrite **status.md** (shape below) after any meaningful progress, blocker, push, or stop.
   - When the task is finished: tick `plan.md` (`change.mjs tick`), add `CHANGELOG.md` `[Unreleased]` if user-facing, refresh PR body, keep **Impact on SPEC.md** honest.
   - Human `docs/` / README: update on Close-out or `[docs]` tasks (not "later").
4. **Commit** per workspace-git (one task = one commit) when the task is done.

One open plan task at a time. No "while I'm here" dump outside the task.

## Before you stop, hand off, or claim done

Update `.agents/docs/changes/<id>-<slug>/status.md` every time you:

- finish a task step or task commit,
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

1. Every plan task ticked (including Close-out: SPEC.md, ROADMAP, ADRs, human docs).
2. Working tree clean on the change branch; PR body current; CI green.
3. Human docs and SPEC match the product you are shipping.
4. Release only via `workspace-release` (or the project's documented Version workflow) — never hand-edit `VERSION`.

## Done when

- Active change has an accurate `status.md` after every step.
- Next agent needs no chat transcript to continue or ship.
