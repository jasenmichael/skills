# How agents pick skills

A project can have 40 skills available. An agent that loads the wrong ones wastes context and produces inconsistent work; one that loads none ignores the conventions. Four layers decide which skill is used for a task.

## 1. Profiles decide what is installed

`.agents/workspace.json` lists skill sources grouped into profiles, and `skills.profiles` says which are on:

| Profile | Brings | On by default for |
|---|---|---|
| `core` | addyosmani lifecycle skills (spec, plan, build, test, review, ship) + this collection | every project |
| `ui` | jakubkrehel `better-*`, `interface-review`, `build-design`; addyosmani front-end, browser testing, performance | UI stacks |
| `react` | shadcn/ui (only once `components.json` exists) | react-vite, next |
| `vue` | shadcn-vue (only once `components.json` exists) | nuxt, vue-vite |
| `api` | API design, observability | services |
| `extras` | opt-in skills (afk, variant, break, state-machine, doubt-driven-development…) | nobody |

Only linked skills are visible to agents in the project, so a CLI project never sees UI skills. Some overlapping skills are deliberately left out: `git-workflow-and-versioning` is replaced by workspace-git, and `accessibility-engineering` is in `extras` because `better-accessibility` covers UI accessibility.

## 2. AGENTS.md says which skill to use when

`skills-sync.mjs routing --write` generates a block in AGENTS.md from the skills the active profiles want and the skills linked in `.agents/skills/`. It lists only those skills. Agents read AGENTS.md at the start of every session, so it is always in context. It has three parts:

**Lifecycle:** which skills each phase uses and where its output goes.

| Phase | Command | Skills | Output |
|---|---|---|---|
| Define | /spec | `interview-me`, `idea-refine`, `spec-driven-development` · paths/git: `workspace-continue`, `workspace-changes` | changes/…/spec.md |
| Plan | /plan | `planning-and-task-breakdown` · paths/git: `workspace-continue`, `workspace-changes` | changes/…/plan.md |
| Build | /build | `incremental-implementation`, `test-driven-development` · paths/git: `workspace-continue`, `workspace-git` | commits, draft PR, status.md |
| … | | | |

**Task tags:** what to load while building a task with a tag, and what to run before ticking it.

| Tag | Use when the task… | Load while building | Run before marking done |
|---|---|---|---|
| `[ui]` | creates or changes something a person sees or touches | `shadcn-vue`, `better-layout`, `better-ui`, `better-typography`, `better-colors`, `better-writing`, `better-accessibility` … | `better-interface`, `interface-review` · `browser-testing-with-devtools` |
| `[api]` | changes a public API or module interface | `api-and-interface-design` | `code-review-and-quality` |
| `[security]` | touches auth, input, secrets, permissions | `security-and-hardening` | `security-and-hardening` |
| … | | | |

**Precedence:** what wins when two skills disagree. `workspace-continue` owns session handoff (`status.md`); other workspace-* skills decide paths, branches, commits and versions; addyosmani decides method; `better-*` decides UI details; shadcn decides component APIs.

## 3. The plan binds skills to each task

When `plan.md` is written, workspace-changes turns the routing table into explicit choices on every task line:

```
- [ ] T2 [ui] [a11y] Theme toggle in header — skills: shadcn-vue, better-ui, better-accessibility — review: interface-review
```

The planner picks the three or four skills that fit *this* task rather than everything the tag allows, and only skills that are installed. At build time the agent does not have to decide anything: workspace-git loads the task's `skills:` before writing code and runs its `review:` skills before ticking it. Because the choice is written down, a human can see and change it in review, and `pr-body.mjs` lists every review in the PR's verification checklist.

## 4. Skill descriptions are the fallback

For work outside a plan ("fix this typo", "why is this slow?"), agents fall back to matching the request against skill descriptions, as they normally do. The precedence rules in AGENTS.md still apply.

## Changing the routing

- Turn a profile on or off: edit `skills.profiles`, run `mise run setup`.
- Add a skill: add it to a source in `skills.sources`, run `mise run setup`. Skills the catalog does not know appear under "Other installed skills" in the routing block; give them a tag mapping by adding them to `catalog.json` in the `scripts/` folder of workspace-init, workspace-adopt and workspace-skills (the same file in each).
- After `components.json` appears (shadcn init), run `mise run setup` again: the `react` or `vue` profile becomes active.
