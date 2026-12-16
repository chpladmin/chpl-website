#!/usr/bin/env bash
# Prepares the dependency changes for a selection on a checkout of staging (OCD-5609).
#
# It edits package.json files in the checkout, updates yarn.lock, and runs the build and tests.
# It does not branch, commit, push or open a PR: that is for the caller, which finds everything it
# needs in --out-dir.
#
# This repository is public, so in CI the output is world-readable: it prints counts and the build
# result only. The yarn and build logs stay in --out-dir and are never printed.
#
# Usage:
#   prepare_changes.sh --selection selection.json --repo-root DIR --out-dir DIR [--ticket OCD-nnnn] [--no-build]
#
#   --selection  the JSON written by select_fixes.sh (only its eligible list is used)
#   --repo-root  a clean git checkout of staging; refused when it has uncommitted changes
#   --out-dir    receives the results below
#   --ticket     the Jira key named in the commit message and PR body (default: the placeholder OCD-nnnn)
#   --no-build   edit the package.json files only: no yarn, no network, no build. Used by dry runs.
#
# Each bump is re-checked against the checkout: it is kept only when a package.json on staging
# declares the package directly, yarn.lock resolves that declaration to exactly the version that was
# scanned, and the range is a simple one (1.2.3, ^1.2.3, ~1.2.3, or a partial such as ^2). The range
# is rewritten to the same form around the target version, so the lock can follow it. Packages pinned
# by "resolutions" are left alone in this version.
#
# After the edit, `yarn install --mode=update-lockfile` updates yarn.lock without linking packages.
# yarn.lock is then read back to confirm every changed range now resolves to the target version or a
# later one of the same major. The build is the install (--immutable, so a lockfile that still
# needs changes fails), `yarn build --env NODE_ENV=production`, and `yarn test`. `yarn lint` is
# not run: the repository's own pipeline has it switched off because of existing errors.
#
# Written to --out-dir:
#   changes.json         applied bumps with the edits, the bumps that were not applied and why
#                        (skipped_not_on_staging, skipped_unbumpable), the lockfile check and the build result
#   changes.diff         the edits as a diff (only when something was applied)
#   commit-message.txt   neutral commit message, the ticket in the body  (only when something was applied)
#   pr-title.txt         PR title                                         (only when something was applied)
#   pr-body.md           neutral PR body listing each bump                (only when something was applied)
#   build.log            yarn and build output (only when the build ran)
# The commit message and PR text carry no CVE ids, severities or labels: the repository is public.
#
# Exit status: 0 done (including "nothing to apply"), 1 the lockfile update, build or tests failed (the
# edits and the diff are kept), 2 bad usage or setup.
set -u
set -o pipefail

HERE=$(cd "$(dirname "$0")" && pwd)
# shellcheck source=lib_autofix.sh
. "$HERE/lib_autofix.sh"

usage() {
  echo "usage: prepare_changes.sh --selection FILE --repo-root DIR --out-dir DIR [--ticket OCD-nnnn] [--no-build]" >&2
  exit 2
}

SELECTION=
REPO_ROOT=
OUT_DIR=
TICKET=OCD-nnnn
BUILD=1
while [ $# -gt 0 ]; do
  case $1 in
    --selection) SELECTION=${2:-}; shift 2 ;;
    --repo-root) REPO_ROOT=${2:-}; shift 2 ;;
    --out-dir) OUT_DIR=${2:-}; shift 2 ;;
    --ticket) TICKET=${2:-}; shift 2 ;;
    --no-build) BUILD=0; shift ;;
    *) usage ;;
  esac
done
[ -n "$SELECTION" ] && [ -n "$REPO_ROOT" ] && [ -n "$OUT_DIR" ] || usage
[ -f "$SELECTION" ] || { echo "selection not found" >&2; exit 2; }
[ -d "$REPO_ROOT" ] || { echo "repo root not found" >&2; exit 2; }
[[ $TICKET =~ ^OCD-([0-9]+|nnnn)$ ]] || { echo "ticket must look like OCD-1234" >&2; exit 2; }
command -v jq >/dev/null 2>&1 || { echo "missing required tool: jq" >&2; exit 2; }
command -v git >/dev/null 2>&1 || { echo "missing required tool: git" >&2; exit 2; }
if [ "$BUILD" = 1 ]; then
  command -v yarn >/dev/null 2>&1 || { echo "missing required tool: yarn" >&2; exit 2; }
