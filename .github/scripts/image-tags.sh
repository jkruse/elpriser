#!/usr/bin/env bash
# Prints the image tags to publish for a Git ref, one per line.
# Usage: image-tags.sh refs/heads/main | refs/tags/v1.2.3
set -euo pipefail

ref=$1
number='(0|[1-9][0-9]*)'
release="$number\.$number\.$number"

# All released versions, lowest first
releases=$(git tag -l 'v*' | sed 's/^v//' | { grep -Ex "$release" || true; } | sort -V)

highest() {
    { grep -E "^$1" <<< "$releases" || true; } | tail -n 1
}

if [[ $ref == refs/tags/* ]]; then
    version=${ref#refs/tags/v}
    if grep -Eqx "$release-[0-9A-Za-z.-]+" <<< "$version"; then
        # A pre-release only gets its own tag
        echo "$version"
        exit
    fi
    if ! grep -Eqx "$release" <<< "$version"; then
        echo "Not a version tag: ${ref#refs/tags/}" >&2
        exit 1
    fi
else
    # A branch build refreshes the tags of the newest release
    version=$(highest '')
    if [[ -z $version ]]; then
        echo latest
        exit
    fi
fi

IFS=. read -r major minor _ <<< "$version"

# Shared tags only move if no higher release owns them
echo "$version"
[[ $(highest "$major\.$minor\.") != "$version" ]] || echo "$major.$minor"
[[ $(highest "$major\.") != "$version" ]] || echo "$major"
[[ $(highest '') != "$version" ]] || echo latest
