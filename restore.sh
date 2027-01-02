#!/bin/sh
# Put an earlier version of the app back:  ./restore.sh v30
# Changes only the app files (not CHANGELOG, Supabase or your logs). Review, then commit and push.
# Versions and their commits are listed in VERSIONS (add a line after every release).
set -e
cd "$(dirname "$0")"
v="$1"
c=$(awk -v v="$v" '$1==v{print $2}' VERSIONS)
[ -n "$c" ] || { echo "Unknown version '$v'. Latest:"; tail -10 VERSIONS; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo "Unsaved changes here. Commit or stash them first."; exit 1; }
rm -rf app-src/src
for f in index.html app-src/src sw.js manifest.json; do
  if git cat-file -e "$c:$f" 2>/dev/null; then git checkout -q "$c" -- "$f"; fi
done
echo "App files are now $v. Next: git commit -am 'Restore $v' and push."
