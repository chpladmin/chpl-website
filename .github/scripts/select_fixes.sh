#!/usr/bin/env bash
# Chooses which yarn (npm) findings in a Trivy repository report the nightly workflow may fix
# automatically (OCD-5609).
#
# This repository is public, so in CI the output of this script is world-readable: it prints
# counts only. The selection itself, which names packages and CVEs, is written to --out and must
# stay on the runner (or on the developer's machine).
#
# Usage:
#   select_fixes.sh --report repo.json --repo-root DIR --out selection.json [--blocked-labels FILE] [--skip-dir DIR]...
#
#   --report          Trivy JSON report of the repository scan (run_scans.sh writes repo.json)
#   --repo-root       the checkout the report describes; its package.json files say which packages
#                     are declared directly (node_modules/, dist/, .yarn/ and .git are ignored)
#   --out             where the selection JSON is written
#   --blocked-labels  optional file, one bump label per line: bumps that already have a ticket
#   --skip-dir        optional, repeatable: a directory under --repo-root (relative, e.g. staging) whose
#                     package.json files are not searched. The workflow checks staging out a second time inside the
#                     checkout that was scanned; those files are the same and must not count twice.
#
# A finding is a candidate for an automatic fix when its severity is at or above CVE_MIN_SEVERITY
# (CRITICAL, HIGH by default; see lib_severity.sh), comes from a yarn
# (yarn.lock) result and has a fixed version that
#   - has the same major version as the installed one,
#   - is newer than the installed one (reports list fixes on older branches too), and
#   - has the same pre-release tag (e.g. none, or -beta), so a release is never swapped for a pre-release.
# The bump target for a package is the lowest such version, or, when several CVEs hit the same
# package, the highest of the per-CVE targets.
#
# A package is "direct" when a package.json lists it under dependencies, devDependencies or
# optionalDependencies. A package that only appears in yarn.lock is "transitive": it is reported, not fixed.
#
# Selection JSON: {counts: {no_fix}, eligible, skipped_major, skipped_transitive,
#                  skipped_ticketed, skipped_other}, each list holding one record per
# (package, installed version): package, installed, target, severity, cves, fixed_versions,
# label, declaration (direct | transitive), declared_in (the package.json files), reason.
#
# Exit status: 0 done, 2 bad usage or setup.
set -u
# A failing jq must fail the pipeline through jq_text's tr, or the || handlers below never run.
set -o pipefail

HERE=$(cd "$(dirname "$0")" && pwd)
. "$HERE/lib_severity.sh"

usage() {
  echo "usage: select_fixes.sh --report FILE --repo-root DIR --out FILE [--blocked-labels FILE] [--skip-dir DIR]..." >&2
  exit 2
}

REPORT=
REPO_ROOT=
OUT=
BLOCKED_FILE=
SKIP_DIRS=()
while [ $# -gt 0 ]; do
  case $1 in
    --report) REPORT=${2:-}; shift 2 ;;
    --repo-root) REPO_ROOT=${2:-}; shift 2 ;;
    --out) OUT=${2:-}; shift 2 ;;
    --blocked-labels) BLOCKED_FILE=${2:-}; shift 2 ;;
    --skip-dir) SKIP_DIRS+=("${2:-}"); shift 2 ;;
    *) usage ;;
  esac
done
[ -n "$REPORT" ] && [ -n "$REPO_ROOT" ] && [ -n "$OUT" ] || usage
[ -f "$REPORT" ] || { echo "report not found" >&2; exit 2; }
[ -d "$REPO_ROOT" ] || { echo "repo root not found" >&2; exit 2; }
[ -z "$BLOCKED_FILE" ] || [ -f "$BLOCKED_FILE" ] || { echo "blocked labels file not found" >&2; exit 2; }
command -v jq >/dev/null 2>&1 || { echo "missing required tool: jq" >&2; exit 2; }
SEVERITIES=$(severities_at_or_above "${CVE_MIN_SEVERITY:-}") \
  || { echo "CVE_MIN_SEVERITY must be CRITICAL, HIGH, MEDIUM or LOW" >&2; exit 2; }

REPO_ROOT=${REPO_ROOT%/}

# Native Windows programs (jq) need Windows paths when this runs under Git Bash.
native_path() { if command -v cygpath >/dev/null 2>&1; then cygpath -w "$1"; else printf '%s' "$1"; fi; }
# jq on Windows ends lines with CRLF; strip the CR wherever its output is used by the shell.
jq_text() { jq "$@" | tr -d '\r'; }

workdir=$(mktemp -d) || exit 2
trap 'rm -rf "$workdir"' EXIT

# Which packages do the package.json files declare as dependencies? One jq process reads them all
# because spawning one per file is very slow under Git Bash on Windows.
prune_args=(-name node_modules -o -name dist -o -name .yarn -o -name .git)
for skip in "${SKIP_DIRS[@]}"; do
  prune_args+=(-o -path "./$skip")
done
(cd "$REPO_ROOT" && find . \( "${prune_args[@]}" \) -prune \
     -o -name package.json -print | sed 's|^\./||' | sort) > "$workdir/manifests.txt" || exit 2
