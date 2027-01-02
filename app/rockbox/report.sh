#!/bin/sh
# Keeps one GitHub issue about the result of check.py: open while a build doesn't fit, closed once both do.
# usage: report.sh <report.md>, with FITS, TITLE, RUN, GITHUB_REPOSITORY and GH_TOKEN set, as in .github/workflows/rockbox-fit.yml
set -eu
issues=repos/$GITHUB_REPOSITORY/issues
# Only this workflow's own issue counts, since anyone can open one with the same title.
number=$(gh api "$issues?state=open&creator=github-actions%5Bbot%5D&per_page=100" --jq "map(select(.title == env.TITLE))[0].number // empty")
if [ "$FITS" = true ]; then
  [ -z "$number" ] || gh api -X PATCH "$issues/$number" -f state=closed -f state_reason=completed --silent
  exit 0
fi
body="$(cat "$1")

The app won't put the full-screen startup on an iPod with this version, and changes nothing there. iPods that already have it are not affected until Rockbox is updated.

To fix it, build again from a newer Rockbox commit: see \"Which build an iPod gets\" and \"Build\" in \`app/rockbox/README.md\`. This issue closes by itself once both builds fit.

[Last check]($RUN)"
if [ -n "$number" ]; then
  gh api -X PATCH "$issues/$number" -f body="$body" --silent
else
  gh api "$issues" -f title="$TITLE" -f body="$body" --silent
fi
echo "::warning::$TITLE. See the issue."
