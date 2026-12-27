#!/usr/bin/env bash
# The screenshot baselines are not in git: every update would stay in its history for good. They are one tar per version,
# named by its SHA-256, attached to the GitHub release "visual-baselines"; tests/visual/baseline.sha256 says which one
# belongs to this commit.
#   scripts/visual-baselines.sh pull   makes tests/visual/baseline/ exactly that version (public download, no token)
#   scripts/visual-baselines.sh push   uploads tests/visual/baseline/ and writes its SHA-256 (CI does this, needs gh)
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
repo=${GITHUB_REPOSITORY:-seanyeh77/ui-design-system}
tag=visual-baselines
keep=200 # versions kept; GitHub allows 1000 files in a release
dir=tests/visual/baseline
want=tests/visual/baseline.sha256
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
sha() { if command -v sha256sum >/dev/null; then sha256sum "$1"; else shasum -a 256 "$1"; fi | cut -d' ' -f1; }

case ${1:-} in
  pull)
    hash=$(tr -d '[:space:]' <"$want")
    [[ $hash =~ ^[0-9a-f]{64}$ ]] || { echo "$want does not hold a SHA-256" >&2; exit 1; }
    if [ -f "$dir/.version" ] && [ "$(cat "$dir/.version")" = "$hash" ]; then echo "baselines ${hash:0:12}: already here"; exit 0; fi
    curl -fsSL --retry 4 --retry-all-errors -o "$tmp/b.tar" "https://github.com/$repo/releases/download/$tag/$hash.tar" ||
      { echo "baselines ${hash:0:12} could not be downloaded. Older than the last $keep versions? Run Update visual baselines on this branch." >&2; exit 1; }
    [ "$(sha "$tmp/b.tar")" = "$hash" ] || { echo "the downloaded baselines do not match $want" >&2; exit 1; }
    mkdir "$tmp/new"
    tar -xf "$tmp/b.tar" -C "$tmp/new"
    echo "$hash" >"$tmp/new/.version"
    rm -rf "$dir"
    mv "$tmp/new" "$dir"
    echo "baselines ${hash:0:12}: $(find "$dir" -name '*.png' | wc -l | tr -d ' ') screenshots"
    ;;
  push)
    # The same files always give the same tar, so an update without changes changes nothing (GNU tar).
    (cd "$dir" && printf '%s\0' *.png | LC_ALL=C sort -z |
      tar --null --no-recursion --format=ustar --mtime=@0 --owner=0 --group=0 --numeric-owner --mode=644 -cf "$tmp/b.tar" -T -)
    [ "$(tar -tf "$tmp/b.tar" | wc -l)" -gt 0 ] || { echo "no screenshots in $dir" >&2; exit 1; }
    hash=$(sha "$tmp/b.tar")
    id=$(gh api "repos/$repo/releases/tags/$tag" --jq .id 2>/dev/null) ||
      id=$(gh api -X POST "repos/$repo/releases" -f tag_name="$tag" -f name='Visual baselines' -F prerelease=true -f make_latest=false \
        -f body='Screenshots that CI compares with, one tar per version. Not a release of the packages. See scripts/visual-baselines.sh.' --jq .id)
    assets() { # time, id, state and name of each file of the release
      local p out
      for p in 1 2 3 4 5 6 7 8 9 10; do
        out=$(gh api "repos/$repo/releases/$id/assets?per_page=100&page=$p" --jq '.[] | [.created_at, .id, .state, .name] | @tsv')
        [ -n "$out" ] || return 0
        printf '%s\n' "$out"
      done
    }
    list=$(assets)
    # An upload that broke off leaves a file that is not "uploaded": it goes first.
    broken=$(awk -F'\t' -v n="$hash.tar" '$4 == n && $3 != "uploaded" { print $2 }' <<<"$list")
    for a in $broken; do gh api -X DELETE "repos/$repo/releases/assets/$a"; done
    if [ -n "$(awk -F'\t' -v n="$hash.tar" '$4 == n && $3 == "uploaded"' <<<"$list")" ]; then
      echo "baselines ${hash:0:12}: uploaded before"
    else
      gh api -X POST -H 'Content-Type: application/x-tar' "https://uploads.github.com/repos/$repo/releases/$id/assets?name=$hash.tar" --input "$tmp/b.tar" --jq .name
    fi
    echo "$hash" >"$want"
    echo "$hash" >"$dir/.version"
    old=$(awk -F'\t' -v n="$hash.tar" '$4 != n' <<<"$list" | sort -r | awk -F'\t' -v k="$keep" 'NR >= k { print $2 }')
    for a in $old; do gh api -X DELETE "repos/$repo/releases/assets/$a"; done
    ;;
  *)
    sed -n '2,6s/^# *//p' "$0" >&2
    exit 1
    ;;
esac