fi

REPO_ROOT=${REPO_ROOT%/}
git -C "$REPO_ROOT" rev-parse --is-inside-work-tree >/dev/null 2>&1 || { echo "repo root is not a git checkout" >&2; exit 2; }
# Never edit over someone's work: the files are changed in place.
[ -z "$(git -C "$REPO_ROOT" status --porcelain)" ] || { echo "the checkout has uncommitted changes" >&2; exit 2; }
[ -f "$REPO_ROOT/yarn.lock" ] || { echo "no yarn.lock in the checkout" >&2; exit 2; }

mkdir -p "$OUT_DIR" || exit 2
OUT_DIR=$(cd "$OUT_DIR" && pwd)
rm -f "$OUT_DIR"/changes.json "$OUT_DIR"/changes.diff "$OUT_DIR"/commit-message.txt \
      "$OUT_DIR"/pr-title.txt "$OUT_DIR"/pr-body.md "$OUT_DIR"/build.log

workdir=$(mktemp -d) || exit 2
trap 'rm -rf "$workdir"' EXIT

# --- what staging declares and what yarn.lock resolves ------------------------------------------
# D lines: a direct dependency (package, file, section, range). R lines: a "resolutions" key.
# L lines: a lockfile descriptor (package, range, resolved version).
(cd "$REPO_ROOT" && find . \( -name node_modules -o -name dist -o -name .yarn -o -name .git \) -prune \
     -o -name package.json -print | sed 's|^\./||' | sort) > "$workdir/manifests.txt" || exit 2
mapfile -t manifests < "$workdir/manifests.txt"
[ "${#manifests[@]}" -gt 0 ] || { echo "no package.json found" >&2; exit 2; }

