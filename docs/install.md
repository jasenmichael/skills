# Install

## Requirements

| Tool | Required | Why | Check |
|---|---|---|---|
| git | yes | everything, including installing skills | `git --version` |
| Node.js 20+ | yes | the skills' scripts (no npm dependencies) and `npx skills` | `node --version` |
| [mise](https://mise.jdx.dev/getting-started.html) | yes | pinned tools and the task contract in every project | `mise --version` |
| [GitHub CLI](https://cli.github.com) | no | acting on GitHub (see below) | `gh auth status` |

Scaffolding, the layout check, specs and plans, installing and linking skills, and version bumps run on Node and git alone. The skills use `gh` only for these steps:

| Skill | Uses `gh` to | Without it |
|---|---|---|
| workspace-init | create the repo, push, set squash-only merges, create labels (the optional last step) | the project is created and committed locally; set up GitHub yourself |
| workspace-changes | create the issue whose number becomes the change id | use an issue you made in the browser, or `change.mjs new <slug> --local` to number it locally |
| workspace-git | find, open, update, mark ready and merge PRs; list open PRs to sync | branches, commits and `pr-body.mjs` still work; open and update the PR in the browser |
| workspace-adopt | list open PRs that touch files it will move | the report has no open-PR list; check open PRs yourself |
| workspace-release | start the release workflow, open the release PR, check the release | `release.mjs prepare` still cuts the changelog and bumps VERSION; push the branch and open the PR in the browser |

workspace-git and the GitHub setup steps also use `jq` alongside `gh`.

Package managers and toolchains for your stacks (pnpm, cargo, uv, go) come through mise once a project exists.

## Install the collection

The collection installs with the [skills CLI](https://github.com/vercel-labs/skills), which detects your agents and puts the skills where each one reads them.

```sh
# Every project on this machine (recommended): the init and adopt skills must exist before a project does
npx skills add jasenmichael/skills -g

# One project only
npx skills add jasenmichael/skills

# See what is in the collection, or pick skills
npx skills add jasenmichael/skills --list
npx skills add jasenmichael/skills -g --skill workspace-init --skill workspace-adopt

# A specific agent
npx skills add jasenmichael/skills -g -a claude-code
```

Install the whole collection. The skills hand work to each other (init uses workspace-skills; git uses workspace-changes), and each one ships the scripts it needs, so a single skill still works on its own.

### Claude Code plugin marketplace

Not published as a plugin; use the skills CLI.

### Without the CLI

```sh
git clone https://github.com/jasenmichael/skills ~/src/skills
mkdir -p ~/.claude/skills ~/.agents/skills
for s in ~/src/skills/skills/*/; do ln -s "$s" ~/.claude/skills/; ln -s "$s" ~/.agents/skills/; done
```

## The other skills

You do not install addyosmani/agent-skills, jakubkrehel/skills, shadcn and the rest by hand. Each project lists the ones it uses in `.agents/workspace.json`, and workspace-skills installs them into `~/.agents/skills` and links them into the project:

```sh
cd my-project
mise run setup        # = node scripts/workspace/skills-sync.mjs sync
```

On a fresh clone, run that once. It installs missing skills at the commits recorded in `.agents/skills.lock.json`, then links them.

To install them globally without a project, for example to have `interview-me` before your first project:

```sh
npx skills add addyosmani/agent-skills -g
npx skills add jakubkrehel/skills -g
```

If those land in `~/.agents/skills`, workspace-skills adopts identical copies the first time it runs and reports any that differ (`--force` lets it take them over).

## Update

```sh
npx skills check
npx skills update -g          # the collection itself
```

Inside a project, ask the agent to *"check for skill updates"*: workspace-skills shows which skills changed upstream before anything is updated. [More](skills/workspace-skills.md#update)

**After you reinstall or update the collection globally**, each project must still pick up links, lock, and the AGENTS.md Always-on / routing block:

```sh
cd my-project
mise run setup                # skills-sync sync: install/link + rewrite routing
```

If the lock already matches the store and you only need links + routing: `node scripts/workspace/skills-sync.mjs link && node scripts/workspace/skills-sync.mjs routing --write`. Commit `.agents/skills.lock.json` and AGENTS.md when they change.

## Uninstall

```sh
npx skills remove -g workspace-init workspace-adopt workspace-skills workspace-changes workspace-continue workspace-git workspace-release
```

Projects keep working: their `scripts/workspace/` copies do not depend on the installed skills.