mapfile -t manifests < <(tr -d '\r' < "$workdir/manifests.txt")
declared_json='{}'
if [ "${#manifests[@]}" -gt 0 ]; then
  declared_json=$(cd "$REPO_ROOT" && jq -n '[inputs | input_filename as $file
                                             | ((.dependencies // {}) + (.devDependencies // {}) + (.optionalDependencies // {}))
                                             | keys[] | {package: ., file: $file}]
                                            | group_by(.package) | map({key: .[0].package, value: (map(.file) | unique)}) | from_entries' \
                  "${manifests[@]}" | tr -d '\r') || exit 2
fi

blocked_json='[]'
if [ -n "$BLOCKED_FILE" ]; then
  blocked_json=$(jq_text -Rn '[inputs | gsub("\r"; "") | select(length > 0)]' "$(native_path "$BLOCKED_FILE")") || exit 2
fi

read -r -d '' PROGRAM <<'JQ'
def trim: sub("^\\s+"; "") | sub("\\s+$"; "");
def major: ([capture("^(?<m>[0-9]+)") | .m | tonumber] | first);
def parts: [scan("[0-9]+|[A-Za-z]+") | (tonumber? // .)];
def qualifier: [scan("[A-Za-z]+")];
def clean: gsub("[^A-Za-z0-9._-]"; "_");
def bumpLabel($package; $target): "cve-auto-npm-" + ($package | clean) + "-" + ($target | clean);
def highest: sort_by(parts) | last;
def rank: {"CRITICAL": 0, "HIGH": 1, "MEDIUM": 2, "LOW": 3}[.];

# What can be done about one finding?
def classify:
  . as $f
  | ($f.fixed | split(",") | map(trim) | map(select(length > 0))) as $fixed
  | ($f.installed | major) as $installedMajor
  | if ($fixed | length) == 0 then {kind: "no_fix"}
    elif $installedMajor == null then
      {kind: "other", fixed_versions: $fixed, reason: "installed version has no numeric major version"}
    else
      ($fixed | map(select(major == $installedMajor))) as $sameMajor
      | if ($sameMajor | length) == 0 then
          {kind: "major", fixed_versions: $fixed, reason: "every fixed version is in a different major version"}
        else
          ($sameMajor | map(select(qualifier == ($f.installed | qualifier)))) as $sameQualifier
          | if ($sameQualifier | length) == 0 then
              {kind: "other", fixed_versions: $fixed, reason: "no same-major fixed version has the installed qualifier"}
            else
              ($sameQualifier | map(select(parts > ($f.installed | parts)))) as $newer
              | if ($newer | length) == 0 then
                  {kind: "other", fixed_versions: $fixed, reason: "no same-major fixed version is newer than the installed version"}
                else
                  {kind: "fix", fixed_versions: $fixed, target: ($newer | sort_by(parts) | first)}
                end
            end
        end
    end;

# One record per (package, installed version) from a list of classified findings.
def records:
  group_by([.package, .installed])
  | map(. as $g | $g[0] as $first
        | ($g | map(select(.target != null) | .target)) as $targets
        | (if ($targets | length) > 0 then ($targets | highest) else null end) as $target
        | {package: $first.package,
           installed: $first.installed,
           target: $target,
           severity: ($g | map(.severity) | sort_by(rank) | first),
           cves: ($g | map({id, severity, url, title}) | sort_by(.id)),
           fixed_versions: ($g | map(.fixed_versions // []) | add | unique),
           label: (if $target != null then bumpLabel($first.package; $target) else null end),
           declaration: (if $declared[$first.package] then "direct" else "transitive" end),
           declared_in: ($declared[$first.package] // []),
           reason: ($g | map(.reason // empty) | unique | join("; ") | if . == "" then null else . end)});

[ .Results[]?
  | select(.Class == "lang-pkgs" and .Type == "yarn")
  | (.Vulnerabilities // [])[]
  | select(.Severity | IN($severities[]))
  | {package: .PkgName, installed: .InstalledVersion, fixed: (.FixedVersion // ""),
     id: .VulnerabilityID, severity: .Severity, url: (.PrimaryURL // ""), title: (.Title // "")} ]
| unique_by([.package, .installed, .id])
| map(. + classify) as $findings
| ($findings | map(select(.kind == "fix")) | records) as $fixes
| {counts: {no_fix: ($findings | map(select(.kind == "no_fix")) | length)},
   eligible: ($fixes | map(select(.declaration == "direct" and (.label | IN($blocked[]) | not)))),
   skipped_major: ($findings | map(select(.kind == "major")) | records),
   skipped_transitive: ($fixes | map(select(.declaration == "transitive"))),
   skipped_ticketed: ($fixes | map(select(.declaration == "direct" and (.label | IN($blocked[]))))),
   skipped_other: ($findings | map(select(.kind == "other")) | records)}
JQ

mkdir -p "$(dirname "$OUT")" || exit 2
severities_json=$(jq_text -Rn --arg list "$SEVERITIES" '$list | split(",")') || exit 2
jq_text --argjson declared "$declared_json" --argjson blocked "$blocked_json" \
  --argjson severities "$severities_json" "$PROGRAM" \
  "$(native_path "$REPORT")" > "$OUT" || { rm -f "$OUT"; echo "selection failed" >&2; exit 2; }

# Counts only: this output ends up in the public workflow log.
jq_text -r '"eligible=\(.eligible | length) skipped_major=\(.skipped_major | length) "
            + "skipped_transitive=\(.skipped_transitive | length) skipped_ticketed=\(.skipped_ticketed | length) "
            + "skipped_other=\(.skipped_other | length) no_fix=\(.counts.no_fix)"' \
  "$(native_path "$OUT")"
