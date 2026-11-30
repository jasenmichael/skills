# GitHub setup

Ask before each block. Replace `OWNER/REPO`.

## Create and push

```sh
gh repo create OWNER/REPO --private --source . --remote origin --description "$(jq -r .project.description .agents/workspace.json)"
git push -u origin main
```

Use `--public` if the user chose public.

## Merge settings

Squash merges only, with the PR title and body as the commit, and branches deleted after merge. The PR title becomes the Conventional Commit on `main`.

```sh
gh api -X PATCH repos/OWNER/REPO \
  -F allow_squash_merge=true -F allow_merge_commit=false -F allow_rebase_merge=false \
  -f squash_merge_commit_title=PR_TITLE -f squash_merge_commit_message=PR_BODY \
  -F delete_branch_on_merge=true -F allow_update_branch=true
```

## Labels

```sh
gh label create hotfix       --color B60205 --description "Urgent fix from main" --force
gh label create no-changelog --color CCCCCC --description "Nothing user-facing; skips the changelog check" --force
gh label create feature      --color 0E8A16 --force
gh label create bug          --color D73A4A --force
```

## Branch protection (optional)

Require the CI checks and a PR for `main`:

```sh
gh api -X PUT repos/OWNER/REPO/branches/main/protection --input - <<'JSON'
{
  "required_status_checks": { "strict": false, "contexts": ["mise run ci", "PR conventions"] },
  "enforce_admins": false,
  "required_pull_request_reviews": null,
  "restrictions": null
}
JSON
```

Branch protection on private repos needs a paid plan. If the call fails with 403, tell the user and skip it.

## Private vulnerability reporting

```sh
gh api -X PUT repos/OWNER/REPO/private-vulnerability-reporting
```

`.github/SECURITY.md` tells reporters to use it.

## Release token (optional)

PRs opened by the Release workflow with the default token do not trigger CI. To get CI on release PRs, create a fine-grained token with Contents and Pull requests write access to this repo, and add it as the `RELEASE_TOKEN` secret:

```sh
gh secret set RELEASE_TOKEN
```
