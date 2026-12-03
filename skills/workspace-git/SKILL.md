---
name: workspace-git
description: "Git and pull request workflow for workspace repos. INTEGRATION is git.main (default main). Branch change work off it, open draft PRs against it, and stay on it when the checkout is already that lane. Landing on release main is an explicit ship step. Ask before push, before opening or retargeting a GitHub PR, and before merging to main. One Conventional Commit per plan task with its changelog line; keep the PR title and body current; hotfixes from main; sync open PRs after main moves. Always-on with workspace-continue for every build/verify/review task step — refresh status.md and docs in the same step as the commit. Use when implementing or continuing a task from a plan, committing, opening or updating a PR, doing an urgent fix, after a merge to main, or when the user says just fix it, do everything, ship it, or merge on a workspace repo. Open or resume a change first; never dump commits outside a plan task. Replaces generic git-workflow guidance for these repos."
---

# workspace-git

Settings come from `.agents/workspace.json` → `git`. **INTEGRATION** is `git.main` (default `main`). Merges are squash. Sync is merge unless `git.sync` is `rebase`. `git.taskBranches` defaults to false. Scripts are in `scripts/workspace/`.

**Release** is the branch `main`. There is no `git.release` key. Hotfixes, the ship step, and workspace-release pull requests target `main`. If the production branch is not `main`, or you cannot tell, ask one short question before a hotfix, a ship, or any pull request whose base is `main`.

**Always on** for build/verify/review steps: load `workspace-continue` (and `workspace-changes` for paths) with this skill. Before the first commit of a session: read the change's `status.md` and confirm the open plan task. After **every** task step that changes the tree or plan — and before you stop — rewrite `status.md` and keep CHANGELOG / PR body current.

A Founder app that integrates on `development` sets this in that app's `.agents/workspace.json` and leaves the other `git` fields as they are:

```json
"git": { "main": "development" }
```

Change branches and draft pull requests then target `development`. Landing on `main` stays a separate ship step.

## Resolve INTEGRATION

Do this at the start of the job, before creating a branch.

1. `configured` = `git.main`. If the file or the key is missing, `configured` is `main`.
2. `current` = `git rev-parse --abbrev-ref HEAD`.
3. If `current` equals `configured`, INTEGRATION is `current`. Stay on it. Branch new work from this checkout and from `origin/<configured>` after fetch. Do not switch to a different trunk first.
4. If `current` is a topic branch (`feat/`, `fix/`, `docs/`, `chore/`, `refactor/`, `perf/`, `test/`, `hotfix/`, `release/`, or a task branch ending in `--T<n>`), INTEGRATION is `configured`. Resume that topic branch when it is the change you are here to do. Do not treat it as the lane.
5. If `current` is any other long-lived name and it differs from `configured`, stop. Ask one short question: which branch is INTEGRATION? Wait for the answer.
6. `node scripts/workspace/pr-body.mjs --json` prints `base` (`origin/<INTEGRATION>`) and `integration` (the branch name). `--base` overrides the config for that run only.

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
- **PR title** is a Conventional Commit that summarizes the whole change, not the latest task. It becomes the squash commit on the pull request's base.
- **Never** rewrite INTEGRATION or `main`, force-push someone else's branch, or merge without the user's go-ahead (unless they said to merge when green).

## Ask before you push, open a PR, or ship

These gates are steps. Skip a gate only when the user already asked for that action in this turn ("push", "open the PR", "ship it", "merge"). "Ship it" and "do everything" allow the push, the draft pull request into INTEGRATION, and merging that pull request into INTEGRATION. They do not merge INTEGRATION into `main` when those are different branches. Ask: `Ship <INTEGRATION> into main too?`

When something is ambiguous, ask one short question and wait. Ambiguous means: which branch is INTEGRATION, whether to push, whether to open or update or retarget a GitHub pull request, whether to merge, or whether the base should be `main`.

1. **Push.** Before `git push`, ask: `Push <branch> to origin?`
2. **GitHub PR.** Before `gh pr create`, before `gh pr edit --base`, and before `gh pr ready`, ask: `Open or update the draft PR into <INTEGRATION>?` The base is INTEGRATION. If a pull request already exists with a different base, ask before changing it.
3. **Merge to main.** Before `gh pr merge` when the base is `main`, and before opening or merging the ship pull request from INTEGRATION into `main`, ask: `Merge into main (release)?` Merging a change pull request whose base is INTEGRATION does not land on `main` when the two differ. That merge still needs a go-ahead, and it is not the ship step.

## Start or resume a change

```sh
git fetch --prune origin
```

1. Resolve INTEGRATION. Call it `<INTEGRATION>`.
2. Branch name: the `Branch:` line in the change's spec (`feat/0042-dark-mode`).
3. If it exists on `origin`: `git switch <branch>` (it tracks the remote). Otherwise: `git switch -c <branch> origin/<INTEGRATION>`. If `origin/<INTEGRATION>` does not exist, ask.
4. Find its PR: `gh pr list --head <branch> --state open --json number,title,isDraft,baseRefName`.
5. **Sync with INTEGRATION:** `git merge --no-edit origin/<INTEGRATION>` (or `git rebase origin/<INTEGRATION>` if `git.sync` is `rebase`). CHANGELOG.md merges itself (`merge=union`); resolve anything else, run tests. Push only through the push gate.

