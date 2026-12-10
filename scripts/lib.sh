# Shared by the scripts that change or check the Confluent Cloud stack. Source it after .env.
#
# It reads three files, so that no script holds its own copy of a name or a number:
#   sql/statements.tsv    each Flink statement, its group and its file
#   sql/objects.tsv       each topic, table and Lightning Table that the demo owns
#   story/brokerage.json  the clients and the numbers of the story
# shellcheck shell=bash

STATEMENTS_FILE=sql/statements.tsv
OBJECTS_FILE=sql/objects.tsv
STORY_FILE=story/brokerage.json

# The name of a Flink statement is this pattern with {label} replaced. A fixed name lets the
# screen's console links open the statement with no edit after a rebuild. A stack built
# before the names were fixed sets, for example, DEMO_STATEMENT_NAME=cm-{label}-232724.
[ -n "${DEMO_STATEMENT_NAME:-}" ] || DEMO_STATEMENT_NAME='fsm-{label}'
case "$DEMO_STATEMENT_NAME" in
  *'{label}'*) ;;
  *) echo "DEMO_STATEMENT_NAME must contain {label}: $DEMO_STATEMENT_NAME" >&2; exit 1 ;;
esac

FLAGS_SQL=(--compute-pool "${DEMO_FLINK_POOL_ID:-}" --database "${DEMO_CLUSTER_ID:-}" --environment "${DEMO_ENVIRONMENT_ID:-}")
FLAGS_ENV=(--cloud aws --region us-east-1 --environment "${DEMO_ENVIRONMENT_ID:-}")
# Named on every topic command rather than left to whichever cluster the CLI last used.
FLAGS_KAFKA=(--cluster "${DEMO_CLUSTER_ID:-}" --environment "${DEMO_ENVIRONMENT_ID:-}")

statement_name() {
  local token='{label}'
  printf '%s' "${DEMO_STATEMENT_NAME/"$token"/$1}"
}

# statement_labels [group] [runs]: the labels, in manifest order. An empty argument matches all.
statement_labels() {
  awk -v g="${1:-}" -v r="${2:-}" \
    '!/^#/ && NF >= 4 && (g == "" || $2 == g) && (r == "" || $3 == r) { print $1 }' "$STATEMENTS_FILE"
}
statement_file() {
  awk -v l="$1" '!/^#/ && $1 == l { print "sql/" $4 }' "$STATEMENTS_FILE"
}

# objects <kind>: the names of that kind, in the order of the file.
objects() {
  awk -v k="$1" '!/^#/ && $1 == k { print $2 }' "$OBJECTS_FILE"
}

# story <jq filter>: a value from the story file.
story() { jq -r "$1" "$STORY_FILE"; }

# The status lookup is retried: one run died here when the API failed for a moment, and under
# set -e the failed lookup ended the script before it could say which statement it was on.
status_of() {
  local out attempt
  for attempt in 1 2 3; do
    if out=$(confluent flink statement list "${FLAGS_ENV[@]}" -o json 2>/dev/null); then
      printf '%s' "$out" | jq -r --arg n "$1" '.[]|select(.name==$n)|.status'
      return 0
    fi
    sleep "${RETRY_SECONDS:-5}"
  done
}

# submit <label>: create the statement that the manifest names, under its fixed name.
#
# A statement that runs or is complete is kept, so a second run of the rebuild does not start
# a second copy of a normalizer. A statement that failed or stopped is deleted and created
# again. For a clean rebuild, run scripts/clear.sh first: it deletes the completed seeds too.
submit() {
  local label="$1" file name st waited=0
  file=$(statement_file "$label")
  if [ -z "$file" ] || [ ! -f "$file" ]; then
    echo "  $label is not in $STATEMENTS_FILE, or its file is missing" >&2
    return 1
  fi
  name=$(statement_name "$label")
  st=$(status_of "$name")
  case "$st" in
    RUNNING|COMPLETED)
      printf '  %-22s %s (already there)\n' "$label" "$st"
      return 0 ;;
    ''|PENDING) ;;
    *)
      confluent flink statement delete "$name" "${FLAGS_ENV[@]}" --force >/dev/null 2>&1 || true
      st='' ;;
  esac
  if [ -z "$st" ]; then
    confluent flink statement create "$name" --sql="$(cat "$file")" "${FLAGS_SQL[@]}" --wait >/dev/null 2>&1 || true
    st=$(status_of "$name")
  fi
  if [ -z "$st" ]; then
    # A create that did not land is tried once more.
    sleep "${RETRY_SECONDS:-5}"
    confluent flink statement create "$name" --sql="$(cat "$file")" "${FLAGS_SQL[@]}" --wait >/dev/null 2>&1 || true
    st=$(status_of "$name")
  fi
  # PENDING after --wait means the pool has no CFU left to start it, and it will sit there
  # for good. Seen once as sixteen seeds reporting PENDING while the run carried on.
  while [ "$st" = "PENDING" ] && [ "$waited" -lt 60 ]; do
    sleep "${PENDING_SECONDS:-10}"; waited=$((waited + 10))
    st=$(status_of "$name")
  done
  printf '  %-22s %s\n' "$label" "${st:-NOT CREATED}"
  if [ "$st" = "PENDING" ]; then
    echo "  still PENDING after 60s: the compute pool is out of CFU (see the capacity check above)" >&2
    return 1
  fi
  [ -n "$st" ] && [ "$st" != "FAILED" ]
}
