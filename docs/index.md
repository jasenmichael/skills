# skills documentation

Agent skills that give every repository the same layout and every change the same path from idea to release, and that tell agents which skill to use for each task.

## Start here

- [Getting started](getting-started.md): install, create a project, ship a first change
- [Install](install.md): every install option, requirements, updating, uninstalling

## Concepts

- [The workflow](workflow.md): define → plan → build → verify → review → ship, and hotfixes
- [How agents pick skills](skill-routing.md): profiles, the routing table, task lines
- [Layout](layout.md): where everything goes, and the root allowlist
- [Configuration](configuration.md): `.agents/workspace.json`, field by field

## Skills

| Skill | Docs |
|---|---|
| workspace-init | [Create a new repo](skills/workspace-init.md) |
| workspace-adopt | [Migrate an existing repo](skills/workspace-adopt.md) |
| workspace-skills | [Install, update and link skills](skills/workspace-skills.md) |
| workspace-changes | [Specs, plans, tasks, ADRs, backlog](skills/workspace-changes.md) |
| workspace-continue | [Session handoff via status.md](skills/workspace-continue.md) |
| workspace-git | [Commits, PRs, hotfixes, syncing](skills/workspace-git.md) |
| workspace-release | [Versions, changelog, publishing](skills/workspace-release.md) |

## Help

- [Troubleshooting](troubleshooting.md)
