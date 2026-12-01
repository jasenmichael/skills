# skills

**Agent skills that set up a repository the same way every time, and then run every change through the same path from idea to release.**

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

```sh
npx skills add jasenmichael/skills -g
```

Then tell your agent *"start a new project"* or *"adopt this repo"*.

## What you get

| Skill | Use it to |
|---|---|
| [workspace-init](docs/skills/workspace-init.md) | Create a new repo: layout, AGENTS.md, CI, releases, linked skills |
| [workspace-adopt](docs/skills/workspace-adopt.md) | Migrate an existing repo: a full report first, changes only after you approve |
| [workspace-skills](docs/skills/workspace-skills.md) | Install, update and link the skills a project uses, pinned per project |
| [workspace-changes](docs/skills/workspace-changes.md) | Specs, plans, tasks, ADRs and backlog, in one predictable place |
| [workspace-continue](docs/skills/workspace-continue.md) | Always-on: `status.md` every task step so the next agent can continue without the chat |
| [workspace-git](docs/skills/workspace-git.md) | Task commits, a PR that stays current, hotfixes, syncing open PRs |
| [workspace-release](docs/skills/workspace-release.md) | One `VERSION`, a changelog-driven bump, tag and publish on merge |

They work with the skills you already use: [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) for the method, [jakubkrehel/skills](https://github.com/jakubkrehel/skills) for interface quality, and [shadcn/ui](https://ui.shadcn.com/docs/skills) or shadcn-vue for components. These skills decide where things go; those decide how the work is done.

## The workflow

```
  DEFINE        PLAN          BUILD         VERIFY        REVIEW        SHIP
  /spec    →    /plan    →    /build   →    /test    →    /review  →   /ship
  spec.md       plan.md       1 task =      verify:       review:       squash merge,
  (issue #)     tasks with    1 commit +    per task      per task      SPEC.md updated,
                skills:       changelog                                 release
```

AGENTS.md Always-on makes workspace skills mandatory every task step (with docs kept current). Every plan task also names method/UI skills and reviews, for example:

```
- [ ] T3 [ui] Theme toggle in header — skills: shadcn-vue, better-ui, better-accessibility — review: interface-review
```

The task tags (`ui`, `api`, `security`…) map to skills through a routing table that is generated into each project's AGENTS.md. [How agents pick skills →](docs/skill-routing.md)

## The layout

```
<repo>/
  .agents/      workspace.json, skills.lock.json, skills/ (links), docs/ (changes, adrs, backlog, templates)
  .github/      CI, release, templates
  AGENTS.md     CLAUDE.md → @AGENTS.md
  README.md  SPEC.md  ROADMAP.md  CHANGELOG.md  VERSION  LICENSE  mise.toml
  docs/  skills/  src/<package>/  tests/  scripts/  [docker/]  build/ data/ (ignored)
```

The root is allowlisted and checked in CI. [Full layout →](docs/layout.md)

## Documentation

- [Getting started](docs/getting-started.md): install, first project, first change
- [Install](docs/install.md): every install option, and what the skills need on your machine
- [The workflow](docs/workflow.md): idea to release, with the exact commands
- [How agents pick skills](docs/skill-routing.md)
- [Layout](docs/layout.md) and [configuration](docs/configuration.md)
- [Troubleshooting](docs/troubleshooting.md)

## Requirements

`git`, Node 20 or newer and [mise](https://mise.jdx.dev). The [GitHub CLI](https://cli.github.com) (`gh`) is optional: the skills use it only to act on GitHub (create the repo, issues, PRs, release runs). Without it, everything else still works, and you do the GitHub steps in the browser. [Details](docs/install.md#requirements)

Works with any agent that reads `AGENTS.md` and Agent Skills: Claude Code, Codex, Cursor, Gemini CLI, Copilot, OpenCode and others.

## Tests

The scripts the skills run have tests (Node 20+, no dependencies):

```sh
node --test "tests/*.test.mjs"
```

GitHub runs the same command on every push and pull request.

## License

[MIT](LICENSE)
