# workspace-changes

Specs, plans, tasks, session status, ADRs and the backlog, all in `.agents/docs/`. It also sets the task line format that tells agents which skills each task uses.

## Use it

> Spec issue #42: dark mode.
>
> Plan the dark mode change.
>
> Record a decision: we're using SQLite for local storage.
>
> Add "export to CSV" to the backlog.
>
> Where are we on dark mode?
>
> Close out dark mode.

It works with `spec-driven-development` and `planning-and-task-breakdown`: they bring the method, and this skill decides the files and the format.

## A change

```
.agents/docs/changes/0042-dark-mode/
  spec.md      what and why: summary, problem, goals, non-goals, R1…Rn, acceptance, design notes, impact on SPEC.md
  plan.md      phases of tasks
  status.md    handoff for the next agent (workspace-continue rewrites this every task step)
```

Always-on with [workspace-continue](workspace-continue.md): every phase and every task step keeps these files current (plan ticks, honest Impact on SPEC.md; human docs on Close-out).

`0042` is the GitHub issue number, zero-padded. With `--local`, it is the next free number instead. Branch: `feat/0042-dark-mode` (the prefix is the change's `--type`).

The skill creates the issue with the GitHub CLI (`gh issue create`) or uses one you name. Without `gh`, create the issue in the browser, or use `--local`.

## The task line

```
- [ ] T2 [ui] [a11y] Theme toggle in header (R2) — skills: shadcn-vue, better-ui, better-accessibility — review: interface-review — verify: mise run test — depends: T1
```

| Part | Meaning |
|---|---|
| `T2` | id; the commit ends with `(T2)` |
| `[ui] [a11y]` | tags: `ui`, `a11y`, `copy`, `motion`, `api`, `security`, `perf`, `data`, `docs`, `infra` |
| `skills:` | what to load while building: a method skill plus the tag's skills that fit |
| `review:` | what to run before ticking |
| `verify:` | the command that proves it works |
| `depends:` | tasks that must be done first |

[How the skills are chosen](../skill-routing.md)

## Commands

```sh
node scripts/workspace/change.mjs new <slug> --issue <n> [--title "…"] [--type feat|fix|chore|docs|refactor|perf|test|build|ci]
node scripts/workspace/change.mjs new <slug> --local          # no GitHub issue: next free number
node scripts/workspace/change.mjs list [--all]
node scripts/workspace/change.mjs show <id>
node scripts/workspace/change.mjs tasks <id> [--open]
node scripts/workspace/change.mjs tick <id> <T#> [--undo] [--dry-run]
node scripts/workspace/change.mjs archive <id> [--dry-run]
node scripts/workspace/change.mjs adr "<title>" [--status Proposed]
```

`<id>` can be `42`, `0042`, `0042-dark-mode` or `dark-mode`. All commands take `--root` and `--json`. The ones that write (`new`, `tick`, `archive`, `adr`) also take `--dry-run`: they print what they would do and change nothing. Templates come from `.agents/docs/templates/`, which you can edit; if one is missing, the copy shipped with the script is used.

## Close-out

In the PR's last task: SPEC.md and human docs under `docs/` match the product today, the spec is marked Shipped, ADRs are marked Accepted, the ROADMAP item is removed, and `status.md` records what shipped. Then `change.mjs archive` moves the folder to `changes/archive/` (with `git mv` when it is tracked), in the same commit or right after merge.