read -r -d '' JQ_MANIFESTS <<'JQ'
input_filename as $f | . as $p
| ( ("dependencies", "devDependencies", "optionalDependencies") as $s
    | ($p[$s] // {}) | to_entries[] | ["D", .key, $f, $s, (.value | tostring)] | @tsv ),
  ( ($p.resolutions // {}) | keys[] | ["R", ., $f] | @tsv )
JQ
read -r -d '' AWK_LOCK <<'AWK'
{ sub(/\r$/, "") }
/^[^ #]/ && /:$/ {
  header = $0; sub(/:$/, "", header); gsub(/"/, "", header)
  count = split(header, descriptors, ", ")
  next
}
/^  version: / {
  version = $2; gsub(/"/, "", version)
  for (i = 1; i <= count; i++) {
    at = index(descriptors[i], "@npm:")
    if (at > 1) print "L\t" substr(descriptors[i], 1, at - 1) "\t" substr(descriptors[i], at + 5) "\t" version
  }
  count = 0
}
AWK
read_state() {
  (cd "$REPO_ROOT" && jq_text -r "$JQ_MANIFESTS" "${manifests[@]}"
   awk "$AWK_LOCK" yarn.lock)
}
read_state > "$workdir/state.tsv" || exit 2

# --- which bumps can be applied, and where ------------------------------------------------------
# One jq call does the whole job: every process start is slow under Git Bash on Windows.
read -r -d '' JQ_PLAN <<'JQ'
($tsv | gsub("\r"; "") | split("\n") | map(select(length > 0) | split("\t"))) as $rows
| [$rows[] | select(.[0] == "D") | {package: .[1], file: .[2], section: .[3], range: .[4]}] as $decls
| [$rows[] | select(.[0] == "R") | .[1] | sub("^(\\*\\*/)+"; "") | if test("^@?[^@]+@") then sub("(?<=.)@[^@]*$"; "") else . end] as $resolved
| [$rows[] | select(.[0] == "L") | {package: .[1], range: .[2], version: .[3]}] as $locks
| ($selection[0].eligible // []) as $bumps
| def parts: ([scan("[0-9]+") | tonumber] + [0, 0, 0])[0:3];
def simple: test("^[\\^~]?[0-9]+(\\.[0-9]+){0,2}$");
def lockversion($package; $range):
  ([$locks[] | select(.package == $package and .range == $range) | .version] | first);
def evaluate:
  . as $b
  | ([$decls[] | select(.package == $b.package)]) as $mine
  | if ($mine | length) == 0 then
      {status: "not_on_staging", reason: "not declared in a package.json on staging"}
    elif any($resolved[]; . == $b.package) then
      {status: "unbumpable", reason: "pinned by a resolutions entry"}
    elif any($mine[]; .range | simple | not) then
      {status: "unbumpable", reason: "the declared range is not a simple version range"}
    else
      ($mine | map(. + {locked: lockversion(.package; .range)})) as $withlock
      | if any($withlock[]; .locked == null) then
          {status: "unbumpable", reason: "the declaration is not in yarn.lock"}
        else
          ($withlock | map(.locked) | unique) as $current
          | if $current == [$b.installed] then
              {status: "ok",
               edits: ($withlock | map({file, section, old: .range,
                                        new: ((.range | if startswith("^") then "^" elif startswith("~") then "~" else "" end) + $b.target)})
                       | unique)}
            elif ($current | all(.[]; parts >= ($b.target | parts))) then
              {status: "not_on_staging", reason: "already at or above the target version on staging"}
            else
              {status: "not_on_staging",
               reason: "staging resolves a different version (\($current | join(", "))) than the one scanned"}
            end
        end
    end;
($bumps | map(. + evaluate)) as $final
| {applied: [$final[] | select(.status == "ok") | {package, installed, target, edits}],
   skipped_not_on_staging: [$final[] | select(.status == "not_on_staging") | {package, installed, target, reason}],
   skipped_unbumpable: [$final[] | select(.status == "unbumpable") | {package, installed, target, reason}]}
JQ
plan=$(jq_text -nc --rawfile tsv "$(native_path "$workdir/state.tsv")" \
         --slurpfile selection "$(native_path "$SELECTION")" "$JQ_PLAN") \
  || { echo "could not work out the changes (is the selection valid?)" >&2; exit 2; }

# The edits, the bump lines for the texts, and the counts, in one call: E, B and C lines.
mapfile -t plan_lines < <(jq_text -r '(.applied[] | . as $b | .edits[] | ["E", $b.package, .file, .old, .new] | @tsv),
    (.applied | sort_by(.package)[] | ["B", "\(.package): \(.installed) -> \(.target)"] | @tsv),
    (["C", (.applied | length), (.skipped_not_on_staging | length), (.skipped_unbumpable | length)] | @tsv)' <<< "$plan")
edits=()
: > "$workdir/bumps.txt"
applied_count=0 not_on_staging_count=0 unbumpable_count=0
for plan_line in "${plan_lines[@]}"; do
  IFS=$'\t' read -r kind first second third fourth <<< "$plan_line"
  case $kind in
    E) edits+=("$plan_line") ;;
    B) printf '%s\n' "$first" >> "$workdir/bumps.txt" ;;
    C) applied_count=$first not_on_staging_count=$second unbumpable_count=$third ;;
  esac
done

# --- apply the edits ----------------------------------------------------------------------------
# replace_range FILE PACKAGE OLD NEW: changes the line "PACKAGE": "OLD" and leaves every other byte
# alone, including carriage returns and a missing final newline. sed is not used: Git for Windows'
# sed strips carriage returns, which would make every line of a CRLF file show up in the diff.
replace_range() {
  local file=$1 package=$2 old=$3 new=$4 content last_has_newline=1 line_number found=0
  local needle="\"$package\": \"$old\""
  [ -z "$(tail -c 1 "$file")" ] || last_has_newline=0
  mapfile -t content < "$file"
  for line_number in "${!content[@]}"; do
    if [[ ${content[line_number]} == *"$needle"* ]]; then
      content[line_number]=${content[line_number]/"$needle"/"\"$package\": \"$new\""}
      found=$((found + 1))
    fi
  done
  [ "$found" -ge 1 ] || return 1
  if [ "$last_has_newline" = 1 ]; then
    printf '%s\n' "${content[@]}" > "$file"
  else
    printf '%s\n' "${content[@]:0:${#content[@]} - 1}" > "$file"
    printf '%s' "${content[${#content[@]} - 1]}" >> "$file"
  fi
}

edit_count=${#edits[@]}
if [ "$edit_count" -gt 0 ]; then
  for edit in "${edits[@]}"; do
    IFS=$'\t' read -r _ package file old new <<< "$edit"
    [[ $package =~ ^(@[a-z0-9._~-]+/)?[a-z0-9._~-]+$ ]] || { echo "unexpected package name" >&2; exit 2; }
    for version in "$old" "$new"; do
      [[ $version =~ ^[A-Za-z0-9._+^~-]+$ ]] || { echo "unexpected version format" >&2; exit 2; }
    done
    replace_range "$REPO_ROOT/$file" "$package" "$old" "$new" || { echo "could not edit a package.json" >&2; exit 2; }
  done
  git -C "$REPO_ROOT" -c core.safecrlf=false diff --quiet && { echo "the edits changed nothing" >&2; exit 2; }
fi

# --- the lockfile and the build -----------------------------------------------------------------
build_status="not run"
build_step=
build_seconds=0
lock_status="not run"
if [ "$edit_count" -gt 0 ] && [ "$BUILD" = 1 ]; then
  start=$SECONDS
  log="$OUT_DIR/build.log"
  : > "$log"
  if (cd "$REPO_ROOT" && yarn install --mode=update-lockfile >> "$log" 2>&1); then
    # Read yarn.lock back: every changed range must now resolve to the target or later, same major.
    (cd "$REPO_ROOT" && awk "$AWK_LOCK" yarn.lock) > "$workdir/after.tsv"
    lock_status=$(jq_text -rn --rawfile tsv "$(native_path "$workdir/after.tsv")" --argjson plan "$plan" '
      def parts: ([scan("[0-9]+") | tonumber] + [0, 0, 0])[0:3];
      [$tsv | gsub("\r"; "") | split("\n")[] | select(length > 0) | split("\t") | {package: .[1], range: .[2], version: .[3]}] as $locks
      | [$plan.applied[] | . as $b | .edits[]
         | . as $e
         | ([$locks[] | select(.package == $b.package and .range == $e.new) | .version] | first) as $got
         | ($got != null and (($got | parts) >= ($b.target | parts)) and (($got | parts)[0] == ($b.target | parts)[0]))]
      | if all then "ok" else "unexpected" end')
  else
    lock_status=failed
  fi
  if [ "$lock_status" != ok ]; then
    build_status=failed
    build_step="lockfile"
  elif ! (cd "$REPO_ROOT" && yarn install --immutable >> "$log" 2>&1); then
    build_status=failed
    build_step="install"
  elif ! (cd "$REPO_ROOT" && yarn build --env NODE_ENV=production >> "$log" 2>&1); then
    build_status=failed
    build_step="build"
  elif ! (cd "$REPO_ROOT" && yarn test >> "$log" 2>&1); then
    build_status=failed
    build_step="test"
  else
    build_status=passed
  fi
  build_seconds=$((SECONDS - start))
fi

# --- the diff and the public texts --------------------------------------------------------------
if [ "$edit_count" -gt 0 ]; then
  git -C "$REPO_ROOT" -c core.safecrlf=false diff --no-color > "$OUT_DIR/changes.diff"

  {
    echo "build: Update npm dependencies"
    echo
    sed 's/^/* /' "$workdir/bumps.txt"
    echo
    echo "$TICKET"
  } > "$OUT_DIR/commit-message.txt"
  echo "build: Update npm dependencies" > "$OUT_DIR/pr-title.txt"
  {
    echo "Updates dependency versions."
    echo
    sed 's/^/- /' "$workdir/bumps.txt"
    echo
    echo "$TICKET"
  } > "$OUT_DIR/pr-body.md"
fi

jq_text --arg status "$build_status" --arg step "$build_step" --arg lock "$lock_status" --argjson seconds "$build_seconds" \
  '. + {lockfile: $lock, build: ({status: $status, seconds: $seconds} + (if $step == "" then {} else {step: $step} end))}' \
  <<< "$plan" > "$OUT_DIR/changes.json" || exit 2

# Counts only: this output ends up in the public workflow log.
echo "applied=$applied_count skipped_not_on_staging=$not_on_staging_count skipped_unbumpable=$unbumpable_count lockfile=$lock_status build=$build_status${build_step:+ step=$build_step}"
[ "$build_status" != failed ] || exit 1
exit 0
