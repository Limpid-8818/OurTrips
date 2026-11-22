#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -eq 0 ]; then
  exit 0
fi

status=0

for file in "$@"; do
  [ -f "$file" ] || continue

  awk '
    NR == 1 && $0 == "---" {
      in_frontmatter = 1
      next
    }
    in_frontmatter && $0 == "---" {
      in_frontmatter = 0
      next
    }
    /^[[:space:]]*(```|~~~)/ {
      in_fence = !in_fence
      next
    }
    !in_frontmatter && !in_fence && /^[[:space:]]*---+[[:space:]]*$/ {
      printf "%s:%d: horizontal rule `---` is not allowed outside frontmatter\n", FILENAME, FNR > "/dev/stderr"
      found = 1
    }
    END {
      if (found) {
        exit 1
      }
    }
  ' "$file" || status=1
done

exit "$status"