## Do a task

1. Pick it: `node scripts/workspace/change.mjs tasks <id> --open`. Take the first open task whose `depends` are done.
2. Load Always-on workspace skills (`workspace-continue`, `workspace-changes`, this skill) **plus** the skills on the task's `skills:` line. For a `[ui]` task, that means the component library's skill for components and the `better-*` skills for each concern.
3. Implement it. Run its `verify:` command and the project's tests (`mise run test`).
4. Run the skills on its `review:` line and fix what they find.
5. Add the changelog line if it is user-facing. Keep **Impact on SPEC.md** honest; human docs wait for Close-out / `[docs]` unless this task is that work.
6. Tick it: `node scripts/workspace/change.mjs tick <id> T3`.
7. Commit everything as one commit:

   ```sh
   git add -A && git commit -m "feat(app): add theme toggle (T3)"
   ```

8. **Push gate**, then `git push -u origin HEAD`.
9. **PR gate.** If none exists yet, open a draft. If one does, update it. Either way, generate from the spec, plan and changelog. `pr-body.mjs` reads INTEGRATION from `git.main` unless you pass `--base`.

   ```sh
   node scripts/workspace/pr-body.mjs --json > "$TMPDIR/pr.json"
   jq -r .body "$TMPDIR/pr.json" > "$TMPDIR/pr.md"
   gh pr create --draft --base <INTEGRATION> --title "<conventional title>" --body-file "$TMPDIR/pr.md"   # first time
   gh pr edit <n> --title "<conventional title>" --body-file "$TMPDIR/pr.md"                             # after
   ```

   `pr-body.mjs` suggests a title (`.title`); edit it so it describes the whole change with a scope.

10. Rewrite the change's `status.md` (`workspace-continue`) so the next agent knows the open task, what works, and what is next.

11. When every task is ticked (including Close-out docs/SPEC), CI is green, and `status.md` says so: pass the PR gate, then `gh pr ready <n>` and tell the user it is ready for review. Merging into INTEGRATION needs a go-ahead. Merging into `main` needs the merge-to-main gate.

**Parallel agents on one change** (`git.taskBranches: true`): each agent works in its own worktree on `<branch>--T3`, branched from the change branch (`git worktree add ../<repo>-T3 -b <branch>--T3 <branch>`), and merges back into the change branch when the task is done. The change branch keeps the single pull request into INTEGRATION. Task branches are not pushed and get no GitHub pull request unless the user asks.

## Ship

With the user's go-ahead, squash-merge the pull request you mean to land: `gh pr merge <n> --squash --delete-branch`. The repo uses the pull request title and body as the squash commit.

- When INTEGRATION is `main`, merging the change pull request is the ship.
- When INTEGRATION is not `main`, merging the change pull request updates INTEGRATION only. Ship is one pull request from `<INTEGRATION>` into `main`, opened or retargeted only after the merge-to-main gate. Do not open a new one per change. If production is not `main`, ask before that pull request.

Then do workspace-changes' close-out if it was not part of the last task, and run **Sync open PRs**.

## Hotfix

For urgent, small fixes that are not part of a change: production bugs, security issues. The target is `main`. If production is not `main`, or you cannot tell, ask one short question before this sequence.

1. `git fetch origin && git switch -c hotfix/<slug> origin/main`
2. Write a failing test that shows the bug, then fix it (`debugging-and-error-recovery`).
3. Add a changelog line under **Fixed** (or **Security**).
4. Commit `fix(<scope>): <what was wrong>`. Push only through the push gate.
5. **PR gate**, then `gh pr create --base main --title "fix(<scope>): …" --label hotfix --body-file <(node scripts/workspace/pr-body.mjs)`
6. After it merges to `main`, merge `origin/main` into INTEGRATION when INTEGRATION is not `main` (ask if that is unclear). Run **Sync open PRs** and offer a patch release (workspace-release).

Release pull requests (workspace-release) also stay on `main`. If the version you want exists only on INTEGRATION, ship INTEGRATION into `main` first.

## Sync open PRs

Run after anything lands on `main`, and after INTEGRATION moves when change pull requests are based on it.

```sh
git fetch --prune origin
gh pr list --base <INTEGRATION> --state open --json number,headRefName,author,isCrossRepository
gh pr list --base main --state open --json number,headRefName,author,isCrossRepository
```

When INTEGRATION is `main`, that is one list. For each pull request on a branch in this repo that you or the user own (skip forks and other people's pull requests unless asked):

1. `git switch <head> && git merge --no-edit origin/<base>` (or rebase, per `git.sync`), where `<base>` is that pull request's base.
2. Resolve conflicts by keeping both intents; never drop the other side's change silently. Check that CHANGELOG.md has no duplicated or misplaced lines after the union merge.
3. Run the tests. Fix anything the incoming change broke in this branch, as its own commit: `fix(<scope>): adapt to <what changed on <base>>`.
4. Push through the push gate (`--force-with-lease` only after a rebase), regenerate the PR body if the changelog moved, and comment: `gh pr comment <n> --body "Synced with <base> after #<m>: <one line on what changed>."`

Use local merges, not GitHub's "Update branch" button: the changelog's union merge only works locally.
