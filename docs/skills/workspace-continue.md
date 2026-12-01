# workspace-continue

Keep a workspace change continuable across agents and sessions. **Always on** for every phase and every step of every plan task — not only session start/end. Chat is not the record; the change folder is.

## Use it

> Pick up where we left off.
>
> Continue the dark mode change.
>
> Status?
>
> Context is low — hand off.
>
> Is this ready to merge?

## What it does

1. **Start:** `change.mjs list` / `show` → read `status.md` → open plan task → load Always-on workspace skills + that task's skills.
2. **Every task step:** implement / verify / review / docs for one task only; rewrite `status.md` in the same step; tick + CHANGELOG + PR body when the task finishes.
3. **Stop / hand off / claim done:** rewrite `status.md` (Now / Next / Do not redo). A cold agent must be able to continue without the chat.
4. **Ready:** all tasks ticked (including Close-out docs + SPEC), tree clean, CI green, `status.md` honest — otherwise do not say ready.

`change.mjs new` seeds `status.md`. Agents rewrite it; humans can too. AGENTS.md Always-on makes this mandatory when workspace skills are installed.

## See also

- [The workflow](../workflow.md)
- [How agents pick skills](../skill-routing.md)
- [workspace-changes](workspace-changes.md) — files
- [workspace-git](workspace-git.md) — commits and PRs
