#!/usr/bin/env bash
# Yarn helpers for the automated dependency fixes (OCD-5609). Source this file; do not run it.
# Needs lib_autofix.sh (jq_text, native_path) to be sourced first.
#
# This repository is public: nothing here prints yarn output. Callers pass a log file.

# Reads yarn.lock and prints one line per descriptor: L <TAB> package <TAB> range <TAB> version.
read -r -d '' YARN_LOCK_AWK <<'AWK'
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

yarn_lock_rows() { (cd "$1" && awk "$YARN_LOCK_AWK" yarn.lock); }

# update_lock ROOT CHANGES_JSON LOG
# Updates yarn.lock for the edited package.json files (`yarn install --mode=update-lockfile`: no
# linking, no scripts) and reads it back: every changed range must now resolve to the target
# version or a later one of the same major. Prints one word, ok | failed | unexpected, and returns 0
# only for ok. The yarn output goes to LOG.
update_lock() {
  local root=$1 changes=$2 log=$3 rows verdict
  if ! (cd "$root" && yarn install --mode=update-lockfile >> "$log" 2>&1); then
    echo failed
    return 1
  fi
  rows=$(mktemp) || { echo failed; return 1; }
  yarn_lock_rows "$root" > "$rows"
  verdict=$(jq_text -rn --rawfile tsv "$(native_path "$rows")" --slurpfile plan "$(native_path "$changes")" '
    def parts: ([scan("[0-9]+") | tonumber] + [0, 0, 0])[0:3];
    [$tsv | gsub("\r"; "") | split("\n")[] | select(length > 0) | split("\t") | {package: .[1], range: .[2], version: .[3]}] as $locks
    | [$plan[0].applied[] | . as $b | .edits[]
       | . as $e
       | ([$locks[] | select(.package == $b.package and .range == $e.new) | .version] | first) as $got
       | ($got != null and (($got | parts) >= ($b.target | parts)) and (($got | parts)[0] == ($b.target | parts)[0]))]
    | if all then "ok" else "unexpected" end')
  rm -f "$rows"
  echo "$verdict"
  [ "$verdict" = ok ]
}

# build_and_test ROOT LOG
# The checks a change must pass: an immutable install (fails when yarn.lock still needs changes),
# the production build, and the tests. `yarn lint` is not run: the repository's own pipeline has it
# switched off because of existing errors. Prints nothing when all pass, otherwise the name of the
# first step that failed (install | build | test), and returns 1.
build_and_test() {
  local root=$1 log=$2
  (cd "$root" && yarn install --immutable >> "$log" 2>&1) || { echo install; return 1; }
  (cd "$root" && yarn build --env NODE_ENV=production >> "$log" 2>&1) || { echo build; return 1; }
  (cd "$root" && yarn test >> "$log" 2>&1) || { echo test; return 1; }
}
