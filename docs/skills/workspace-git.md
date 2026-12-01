# workspace-git

How work reaches `main`: a branch and draft PR per change, one commit per task with its changelog line, PRs that stay current, hotfixes, and syncing open PRs. **Always on** with [workspace-continue](workspace-continue.md) for every build/verify/review step — rewrite `status.md` and keep docs current in the same step as the commit.

## Use it

> Build the dark mode change.
>
> Continue with the next task.
>
> Just fix it / ship it / merge it.   ← still: open or resume a change (or hotfix); no dump commits
>
> Hotfix: login fails when the token is empty.
>
> Main moved; sync my open PRs.
>
> Merge it.

## A task, start to finish

```sh
git fetch --prune origin
git switch feat/0042-dark-mode || git switch -c feat/0042-dark-mode origin/main
git merge --no-edit origin/main                       # catch up; CHANGELOG.md merges itself
node scripts/workspace/change.mjs tasks 42 --open     # next task: T2 [ui] … skills: … review: …
# load Always-on + the task's skills, implement, run verify: and mise run test, run review: skills, fix findings
# add the CHANGELOG.md line under [Unreleased]
node scripts/workspace/change.mjs tick 42 T2
git add -A && git commit -m "feat(app): add theme toggle (T2)" && git push -u origin HEAD
node scripts/workspace/pr-body.mjs --json             # → title suggestion + body
gh pr create --draft … / gh pr edit <n> --title … --body-file …
# rewrite status.md (workspace-continue)
```

When every task is ticked, Close-out docs/SPEC are done, CI is green, and `status.md` says so: `gh pr ready <n>`. Merging (`gh pr merge <n> --squash --delete-branch`) happens only with your go-ahead.

The PR steps use the GitHub CLI (`gh`) and `jq`. Without `gh`, everything up to the push still works: run `node scripts/workspace/pr-body.mjs` for the body and open or update the PR in the browser.

## What the PR body contains

`pr-body.mjs` builds it from the change's files, so it never drifts:

- **Summary:** the spec's Summary.
- **Changelog:** only the lines this branch added under `[Unreleased]`, grouped by section.
- **Tasks:** the plan's checkboxes, by phase, with progress.
- **Verification:** a checklist of every `review:` skill in the plan, with the tasks that need it.
- `Closes #<issue>`, only when the spec names a GitHub issue (`Issue: #42`). Changes made with `--local` get none.

## Conventions

- Commits: Conventional Commits; one task, one commit, `(T<n>)` at the end.
- PR title: a Conventional Commit for the whole change. It becomes the squash commit on `main`.
- Changelog: same commit as the change; section by commit type ([table](../workflow.md#commits-and-the-changelog)).
- Never rewrite `main`, never force-push someone else's branch, never merge without a go-ahead.

## Hotfix

`hotfix/<slug>` from `origin/main` → failing test → fix → `Fixed`/`Security` changelog line → `fix(scope): …` → PR labelled `hotfix` → after merge, sync every open PR and offer a patch release.

## Sync open PRs

After anything lands on `main`: for each open PR on a branch you own, merge `origin/main` locally, resolve conflicts keeping both intents, fix anything main's change broke as a separate commit, run tests, push, and comment on the PR. Local merges are required for the changelog's union merge to apply.

## Parallel agents

With `git.taskBranches: true`, each agent takes one task in its own worktree on `<change-branch>--T<n>` and merges back into the change branch; the change keeps one PR.
