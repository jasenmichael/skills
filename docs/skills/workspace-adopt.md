# workspace-adopt

Brings an existing repository to the [standard layout](../layout.md) and workflow. It reports everything first and changes nothing until you approve.

## Use it

> Adopt this repo.
>
> What would it take to move this project to our standard layout?
>
> Migrate this monorepo to the workspace structure, one PR per phase.

## Stage 1: the report (read-only)

The skill runs doctor, inventories packages, build outputs, path references, agent files, versions, tooling and open PRs, then classifies every finding. It lists open PRs with the GitHub CLI (`gh`); without it, that part of the report is empty and you check open PRs yourself.

| Action | Meaning |
|---|---|
| create | new file from the templates |
| move | `git mv`, with every file that references the old path |
| merge | content folded into a target (agent rules → AGENTS.md, HISTORY.md → CHANGELOG.md) |
| rewrite | same file, changed content (CI paths, build output) |
| keep | already fine, or allowed via `root.allow` |
| decide | needs you, including anything that would be deleted |

The report is written outside the repo, in the same plan format as any other change: phases of tasks, a **Decide** list with recommendations, a **Moved paths** table, and the open PRs affected. [Template](../../skills/workspace-adopt/references/report-template.md) · [Mapping rules](../../skills/workspace-adopt/references/mapping.md)

Then it stops and waits for your approval and your answers to the Decide items.

## Stage 2: applying it

On branch `chore/adopt-workspace`, one commit per phase, running the project's build and tests plus doctor after each:

1. **Additive:** config, AGENTS.md, SPEC.md, VERSION, mise.toml, `.agents/`. The approved report is saved as the change's plan.
2. **Docs and agent files:** agent rules merged into AGENTS.md, CLAUDE.md → `@AGENTS.md`, docs → `docs/`, community files → `.github/`, changelog converted with every entry kept.
3. **Source moves:** one package per commit, references updated, tested.
4. **Tooling:** mise replaces version files and task runners, CI runs `mise run ci`, release workflow, build output → `build/<pkg>/`.
5. **Approved decisions** only.

Then it links skills, opens the PR (with a Moved paths table) and lists open PRs that will need syncing.

## Guarantees

- Nothing is written to the repo before you approve.
- `git mv` for every move, so history follows.
- No deletions without an explicit decision; no history rewrites; no force-pushes.
- It stops on the first red build or test.
