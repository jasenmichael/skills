# Install

## Requirements

| Tool | Why | Check |
|---|---|---|
| git | everything | `git --version` |
| Node.js 20+ | the skills' scripts (no npm dependencies) and `npx skills` | `node --version` |
| [mise](https://mise.jdx.dev/getting-started.html) | pinned tools and the task contract in every project | `mise --version` |
| [GitHub CLI](https://cli.github.com) | creating repos, PRs, releases | `gh auth status` |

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

On a fresh clone, run that once. It reinstalls at the commits recorded in `.agents/skills.lock.json`.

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

## Uninstall

```sh
npx skills remove -g workspace-init workspace-adopt workspace-skills workspace-changes workspace-git workspace-release
```

Projects keep working: their `scripts/workspace/` copies do not depend on the installed skills.
