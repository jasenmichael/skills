# Mapping rules

Where common things in an existing repo go. When a case is not listed, or two rules conflict, classify it as **decide**.

## Root files

| Found | Action | Target | Notes |
|---|---|---|---|
| `CLAUDE.md` with content | merge | AGENTS.md | CLAUDE.md becomes `@AGENTS.md` |
| `.cursorrules`, `.windsurfrules`, `GEMINI.md`, `.github/copilot-instructions.md` | merge | AGENTS.md | Ask whether to delete the originals or replace them with a pointer to AGENTS.md |
| `.cursor/rules/*.mdc` | decide | AGENTS.md or keep | Keep if they use Cursor-only globs; otherwise merge |
| `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `SUPPORT.md` | move | `.github/` | GitHub finds them there |
| `HISTORY.md`, `CHANGES.md`, `NEWS.md`, `RELEASES.md` | merge | CHANGELOG.md | Keep every entry; map headings to Added, Changed, Deprecated, Removed, Fixed, Security |
| `INSTALL.md`, `USAGE.md`, other guides | move | `docs/` | Update links in README |
| `Dockerfile*`, `compose.y*ml`, `docker-compose.y*ml` | move | `docker/` | Update build contexts (`context: ..`) and CI paths. Rename `.dockerignore` to `docker/<Dockerfile>.dockerignore` (BuildKit reads it there) |
| `.nvmrc`, `.node-version`, `.tool-versions` | rewrite | `mise.toml` | mise reads these too, but one source is the goal |
| `Makefile`, `justfile`, `Taskfile.yml` | rewrite | `mise.toml` tasks | Package-specific targets can stay in `src/<pkg>/` |
| `.env.example` | decide | `src/<pkg>/` or `root.allow` | Root only if it configures the whole repo (e.g. compose) |
| `package.json`, lockfile, `tsconfig*.json`, linter configs | keep if node-only, else move | root or `src/<pkg>/` | See node modes in [layout.md](layout.md) |
| `turbo.json`, `nx.json`, `lerna.json` | keep if node-only | root | Otherwise decide |

## Source and output

| Found | Action | Target |
|---|---|---|
| Single package at root (`src/` + manifest at root) | move | `src/<name>/` (the manifest moves with it) |
| `packages/*`, `apps/*`, `crates/*`, `libs/*` | move | `src/<name>/` each |
| `lib/`, `app/`, `server/`, `client/` holding a package | move | `src/<name>/` |
| `test/`, `__tests__/`, `spec/` at root | move | `tests/` if cross-package, else into the package |
| `dist/`, `out/`, `target/`, `.output/` | rewrite | build output → `build/<name>/`; add to `.gitignore` |
| `bin/`, `tools/`, `hack/` with scripts | move | `scripts/` |
| Fixtures, sample data | decide | `tests/fixtures/` or `data/` (ignored) |

## Agent and project docs

| Found | Action | Target |
|---|---|---|
| `docs/adr/`, `doc/adr/`, `adr/` | move | `.agents/docs/adrs/`, renumbered `NNNN-slug.md` in date order |
| RFCs or specs folders | move | `.agents/docs/changes/archive/` if shipped, else a change folder each |
| `TODO.md`, `IDEAS.md` | merge | `.agents/docs/backlog.md` |
| `.claude/skills/` as a real folder | move | `.agents/skills/` (mark each `metadata.internal: true`), then link `.claude/skills` |
| `.claude/commands/`, `.claude/settings.json` | keep | `.claude/` |

## Versions

- **VERSION:** the latest released version: the highest semver tag, else the root or main package's manifest version, else `0.0.0`.
- If packages have different versions today, **decide**: lockstep (all take VERSION at the next release) or record an ADR to keep them independent and set `version.targets` to `[]`.
