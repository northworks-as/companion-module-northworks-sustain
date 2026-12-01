#!/bin/bash
set -e

# Bumps package.json, commits, tags, pushes, and publishes a GitHub release.
# The published release is what triggers .github/workflows/release.yaml
# (Bitfocus module packaging + attach .tgz).
#
# Mirrors sustain’s scripts/release.sh git strategy: explicit bump (no reliance
# on npm/yarn’s git integration), bare version commit, annotated tag, push
# HEAD then ONLY that tag (never --tags), roll back on a rejected branch push.

cd "$(dirname "$0")/.."

LEVEL="${1:-patch}"
case "$LEVEL" in
	patch|minor|major) ;;
	*)
		echo "Usage: $0 [patch|minor|major]" >&2
		exit 1
		;;
esac

if [ -n "$(git status --porcelain)" ]; then
	echo "Error: working tree is not clean. Commit or stash first." >&2
	git status --short >&2
	exit 1
fi

BRANCH=$(git rev-parse --abbrev-ref HEAD)
if [ "$BRANCH" != "main" ]; then
	echo "Error: releases are cut from main, not '$BRANCH'." >&2
	exit 1
fi

# Refuse to release from a branch that is behind origin/main. The two pushes
# below are separate commands, so a branch push rejected by a teammate's
# commit leaves the tag created but unpushed. A later pull --rebase rewrites
# the version commit while leaving the tag on the orphaned original. Catch it
# before anything is written.
git fetch origin main --quiet
BEHIND=$(git rev-list --count HEAD..origin/main)
if [ "$BEHIND" -gt 0 ]; then
	echo "Error: main is $BEHIND commit(s) behind origin/main." >&2
	echo "Run 'git pull --rebase', re-check the diff, then release again." >&2
	exit 1
fi

npm version "$LEVEL" --no-git-tag-version >/dev/null
VERSION=$(node -p "require('./package.json').version")

if git rev-parse "v$VERSION" >/dev/null 2>&1; then
	echo "Error: tag v$VERSION already exists." >&2
	git checkout package.json
	exit 1
fi

# Refresh catalog.json so moduleVersion matches the release (generate runs in
# yarn build too; do it here so the version commit includes the bumped file).
corepack enable >/dev/null 2>&1 || true
yarn generate:catalog

git add package.json catalog.json

# Matches sustain: bare version as the commit subject, annotated tag so the
# tagger and date are recorded. companion/manifest.json stays at 0.0.0 in git;
# companion-module-build writes package.json's version into the packaged
# manifest. Release workflow also attaches catalog.json as a release asset.
git commit -m "$VERSION"
git tag -a "v$VERSION" -m "$VERSION"

# Push the branch and ONLY the tag just created — never `--tags`. A release
# that fails after tagging leaves a stale local tag behind, and `--tags` on
# the next release would push both. If the branch push still fails (a race
# with a push landing since the fetch), undo the tag and the version commit
# so the tree is back where it started and a plain re-run is clean.
if ! git push origin HEAD; then
	echo "Push rejected - rolling back the v$VERSION tag and version commit." >&2
	git tag -d "v$VERSION"
	git reset --hard HEAD~1
	exit 1
fi
git push origin "v$VERSION"

# Workflow listens for release: published (not bare tags).
gh release create "v$VERSION" --title "$VERSION" --generate-notes

echo "Published v$VERSION. Watch packaging:"
echo "  gh run list --workflow Release --limit 3"
echo "When catalog.json ships as a release asset, refresh sustain with:"
echo "  pnpm companion:catalog"
