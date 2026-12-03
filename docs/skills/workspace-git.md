# workspace-git

How work reaches INTEGRATION (`git.main`, default `main`): a branch and draft pull request per change, one commit per task with its changelog line, pull requests that stay current, hotfixes onto release `main`, and syncing open pull requests with their base. Landing on `main` is an explicit ship step when that branch is not the lane. **Always on** with [workspace-continue](workspace-continue.md) for every build/verify/review step — rewrite `status.md` and keep docs current in the same step as the commit.

## Use it

> Build the dark mode change.
>
> Continue with the next task.
>
> Just fix it / ship it / merge it.   ← still: open or resume a change (or hotfix); no dump commits. "Ship it" merges into INTEGRATION. It does not merge that lane into `main` when they differ.
>
> Hotfix: login fails when the token is empty.
>
> Main moved; sync my open PRs.
>
> Merge it.

## Resolve the lane

`git.main` is INTEGRATION. If the checkout is already that branch, start there. If it is a topic branch (`feat/…`, `hotfix/…`, a task branch `--T3`), the lane is still `git.main`. If the checkout is some other long-lived branch, ask which one is INTEGRATION.

Founder: in the app's `.agents/workspace.json`, set `"git": { "main": "development" }`. Draft pull requests then target `development`. Do not add `git.release`. Hotfixes and the ship step still use `main`; the agent asks first if production is not `main`.

## A task, start to finish

```sh
git fetch --prune origin
git switch feat/0042-dark-mode || git switch -c feat/0042-dark-mode origin/<INTEGRATION>
git merge --no-edit origin/<INTEGRATION>              # catch up; CHANGELOG.md merges itself
node scripts/workspace/change.mjs tasks 42 --open     # next task: T2 [ui] … skills: … review: …
# load Always-on + the task's skills, implement, run verify: and mise run test, run review: skills, fix findings
# add the CHANGELOG.md line under [Unreleased]
node scripts/workspace/change.mjs tick 42 T2
git add -A && git commit -m "feat(app): add theme toggle (T2)"
# ask, then: git push -u origin HEAD
node scripts/workspace/pr-body.mjs --json             # base is origin/<git.main> unless --base is set
# ask, then: gh pr create --draft --base <INTEGRATION> … / gh pr edit <n> …
# rewrite status.md (workspace-continue)
```

Ask before each of these unless you already asked for that action: push, open or retarget the GitHub pull request, merge into `main`. One short question when the lane, the push, the pull request, or a `main` base is ambiguous.

When every task is ticked, Close-out docs/SPEC are done, CI is green, and `status.md` says so: `gh pr ready <n>`. Merging (`gh pr merge <n> --squash --delete-branch`) happens only with your go-ahead. If INTEGRATION is not `main`, that merge updates the lane only. The ship pull request is `<INTEGRATION>` into `main`, one for the lane, opened only when you ask.

The PR steps use the GitHub CLI (`gh`) and `jq`. Without `gh`, everything up to the push still works: run `node scripts/workspace/pr-body.mjs` for the body and open or update the pull request in the browser.

## What the PR body contains

`pr-body.mjs` builds it from the change's files, so it never drifts. Its changelog delta is against `origin/<git.main>` unless you pass `--base`. JSON includes `base` and `integration`.

- **Summary:** the spec's Summary.
- **Changelog:** only the lines this branch added under `[Unreleased]`, grouped by section.
- **Tasks:** the plan's checkboxes, by phase, with progress.
- **Verification:** a checklist of every `review:` skill in the plan, with the tasks that need it.
- `Closes #<issue>`, only when the spec names a GitHub issue (`Issue: #42`). Changes made with `--local` get none.

## Conventions

- Commits: Conventional Commits; one task, one commit, `(T<n>)` at the end.
- PR title: a Conventional Commit for the whole change. It becomes the squash commit on the pull request's base.
- Changelog: same commit as the change; section by commit type ([table](../workflow.md#commits-and-the-changelog)).
- Never rewrite INTEGRATION or `main`, never force-push someone else's branch, never merge into `main` without a go-ahead.

## Hotfix

`hotfix/<slug>` from `origin/main` → failing test → fix → `Fixed`/`Security` changelog line → `fix(scope): …` → pull request labelled `hotfix` with base `main`. Ask first if production is not `main`. After merge, merge `main` into INTEGRATION when they differ, sync every open pull request with its base, and offer a patch release.

## Sync open PRs

After anything lands on `main`, and after INTEGRATION moves: for each open pull request on a branch you own, merge that pull request's base locally, resolve conflicts keeping both intents, fix anything the incoming change broke as a separate commit, run tests, push, and comment on the pull request. Local merges are required for the changelog's union merge to apply.

## Parallel agents

With `git.taskBranches: true`, each agent takes one task in its own worktree on `<change-branch>--T<n>` and merges back into the change branch. The change keeps one pull request into INTEGRATION.
