# workspace-skills

Installs, updates and links the agent skills a project depends on, and keeps the routing table in AGENTS.md current.

## Use it

> Set up the skills for this project.
>
> Check for skill updates.
>
> Add antfu/skills' nuxt skill to this project.
>
> Claude doesn't see the project skills.

Inside a project, `mise run setup` does the common case without an agent.

## How it works

```
.agents/workspace.json  ──(profiles, sources)──▶  skills-sync.mjs
                                                     │
            ~/.agents/.cache/skills/<owner>__<repo>  │  git clone / fetch, checkout locked commit
                                                     ▼
            ~/.agents/skills/<name>/          one copy per machine (the store)
                                                     │
            .agents/skills/<name>  ──symlink──▶       │  per project, git-ignored
            .claude/skills ──symlink──▶ .agents/skills
            .agents/skills.lock.json          commit per source (committed)
            AGENTS.md routing block           phases and tags → skills (committed)
```

- **Which skills:** sources whose `profile` is in `skills.profiles` and whose `when` globs match.
- **Which version:** a fresh install uses the commit in the lock; `--update` takes the latest.
- **Links are git-ignored**, listed in a managed block in `.agents/skills/.gitignore` (without a trailing slash, because git treats a symlink as a file).
- **Skills you install another way** (e.g. `npx skills add -g`) that are already in the store are adopted if identical, and reported as a conflict if not.

## Commands

```sh
node scripts/workspace/skills-sync.mjs status              # wanted / installed / linked / drift
node scripts/workspace/skills-sync.mjs check               # newer upstream commits, changed skills (network)
node scripts/workspace/skills-sync.mjs install [--update] [--source owner/repo] [--force] [--engine git|cli]
node scripts/workspace/skills-sync.mjs link                # links, .gitignore block, .claude/skills, lock
node scripts/workspace/skills-sync.mjs routing [--write]   # AGENTS.md routing block
node scripts/workspace/skills-sync.mjs sync                # install missing + link + routing --write
```

All take `--root`, `--home`, `--dry-run` and `--json`.

## Update

The agent runs `check`, shows which skills changed in each source, summarizes the diff (calling out new commands, network access or tools), and asks before it runs `install --update` for the sources you pick. The lock changes, so it is committed: `chore(skills): update <source> to <sha>`.

Because the store is shared, an update moves every project on the machine; other projects show drift in `status` until their lock is refreshed with `link`.

After a **global** `npx skills add` / `update -g`, still run `mise run setup` **inside each project** so `.agents/skills` links, the lock, and the AGENTS.md Always-on / routing block match the new collection.

## Project-only skills

Commit them as real folders in `.agents/skills/<name>/` with `metadata: { internal: true }` in the frontmatter. Skills for *users* of the project go in `skills/` at the root.

## Profiles shipped in the catalog

`core`, `ui`, `react`, `vue`, `api`, `extras`. [What each contains](../skill-routing.md#1-profiles-decide-what-is-installed)
