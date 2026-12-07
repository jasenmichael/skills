---
name: workspace-release
description: "Release a workspace repo. VERSION is the single source of truth: the bump is computed from CHANGELOG.md's Unreleased section, the changelog is cut into a dated release, VERSION is written into every package manifest, and merging the release PR tags it, creates the GitHub release and runs the publish task. Use when the user wants to release, cut or prepare a version, bump the version, publish packages, or set up publishing."
---

# workspace-release

Scripts: `scripts/workspace/release.mjs` and `version-sync.mjs` in the project (this skill's `scripts/` if the project has none yet).

## How a version is chosen

From the entries under `## [Unreleased]`:

| Unreleased contains | Bump | While 0.x |
|---|---|---|
| any `### Removed` entry, or an entry starting `**Breaking:**` | major | minor |
| any Added, Changed or Deprecated | minor | minor |
| only Fixed or Security | patch | patch |

Override with `--bump major|minor|patch` when the rules give the wrong answer, and say why in the PR.

## Release

Release pull requests target `main`, the release branch, not INTEGRATION (`git.main`). If the version you want exists only on INTEGRATION, ship that lane into `main` first (workspace-git). If the production branch is not `main`, ask before opening this pull request.

1. Preview: `node scripts/workspace/release.mjs plan`. If it says nothing to release, stop.
2. Check the Unreleased entries read well to a user: clear, in the right sections, breaking changes marked. Fix them on INTEGRATION first if needed.
3. Ask the user to confirm the version.
4. Cut it, either way:
   - **From GitHub (preferred):** `gh workflow run release.yml -f bump=auto`. The workflow opens the release PR.
   - **Locally:**

     ```sh
     git fetch origin && git switch -c release/v<next> origin/main
     node scripts/workspace/release.mjs prepare        # CHANGELOG cut, VERSION, version-sync
     git add -A && git commit -m "chore(release): v<next>"
     git push -u origin HEAD
     gh pr create --base main --title "chore(release): v<next>" --body-file <(node scripts/workspace/release.mjs notes <next>)
     ```

5. Merge the release PR (squash, with the user's go-ahead). The Release workflow sees VERSION change on `main`, tags `v<next>`, creates the GitHub release from the changelog section, and runs `mise run publish` if that task exists.
6. Confirm: `gh release view v<next>`, and check the published packages.

## Publishing

Define a `publish` task in `mise.toml`. Store tokens as repository secrets and pass them in `.github/workflows/release.yml`'s publish step `env:`. Examples:

```toml
[tasks.publish]
depends = ["build"]
run = [
  "pnpm -r publish --access public --no-git-checks",   # npm; needs NODE_AUTH_TOKEN or npm trusted publishing
  "cargo publish --manifest-path src/cli/Cargo.toml",  # crates.io; CARGO_REGISTRY_TOKEN
  "uv publish build/py/*",                             # PyPI; UV_PUBLISH_TOKEN or trusted publishing
]
```

Docker images: build from `docker/` and push with the tag `v$(cat VERSION)`.

## Hotfix releases

After a hotfix merges, a patch release follows the same steps; the bump comes out as patch because Unreleased holds only Fixed or Security entries. Anything else already sitting under Unreleased ships with it. If that is not wanted, tell the user before cutting.

## Rules

- Never edit a version in a manifest by hand; `mise run version:sync` writes VERSION everywhere.
- Never move or delete a published tag. A bad release is fixed by the next release.
- Pre-release versions (`1.0.0-rc.1`) are not automated yet; do them by hand and record how in an ADR.
