# Getting started

Ten minutes from nothing to a repo with CI, a spec, and the first change on a branch.

## 1. Install

```sh
npx skills add jasenmichael/skills -g
```

You also need git, Node 20+ and [mise](https://mise.jdx.dev). The GitHub CLI (`gh`) is optional: it is only used for the GitHub steps (creating the repo, issues, PRs, releases). [Details](install.md)

## 2. Create a project

In an empty folder, ask your agent:

> Start a new project: a Nuxt app with a shared TypeScript library and a Rust CLI.

**workspace-init** asks a few questions (name, description, packages, license, GitHub repo), shows one summary, and after your yes:

- writes `.agents/workspace.json` and renders the layout ([what you get](layout.md))
- runs each package's own generator into `src/<name>/`
- installs and links the skills the project needs, and writes the routing table into `AGENTS.md`
- seeds `SPEC.md` from your answers
- commits, and, if you agree and `gh` is installed, creates the GitHub repo and sets squash-only merges

Check it:

```sh
mise run doctor     # layout check: no errors
mise run ci         # what CI runs
```

## 3. Ship a first change

> Spec issue #1: users can switch between light and dark themes.

1. **Define.** workspace-changes creates `.agents/docs/changes/0001-dark-mode/` with `spec.md`, `plan.md` and `status.md` from the templates; `interview-me` and `spec-driven-development` fill the spec. You approve it.
2. **Plan.** `planning-and-task-breakdown` fills in `plan.md`. Each task names its skills:

   ```
   ## Phase 1: Theme
   - [ ] T1 Semantic color tokens — skills: better-colors, test-driven-development — verify: mise run test
   - [ ] T2 [ui] [a11y] Theme toggle in header — skills: shadcn-vue, better-ui, better-accessibility — review: interface-review
   ## Close-out
   - [ ] T3 [docs] Merge spec into SPEC.md and archive — skills: workspace-changes
   ```

3. **Build.** *"Build the dark mode change."* workspace-continue reads `status.md`; workspace-git creates `feat/0001-dark-mode` from INTEGRATION (`git.main`, default `main`), does T1, commits `feat(app): add semantic color tokens (T1)` with its changelog line, and rewrites `status.md`. Push and the draft pull request into INTEGRATION wait for a short yes unless you already asked. It continues task by task, updating the pull request each time.
4. **Review.** Each task's `review:` skills run before it is ticked. When all are ticked and CI is green, the pull request is marked ready.
5. **Ship.** Squash-merge into INTEGRATION, with your go-ahead. If that lane is not `main`, landing on `main` is a separate pull request. The spec is already merged into `SPEC.md` by T3.
6. **Release.** *"Release."* workspace-release computes the version from the changelog and opens the release PR; merging it tags and creates the GitHub release, and runs `mise run publish` if the project defines it.

## 4. Bring an existing repo in

> Adopt this repo.

**workspace-adopt** audits without touching anything and gives you a report: every move with the files that reference it, every risk, every decision it needs from you. Nothing changes until you approve. [More](skills/workspace-adopt.md)

## Next

- [The workflow in detail](workflow.md)
- [How agents pick skills](skill-routing.md)
