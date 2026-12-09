#!/usr/bin/env bash
# Generate a bilingual GitHub Release body for a tag.
#
#   usage: release-notes.sh <tag>          e.g. release-notes.sh v2.6.6
#
# Layout is deliberately two blocks, one language after the other — never an
# interleaved line-by-line translation:
#
#   ## 中文          <- the version's section, lifted verbatim from CHANGELOG.md
#   ---
#   ## English       <- commits in the tag range, bucketed by conventional type
#
# The Chinese half is not translated on the fly: it is the CHANGELOG section,
# which is written by hand and is therefore the only place with real Chinese
# prose. When that section is missing (a prerelease, or someone forgot the
# entry) the body degrades to the English half alone rather than failing — a
# release must not be blocked by a missing changelog entry.
set -euo pipefail

TAG="${1:-}"
if [ -z "$TAG" ]; then
  echo "usage: $0 <tag>" >&2
  exit 2
fi

REPO="${GITHUB_REPOSITORY:-BrightStarrySky/pnpm-airgap-next}"
ROOT="$(git rev-parse --show-toplevel)"
CHANGELOG="$ROOT/CHANGELOG.md"
VERSION="${TAG#v}"

# Previous release tag. `git describe` on the tag's parent keeps this correct
# even when the workflow runs long after the tag was cut.
PREV_TAG="$(git describe --tags --abbrev=0 "${TAG}^" 2>/dev/null || echo "")"
if [ -n "$PREV_TAG" ]; then
  RANGE="${PREV_TAG}..${TAG}"
  COMPARE_URL="https://github.com/${REPO}/compare/${PREV_TAG}...${TAG}"
else
  RANGE="${TAG}"
  COMPARE_URL="https://github.com/${REPO}/releases/tag/${TAG}"
fi

# --- Chinese half: the CHANGELOG section for this version -------------------
# index() rather than a regex: version numbers are full of dots and brackets.
ZH=""
if [ -f "$CHANGELOG" ]; then
  ZH="$(awk -v ver="$VERSION" '
    index($0, "## [" ver "]") == 1 { capture = 1; next }
    capture && index($0, "## [") == 1 { exit }
    capture { print }
  ' "$CHANGELOG" | sed -e 's/[[:space:]]*$//' -e '/./,$!d')"
fi

# --- English half: commits in range, bucketed by conventional-commit type ---
FEAT=() FIX=() DOCS=() REFACTOR=() PERF=() TEST=() BUILD=() CHORE=() CI=() OTHER=()

while IFS= read -r line; do
  [ -z "$line" ] && continue
  # Bucket on the type alone, ignoring an optional scope: `ci(release): x` and
  # `ci: x` must both land in CI.
  TYPE="${line%%:*}"
  TYPE="${TYPE%%(*}"
  case "$TYPE" in
    feat)     FEAT+=("$line") ;;
    fix)      FIX+=("$line") ;;
    docs)     DOCS+=("$line") ;;
    refactor) REFACTOR+=("$line") ;;
    perf)     PERF+=("$line") ;;
    test)     TEST+=("$line") ;;
    build)    BUILD+=("$line") ;;
    chore)    CHORE+=("$line") ;;
    ci)       CI+=("$line") ;;
    *)        OTHER+=("$line") ;;
  esac
done <<< "$(git log "$RANGE" --no-merges --pretty=format:'%s')"

EN=""
NL=$'\n'
append_section() {
  local title="$1"
  shift
  [ $# -eq 0 ] && return 0
  EN="${EN}### ${title}${NL}${NL}"
  for item in "$@"; do
    EN="${EN}- ${item}${NL}"
  done
  EN="${EN}${NL}"
}

append_section "🚀 New Features" ${FEAT[@]+"${FEAT[@]}"}
append_section "🐛 Bug Fixes" ${FIX[@]+"${FIX[@]}"}
append_section "📝 Documentation" ${DOCS[@]+"${DOCS[@]}"}
append_section "♻️ Refactor" ${REFACTOR[@]+"${REFACTOR[@]}"}
append_section "⚡ Performance" ${PERF[@]+"${PERF[@]}"}
append_section "✅ Tests" ${TEST[@]+"${TEST[@]}"}
append_section "🏗 Build" ${BUILD[@]+"${BUILD[@]}"}
append_section "🔧 Chore" ${CHORE[@]+"${CHORE[@]}"}
append_section "⚙️ CI" ${CI[@]+"${CI[@]}"}
append_section "📦 Other" ${OTHER[@]+"${OTHER[@]}"}

if [ -z "$EN" ]; then
  EN="No structured commits detected in this release.${NL}${NL}"
fi

# --- Assemble ---------------------------------------------------------------
if [ -n "$ZH" ]; then
  printf '## 中文\n\n%s\n\n---\n\n' "$ZH"
fi
printf "## English\n\n%s**Full Changelog**: %s\n" "$EN" "$COMPARE_URL"
