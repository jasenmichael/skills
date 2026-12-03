# workspace-release

Releases from one `VERSION` file. The changelog decides the bump; merging the release PR tags, releases and publishes.

## Use it

> Release.
>
> What would the next version be?
>
> Cut a patch release for the hotfix.
>
> Set up publishing to npm and crates.io.

## The bump

| `[Unreleased]` contains | Bump | While 0.x |
|---|---|---|
| a `Removed` entry or a `**Breaking:**` entry | major | minor |
| Added, Changed or Deprecated | minor | minor |
| only Fixed or Security | patch | patch |

## Flow

```
release.mjs plan                  0.3.1 → 0.4.0 (minor, 5 entries)
        │  confirm
        ▼
Release workflow (or local prepare)
  CHANGELOG: [Unreleased] → [0.4.0] - 2026-12-01, compare links updated
  VERSION: 0.4.0 → every manifest (version-sync)
  PR: chore(release): v0.4.0, body = release notes
        │  merge
        ▼
Release workflow on main (VERSION changed)
  tag v0.4.0 → GitHub release with the notes → mise run publish (if defined)
```

## Commands

```sh
node scripts/workspace/release.mjs current
node scripts/workspace/release.mjs plan [--bump auto|major|minor|patch] [--json]
node scripts/workspace/release.mjs prepare [--bump …] [--date YYYY-MM-DD] [--dry-run]
node scripts/workspace/release.mjs notes [<version>]
node scripts/workspace/version-sync.mjs [--check]
gh workflow run release.yml -f bump=auto
```

`release.mjs` and `version-sync.mjs` need only Node. The GitHub CLI (`gh`) is used to start the release workflow, open the release PR from a local `prepare`, and check the release (`gh release view v<next>`). Without it, run `prepare` locally, push the branch, and open the PR in the browser. Merging the release PR still tags and releases through the workflow.

## Publishing

Add a `publish` task to `mise.toml`; the release workflow runs it after tagging. Put tokens in repository secrets and add them to the publish step's `env:` in `.github/workflows/release.yml`.

```toml
[tasks.publish]
depends = ["build"]
run = [
  "pnpm -r publish --access public --no-git-checks",
  "cargo publish --manifest-path src/cli/Cargo.toml",
]
```

## Notes

- The release pull request targets `main`, not INTEGRATION (`git.main`). If the version you want exists only on the lane, ship that lane into `main` first. If production is not `main`, ask before opening the pull request.
- Release PRs opened by the workflow do not trigger CI with the default token; add a `RELEASE_TOKEN` secret if you want them to.
- Tags are never moved or deleted. A bad release is fixed by the next one.
- Prerelease versions are not automated yet.
