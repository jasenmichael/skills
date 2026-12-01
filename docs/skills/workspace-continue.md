# workspace-continue

Keep a workspace change continuable across agents and sessions. Chat is not the record; the change folder is.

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

1. **Start:** `change.mjs list` / `show` → read `status.md` → open plan task → load `workspace-git` + that task's skills.
2. **Work:** one plan task at a time; no dump commits outside the plan.
3. **Stop / hand off / claim done:** rewrite `status.md` (Now / Next / Do not redo). A cold agent must be able to continue without the chat.
4. **Ready:** all tasks ticked (including Close-out docs + SPEC), tree clean, CI green, `status.md` honest — otherwise do not say ready.

`change.mjs new` seeds `status.md`. Agents rewrite it; humans can too.

## See also

- [The workflow](../workflow.md)
- [workspace-changes](workspace-changes.md) — files
- [workspace-git](workspace-git.md) — commits and PRs
