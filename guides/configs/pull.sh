#!/bin/sh
set -eu
umask 077
site=example.com
url=https://example.com/wp-json/central-observability-connector/v1/events
cd /var/lib/centobs
stream='' after=0 checkpoint=0 pages=0 more=1
[ ! -s position ] || read -r stream after checkpoint < position
# After a crash or a full disk, the last line may be cut: the next one must not stick to it.
[ ! -s events.ndjson ] || [ -z "$(tail -c 1 events.ndjson)" ] || echo >> events.ndjson
while [ "$more" = 1 ] && [ "$pages" -lt 50 ]; do
  : > page
  curl -fsS --proto =https --max-time 120 --max-filesize 5000000 -H @token.header -o page \
    -w '%header{x-centobs-stream} %header{x-centobs-cursor} %header{x-centobs-checkpoint} %header{x-centobs-count} %header{x-centobs-more}\n' \
    -G -d "stream=$stream" -d "after=$after" -d "checkpoint=$checkpoint" -d limit=1000 "$url" > answer
  read -r stream after checkpoint count more < answer
  # Only ordinary field names, then our own "site": an event can choose neither its site nor its destination ("@metadata").
  grep '^{"event_id":' page | jq -c --arg site "$site" \
    'with_entries(select(.key | test("\\A(@timestamp|[a-z_]+)\\z"))) + {site: $site}' > clean
  if [ "$(grep -c '^{"event_id":' clean || true)" != "$count" ]; then
    echo "cut answer, or not from the plugin" >&2; exit 1
  fi
  cat clean >> events.ndjson
  echo "$stream $after $checkpoint" > position.tmp
  mv position.tmp position
  pages=$((pages + 1))
done
