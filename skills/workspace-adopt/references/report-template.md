# Adopt workspace layout: <repo>

- Audited: <date> at <commit sha>
- Doctor: <n> errors, <n> warnings
- Risk: low | medium | high: <one line why>
- Packages found: <name> (<stack>, <path>) …
- Proposed `project.node`: none | packages | root: <why>
- VERSION will be: <x.y.z> (from <tag | manifest>)

## Summary

<!-- Five lines at most: what changes, what does not, what could break, what the user must decide. -->

## Decide

<!-- Each needs an answer before Stage 2. Give a recommendation and the trade-off. -->

- [ ] D1 <question> Recommendation: <…> because <…>

## Phase 1: Additive (no behavior change)

- [ ] T1 Create .agents/workspace.json (packages: …, profiles: …)
- [ ] T2 Create AGENTS.md, CLAUDE.md, SPEC.md, ROADMAP.md, VERSION, mise.toml, .agents/docs/…
- [ ] T3 Save this report as .agents/docs/changes/<id>-adopt-workspace/plan.md

## Phase 2: Docs and agent files

- [ ] T4 Merge CLAUDE.md (41 lines) and .cursorrules into AGENTS.md; CLAUDE.md → `@AGENTS.md`
- [ ] T5 Move CONTRIBUTING.md → .github/CONTRIBUTING.md. References: README.md:12
- [ ] T6 Convert HISTORY.md into CHANGELOG.md (14 versions, all entries kept)

## Phase 3: Source moves (one package per task)

- [ ] T7 Move `server/` → `src/api/`. References: .github/workflows/ci.yml:22, docker/Dockerfile:8, tsconfig.json:5 (paths). Verify: `pnpm -C src/api test`

## Phase 4: Tooling

- [ ] T8 mise.toml replaces .nvmrc; CI runs `mise run ci`; release workflow added
- [ ] T9 Build output → build/<name>/ (vite outDir, nitro output dir)
- [ ] T10 `mise run version:sync`

## Phase 5: Approved decisions

- [ ] T11 <only what the user approved under Decide>

## Moved paths

| From | To | References updated |
|---|---|---|
| `server/` | `src/api/` | 3 |

## Open PRs affected

| PR | Touches | Expected effect |
|---|---|---|
| #57 | server/routes.ts | Renames resolve automatically; re-run tests after sync |

## Not changing

<!-- Things that look non-standard but stay, and why (root.allow entries with reasons). -->
