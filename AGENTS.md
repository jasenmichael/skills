# skills

A collection of agent skills, installed with `npx skills add jasenmichael/skills`. This file is for developing the collection. It has nothing to do with installing it.

What each skill must do is in [SPEC.md](SPEC.md).

## Layout

| Path | Holds |
|---|---|
| `skills/<name>/` | One skill: `SKILL.md`, plus the `scripts/`, `templates/` and `references/` it uses. This is what `npx skills add` installs. |
| `docs/` | Human docs: install, usage, one page per skill (`docs/skills/<name>.md`), the config schema (`docs/schema/`). |
| `tests/` | Tests for the skills' scripts (`node:test`, no dependencies). |
| `.github/workflows/test.yml` | Runs the tests on push and pull request. Nothing else. |

Keep the root to these plus `README.md`, `LICENSE`, `AGENTS.md`, `CLAUDE.md` and `SPEC.md`. Do not add build steps, release automation, package manifests or tool configs: there is nothing to build or release.

## Shared files must stay identical

The skills CLI installs skills one folder at a time, so each skill carries its own copy of the files it needs. When you change one copy, make the same change in every other copy.

| File | Copies in |
|---|---|
| `scripts/lib.mjs` | workspace-init, workspace-adopt, workspace-changes, workspace-git, workspace-release, workspace-skills |
| `scripts/change.mjs` | workspace-init, workspace-adopt, workspace-changes, workspace-git |
| `templates/.../status.md` | workspace-changes, and `templates/project/dot-agents/docs/templates/` in workspace-init and workspace-adopt |
| `scripts/skills-sync.mjs`, `scripts/catalog.json` | workspace-init, workspace-adopt, workspace-skills |
| `scripts/release.mjs`, `scripts/version-sync.mjs` | workspace-init, workspace-adopt, workspace-release |
| `scripts/pr-body.mjs` | workspace-init, workspace-adopt, workspace-git |
| `scripts/doctor.mjs`, `scripts/scaffold.mjs` | workspace-init, workspace-adopt |
| `templates/project/**` | workspace-init, workspace-adopt |
| `references/layout.md`, `references/stacks.md` | workspace-init, workspace-adopt |
| `workspace-changes/templates/{spec,plan,adr}.md` | same content as `templates/project/dot-agents/docs/templates/` in workspace-init and workspace-adopt |

Check for drift after editing (prints `differs: <file>` for any copy that no longer matches):

```sh
cd skills && find . -type f \( -path '*/scripts/*' -o -path '*/templates/project/*' -o -path '*/references/layout.md' -o -path '*/references/stacks.md' \) -exec md5sum {} + \
  | awk '{k=$2; sub("^\\./[^/]+/","",k); if(k in h && h[k]!=$1) d[k]=1; h[k]=$1} END{for(k in d) print "differs: " k; print "checked"}'
for f in spec plan adr; do cmp workspace-changes/templates/$f.md workspace-init/templates/project/dot-agents/docs/templates/$f.md; done
```

## Writing a skill

- **Frontmatter:** `name` equals the folder name (lowercase kebab-case, at most 64 characters). `description` says what the skill does and when to use it ("Use when …"), at most 1024 characters, no angle brackets. The description decides when agents load the skill. Frontmatter must be strict YAML: the skills CLI silently skips a skill it cannot parse, so quote a value that contains `: ` or ` #` (or use `>-`). `tests/frontmatter.test.mjs` checks this.
- **Body:** numbered steps with exact commands and a "done when". Keep `SKILL.md` under 500 lines; put detail in `references/`.
- **Scripts:** Node 20+, zero dependencies, `--dry-run` and `--json` on every command, safe to run twice, clear errors instead of stack traces. A script finds its templates relative to its own folder.
- **Self-contained:** anything a skill runs or reads must be inside its own folder.
- **Templates:** in `templates/project/`, a path segment `dot-x` becomes `.x`, and files ending `.tmpl` are rendered with `{{variables}}`; other files are copied as-is.

## Testing

```sh
node --test "tests/*.test.mjs"
```

CI also installs `yaml` (the parser the skills CLI uses) so the frontmatter test parses every `SKILL.md` strictly; without it the test still runs its dependency-free checks.

The tests import the scripts from `skills/workspace-init/scripts/`, which has every script. That is why the copies must match. Add a test for every script behavior you change.

To try a skill end to end, run its scripts against a scratch folder:

```sh
P=$(mktemp -d) && git -C "$P" init -q
node skills/workspace-init/scripts/scaffold.mjs config --root "$P" --name demo --package app:nuxt --package cli:rust
node skills/workspace-init/scripts/scaffold.mjs apply --root "$P"
node "$P/scripts/workspace/doctor.mjs" --root "$P"
```

## When behavior changes

Update, in the same commit: the skill's `SKILL.md`, its page in `docs/skills/`, any other doc that describes the behavior (`docs/workflow.md`, `docs/configuration.md`, `docs/layout.md`, `docs/skill-routing.md`), `docs/schema/workspace.schema.json` if the config changed, and `SPEC.md` if what the collection must do changed.
