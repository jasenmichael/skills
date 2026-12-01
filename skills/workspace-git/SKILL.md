---
name: workspace-git
description: Git and pull request workflow for workspace repos. Covers starting or resuming work on a change's branch and draft PR, implementing plan tasks one commit each with a matching changelog line, keeping the PR title and body current, hotfixes from main, and syncing every open PR after main moves. Always-on with workspace-continue for every build/verify/review task step — refresh status.md and docs in the same step as the commit. Use when implementing or continuing a task from a plan, committing, opening or updating a PR, doing an urgent fix, after a merge to main, or when the user says just fix it, do everything, ship it, or merge on a workspace repo. Open or resume a change first; never dump commits outside a plan task. Replaces generic git-workflow guidance for these repos.
---

# workspace-git

Settings come from `.agents/workspace.json` → `git` (defaults: `main`, squash merges, sync by merge, no task branches). Scripts are in `scripts/workspace/`.

**Always on** for build/verify/review steps: load `workspace-continue` (and `workspace-changes` for paths) with this skill. Before the first commit of a session: read the change's `status.md` and confirm the open plan task. After **every** task step that changes the tree or plan — and before you stop — rewrite `status.md` and keep CHANGELOG / PR body current.

## Rules

- **Commits:** Conventional Commits. One plan task is one commit; end the subject with the task id: `feat(app): add theme toggle (T3)`.
- **Changelog in the same commit:** anything a user would notice adds a line under `## [Unreleased]` in CHANGELOG.md, in the section that matches the commit:

  | Commit | Section |
  |---|---|
  | `feat` | Added (or Changed, if it alters existing behavior) |
  | `fix` | Fixed |
  | `fix` for a vulnerability | Security |
  | `perf`, `refactor` with a visible effect | Changed |
  | deprecation | Deprecated |
  | removal | Removed |

  Write for users, not reviewers. Prefix breaking entries with `**Breaking:**`. Internal-only commits (`test`, `ci`, `chore`, invisible refactors) add nothing.
- **PR title** is a Conventional Commit that summarizes the whole change, not the latest task. It becomes the commit on `main`.
- **Never** rewrite `main`, force-push someone else's branch, or merge without the user's go-ahead (unless they said to merge when green).

## Start or resume a change

```sh
git fetch --prune origin
```

1. Branch name: the `Branch:` line in the change's spec (`feat/0042-dark-mode`).
2. If it exists on `origin`: `git switch <branch>` (it tracks the remote). Otherwise: `git switch -c <branch> origin/main`.
3. Find its PR: `gh pr list --head <branch> --state open --json number,title,isDraft`.
4. **Sync with main:** `git merge --no-edit origin/main` (or `git rebase origin/main` if `git.sync` is `rebase`). CHANGELOG.md merges itself (`merge=union`); resolve anything else, run tests, push.

## Do a task

1. Pick it: `node scripts/workspace/change.mjs tasks <id> --open`. Take the first open task whose `depends` are done.
2. Load Always-on workspace skills (`workspace-continue`, `workspace-changes`, this skill) **plus** the skills on the task's `skills:` line. For a `[ui]` task, that means the component library's skill for components and the `better-*` skills for each concern.
3. Implement it. Run its `verify:` command and the project's tests (`mise run test`).
4. Run the skills on its `review:` line and fix what they find.
5. Add the changelog line if it is user-facing. Keep **Impact on SPEC.md** honest; human docs wait for Close-out / `[docs]` unless this task is that work.
6. Tick it: `node scripts/workspace/change.mjs tick <id> T3`.
7. Commit everything as one commit and push:

   ```sh
   git add -A && git commit -m "feat(app): add theme toggle (T3)" && git push -u origin HEAD
   ```

8. **PR:** if none exists yet, open a draft. If one does, update it. Either way, generate from the spec, plan and changelog:

   ```sh
   node scripts/workspace/pr-body.mjs --json > "$TMPDIR/pr.json"
   jq -r .body "$TMPDIR/pr.json" > "$TMPDIR/pr.md"
   gh pr create --draft --base main --title "<conventional title>" --body-file "$TMPDIR/pr.md"   # first time
   gh pr edit <n> --title "<conventional title>" --body-file "$TMPDIR/pr.md"                     # after
   ```

   `pr-body.mjs` suggests a title (`.title`); edit it so it describes the whole change with a scope.

9. Rewrite the change's `status.md` (`workspace-continue`) so the next agent knows the open task, what works, and what is next.

10. When every task is ticked (including Close-out docs/SPEC), CI is green, and `status.md` says so: `gh pr ready <n>` and tell the user it is ready for review or merge.

**Parallel agents on one change** (`git.taskBranches: true`): each agent works in its own worktree on `<branch>--T3`, branched from the change branch (`git worktree add ../<repo>-T3 -b <branch>--T3 <branch>`), and merges back into the change branch when the task is done. The change branch keeps the single PR.

## Merge (ship)

With the user's go-ahead: `gh pr merge <n> --squash --delete-branch`. The repo is set to use the PR title and body as the squash commit. Then do workspace-changes' close-out if it was not part of the last task, and run **Sync open PRs**.

## Hotfix

For urgent, small fixes that are not part of a change: production bugs, security issues.

1. `git fetch origin && git switch -c hotfix/<slug> origin/main`
2. Write a failing test that shows the bug, then fix it (`debugging-and-error-recovery`).
3. Add a changelog line under **Fixed** (or **Security**).
4. Commit `fix(<scope>): <what was wrong>` and push.
5. `gh pr create --base main --title "fix(<scope>): …" --label hotfix --body-file <(node scripts/workspace/pr-body.mjs)`
6. After it merges, run **Sync open PRs** and offer a patch release (workspace-release).

## Sync open PRs

Run after anything lands on `main`, especially hotfixes.

```sh
git fetch --prune origin
gh pr list --base main --state open --json number,headRefName,author,isCrossRepository
```

For each PR on a branch in this repo that you or the user own (skip forks and other people's PRs unless asked):

1. `git switch <head> && git merge --no-edit origin/main` (or rebase, per `git.sync`).
2. Resolve conflicts by keeping both intents; never drop the other side's change silently. Check that CHANGELOG.md has no duplicated or misplaced lines after the union merge.
3. Run the tests. Fix anything the change on main broke in this branch, as its own commit: `fix(<scope>): adapt to <what changed on main>`.
4. Push (`--force-with-lease` only after a rebase), regenerate the PR body if the changelog moved, and comment: `gh pr comment <n> --body "Synced with main after #<m>: <one line on what changed>."`

Use local merges, not GitHub's "Update branch" button: the changelog's union merge only works locally.
