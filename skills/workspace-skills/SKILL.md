---
name: workspace-skills
description: Check, install, update and link the agent skills a project depends on (addyosmani/agent-skills, jakubkrehel/skills, shadcn, this collection and any others in .agents/workspace.json). Installs into one global store (~/.agents/skills), links into the project's .agents/skills, keeps the lock and the AGENTS.md skill routing current, and shows what changed upstream before updating. Use when the user asks to set up, check, update, add, remove or fix skills, when skills are missing or broken on a new machine, or after adding components.json.
---

# workspace-skills

`S` means this skill's `scripts/` folder. Inside a project that has `scripts/workspace/`, use those copies instead: same code, no skill install needed (`mise run setup` runs `sync`).

## How it fits together

| Piece | Where | Committed |
|---|---|---|
| Which skills, by profile | `.agents/workspace.json` → `skills.profiles`, `skills.sources` | yes |
| Commit each source was linked at | `.agents/skills.lock.json` | yes |
| The skills themselves | `~/.agents/skills/<name>/` (one copy per machine) | no |
| Per-project links | `.agents/skills/<name>` → store | no (managed block in `.agents/skills/.gitignore`) |
| Claude Code's view | `.claude/skills` → `../.agents/skills` | yes (the link) |
| Routing for agents | AGENTS.md, between `workspace:routing` markers | yes |

A source is active when its `profile` is in `skills.profiles` and its `when` globs (if any) match a file; for example `shadcn/ui` activates only once `components.json` exists.

## Check

```sh
node S/skills-sync.mjs status      # wanted vs installed vs linked; flags drift from the lock
node S/skills-sync.mjs check       # network: newer upstream commits, and which skills changed
```

Report it as a short table. Only `check` uses the network.

## Install or repair (new machine, missing links)

```sh
node S/skills-sync.mjs sync        # install missing at the locked commit → link → rewrite routing
```

`install` exits non-zero when a skill is **NOT FOUND upstream** (renamed or removed) or a **CONFLICT** (a different source already installed that name). Report both; neither should block other work.

## Update (always ask first)

1. `node S/skills-sync.mjs check`. If everything is current, say so and stop.
2. For each source with updates, show the changed skills. To review the content, diff the cached clone: `git -C ~/.agents/.cache/skills/<owner>__<repo> diff <installed>..<latest> -- <skill paths>`. Summarize what changed in plain words, and call out anything that adds commands, network access or new tools: skills run with the agent's permissions.
3. Ask which sources to update. Then `node S/skills-sync.mjs install --update --source <owner/repo>` for each, and `node S/skills-sync.mjs link`.
4. The lock changed, so commit it: `chore(skills): update <source> to <short sha>`.

The store is shared by every project on the machine. Updating it moves every project to the new version; other projects show **drift** in `status` until their lock is updated with `link`.

### After a global reinstall or collection update

`npx skills add jasenmichael/skills -g` (or `npx skills update -g`) refreshes the collection in agent skill paths. **Each project still needs a local sync** so links, lock, and the AGENTS.md Always-on / routing block match the new skills:

```sh
cd <project>
mise run setup    # = node scripts/workspace/skills-sync.mjs sync
# or, after store already updated: node scripts/workspace/skills-sync.mjs link && node scripts/workspace/skills-sync.mjs routing --write
```

If `workspace-continue` (or another core workspace skill) is missing from `.agents/workspace.json` → `skills.sources`, add it under the `jasenmichael/skills` core source, then `mise run setup`. Commit the lock (and AGENTS.md routing) when they change.

## Add a source or skill

Edit `.agents/workspace.json` → `skills.sources`:

```json
{ "repo": "owner/repo", "profile": "core", "skills": ["skill-a", "skill-b"] }
```

Use `"skills": "*"` for every public skill in the repo, `"ref": "branch"` to follow a branch other than the default, `"url"` for a non-GitHub remote, `"path": "skills"` for skills inside this repo, and `"when": ["components.json"]` to activate only when a file exists. Then run `sync`.

To turn a whole profile on or off, edit `skills.profiles` (`core`, `ui`, `react`, `vue`, `api`, `extras`) and run `sync`; links for skills no longer wanted are removed.

## Engines

`git` (default) clones each source into `~/.agents/.cache/skills/`, checks out the locked or latest commit, and copies the skill folders into the store, so the result is exact and works offline once cached. `--engine cli` delegates to `npx skills add -g` instead (experimental; the CLI picks its own global folder and cannot install a specific commit).

## Project skills

Skills for developing this project only go straight into `.agents/skills/<name>/` as real folders, committed, with this in their frontmatter so `npx skills add` on the repo does not offer them to users:

```yaml
metadata:
  internal: true
```

Skills for people who *use* the project go in `skills/` at the root instead.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Doctor: `skills.unlinked` | `sync` (normal on a fresh clone) |
| Doctor: `skills.unmanaged` | A link to an absolute path was committed. `git rm --cached .agents/skills/<name>` then `link` |
| `CONFLICT` on install | Two sources ship the same skill name. Keep one: remove the name from the other source |
| Link says `shadowed` | A committed folder has the same name as a wanted skill. Rename one |
| Claude Code doesn't see project skills | `.claude/skills` must be a symlink to `../.agents/skills`; `link` recreates it |
| Store somewhere else | Set `skills.home` in the config or `WORKSPACE_SKILLS_HOME` |
