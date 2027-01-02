#!/bin/sh
# Put an earlier version of the app back:  ./restore.sh v30
# Changes only the app files (not CHANGELOG, Supabase or your logs). Review, then commit and push.
set -e
cd "$(dirname "$0")"
v="$1"
git rev-parse -q --verify "refs/tags/$v" >/dev/null || { echo "Unknown version '$v'. Latest:"; git tag --sort=-v:refname | head -10; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo "Unsaved changes here. Commit or stash them first."; exit 1; }
rm -rf app-src/src
for f in index.html app-src/src sw.js manifest.json; do
  if git cat-file -e "$v:$f" 2>/dev/null; then git checkout -q "$v" -- "$f"; fi
done
echo "App files are now $v. Next: git commit -am 'Restore $v' and push."
