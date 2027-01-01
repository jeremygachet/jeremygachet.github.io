## Choose a tool

There are two ways to bring the events of your site into your monitoring.

- **Read the file of the collector.** Recommended. The collector remembers its position, refuses an answer that was cut, and checks every field. Your tool only reads a file on your machine.
- **Call the address of the plugin.** One program less, but your tool must then do that work itself, and most cannot.

| Tool | How | Resumes after a restart | Repeated events |
|---|---|---|---|
| [OpenTelemetry Collector](#opentelemetry-collector) | File | Yes | Recognised by `log.record.uid` |
| [Filebeat](#filebeat), [Logstash](#logstash), [Vector](#vector), [Fluent Bit](#fluent-bit) | File | Yes | Refused by their identifier |
| [Grafana Alloy and Loki](#grafana-alloy-and-loki) | File | Yes, except in two cases | Stored twice |
| [Filebeat with cel](#filebeat-with-cel) | Address | Yes | Refused by their identifier |
| [curl in a script](#curl-in-a-script) | Address | Yes | One page, after a crash at the wrong moment |
| [Logstash with http_poller](#logstash-with-http_poller) | Address | No, it reads everything again | Refused by their identifier |

The configurations on this page come from the plugin's repository, where they were run on the events of a real WordPress. They are examples: replace the addresses and add the account of your destination. The [full notes](https://github.com/jeremygachet/central-observability-connector/blob/main/docs/other-tools.md) give the versions and what was tested.

## Read the file of the collector

First [connect the collector](page:observability-guide#connect-your-monitoring). Its default output is made for the OpenTelemetry Collector. For every other tool, add `--format flat`:

```sh
python3 collector/collector.py --url https://example.com --site example.com --format flat --token example.token --state example.state --output /var/lib/centobs/example.com.ndjson
```

- **Use the same account.** Only the account of the collector can read its files, so run your tool under that account.
- **Do not leave your tool stopped for long.** At 50 MB the file is renamed, and only one renamed file is kept. What your tool had not read by the next renaming is lost.

### OpenTelemetry Collector

It reads the default output, without `--format flat`. You need the "contrib" distribution, `otelcol-contrib`, because the ordinary one cannot read this kind of file. Write the output of the script to `/var/lib/centobs/example.jsonl`, then use this configuration:

{{opentelemetry-collector.yaml}}

- Create the `offsets` folder first, on a disk that is kept. It holds the position in the files and the events that wait.
- If your monitoring answers 401, 403, 404 or 500, the Collector drops the events and goes on. Set an alert on the words `Exporting failed. Dropping data`.
- These are logs only, without metrics or traces. Your tool can compute metrics from them, such as the average of `centobs.request.duration`.

The [OpenTelemetry page](https://github.com/jeremygachet/central-observability-connector/blob/main/docs/opentelemetry.md) of the repository explains each line.

To send the events to Elasticsearch, use this one instead:

{{opentelemetry-collector-elasticsearch.yaml}}

The events arrive in the data stream `logs-generic.otel-default`. Check that the account may write there before you start: if Elasticsearch refuses each event, they are lost.

### Filebeat

{{filebeat.yaml}}

Create the index before the first event, for example in the Dev Tools of Kibana. Otherwise Elasticsearch guesses the types of the fields. This index also suits Logstash, Vector and Fluent Bit.

{{elasticsearch-index.txt}}

### Logstash

{{logstash.conf}}

Set `queue.type: persisted` in `logstash.yml`. With the default queue, events already read are lost if Logstash is killed while Elasticsearch does not answer.

### Vector

{{vector.yaml}}

The position in the file only moves once Elasticsearch has the events. A repeated event is logged as an error `version_conflict_engine_exception`: it is already stored, and nothing is lost.

### Fluent Bit

{{fluent-bit.yaml}}

Keep `storage.type: filesystem` and `retry_limit: no_limits`. Without them, events are lost when the destination stops.

### Grafana Alloy and Loki

{{alloy.conf}}

Loki has no identifier for an event, so a repeated one is stored twice. Events can be lost in two cases:

- If Alloy is killed while Loki does not answer, the events in transit are lost.
- If the collector renames its file while Alloy is stopped, what Alloy had not read is lost.

## Call the address of the plugin

The address is `https://example.com/wp-json/central-observability-connector/v1/events`, with the token in the `X-Centobs-Token` header. Create the token and paste its fingerprint as in the [guide](page:observability-guide#connect-your-monitoring), even if you do not use the collector afterwards.

- **Protect the token.** Keep it in a file readable by one account, in an environment variable or in the keystore of the tool. Never put it in the address, which ends up in logs.
- **Do not follow redirects,** and never turn off the verification of certificates. The token could go to another server.
- **The fields are not checked.** A hacked site can send anything. The configurations below prevent an event from choosing its site, its identifier or its destination.
- **Use one reader per site.** The count of lost events is made for a single one.

If the site uses plain permalinks, the address is `https://example.com/?rest_route=/central-observability-connector/v1/events`, and the parameters follow with `&`.

### Filebeat with cel

The best choice without the collector. It needs Filebeat 9.6 or later.

{{filebeat-cel.yaml}}

Store the token in the keystore of Filebeat with `filebeat keystore add CENTOBS_TOKEN`. After an error, the same page is asked again one minute later.

### curl in a script

It writes a file that every tool above can read, except the OpenTelemetry Collector. It needs curl 7.84 or later, and [jq](https://jqlang.org/).

{{pull.sh}}

- The file `token.header`, readable by this account only, holds one line: `X-Centobs-Token:` followed by the token.
- Run the script every minute with cron or a systemd timer, never twice at the same time.
- Nothing limits the size of `events.ndjson`: rotate it, for example with logrotate.

### Logstash with http_poller

For small sites only. This input keeps no position: it reads the oldest 1,000 events again each time. It suits a site that records fewer than 1,000 events in three days. Beyond that, use the collector and the [Logstash configuration](#logstash) above.

{{logstash-http-poller.conf}}

Check that the address of your site does not redirect: in the tests, Logstash 9.6.0 sent the token along to the new address, even with `follow_redirects => false`.

### Write your own reader

| Parameter | Content |
|---|---|
| `after` | Last position received, 0 the first time |
| `stream` | Value of `X-Centobs-Stream` received last, empty the first time |
| `checkpoint` | Value of `X-Centobs-Checkpoint` received last, 0 the first time |
| `limit` | Events per page. The site never sends more than 1,000 at a time |

The answer has one JSON object per line, without the name of the site. Its headers say how to go on:

| Header | Content |
|---|---|
| `X-Centobs-Cursor` | Next value of `after` |
| `X-Centobs-Stream` | Name of the current numbering. It changes when the table is emptied or a backup is restored |
| `X-Centobs-Checkpoint` | Date of the last row, which reveals a restored backup |
| `X-Centobs-Count` | Number of events sent. If you receive fewer lines, the answer was cut |
| `X-Centobs-More` | `1` if another page is waiting |

## Tools that do not fit

- **Vector, Telegraf, Fluent Bit, Grafana Alloy and the OpenTelemetry Collector** cannot follow the pages of the address. Apart from Telegraf, they can read the file of the collector.
- **Telegraf** stores metrics: two events with the same time and the same tags overwrite each other, even when it reads the file.

The names of products are trademarks of their owners. This project is not affiliated with or endorsed by them.
