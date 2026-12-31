## Install the plugin

Everything happens in the WordPress administration, with an administrator account.

1. **Download the plugin**

   Get [central-observability-connector.zip](https://github.com/jeremygachet/central-observability-connector/releases/latest/download/central-observability-connector.zip) and do not unzip it. The green "Code" button of GitHub gives the source code, which is something else: do not install it.
2. **Add it to WordPress**

   Open Plugins, choose Add Plugin ("Add New Plugin" in older versions), then Upload Plugin. Choose the zip, click Install Now, then Activate Plugin.
3. **Check that it records**

   Open Settings, then Observability. The "Events stored" line shows how many events are waiting.

To update, do the same with the new zip and choose "Replace current with uploaded". Settings and measurements are kept.

| Requirement | Detail |
|---|---|
| WordPress | 6.5 or later. Multisite is not supported |
| PHP | 8.1 or later, 64-bit |
| Database | MySQL or MariaDB. SQLite is not supported, nor a `wp-content/db.php` that replaces the database class, such as HyperDB |
| Connection | HTTPS |

If the site is not compatible, the plugin refuses to start and says why.

## Connect your monitoring

The site never connects to your machine. A script, the collector, reads the site every minute and writes the events to a file. It needs Python 3.12 or later on Linux or macOS, and nothing else. Run these steps on your monitoring machine.

1. **Get the collector**

   ```sh
   git clone https://github.com/jeremygachet/central-observability-connector.git
   cd central-observability-connector
   ```
2. **Create the token**

   ```sh
   python3 collector/collector.py --new-token example.token
   ```

   The token is the secret that opens access to the events. It stays in this file, on your machine. The command prints its fingerprint, which is not a secret.
3. **Paste the fingerprint into WordPress**

   In Settings, Observability, paste the 64 characters into "Fingerprint" and save. "Collector access" becomes "Authorised".
4. **Start the collector**

   ```sh
   python3 collector/collector.py --url https://example.com --site example.com --token example.token --state example.state --output example.ndjson
   ```

   Replace example.com with your site. In WordPress, "Last pull" shows the time of the last reading.

Have the collector restarted automatically, with systemd or a container for example. It tries again when the site does not answer and resumes where it was, but it stops if the disk is full.

For several sites, start one collector per site, each with its own token, state and output files.

### Collector options

| Option | Default | Use |
|---|---|---|
| `--url` | required | Address of the site |
| `--site` | required | Name added to each event, to tell your sites apart |
| `--token` | required | File that holds the token |
| `--state` | required | File where the collector notes how far it has read |
| `--output` | standard output | File of events. At 50 MB it becomes `example.ndjson.1`, which replaces the previous one |
| `--interval` | 60 | Seconds between two readings. The wait grows up to 15 minutes after failures |
| `--limit` | 1000 | Events per page, 5000 at most |
| `--bearer` | off | Sends the token in `Authorization: Bearer`. Some login plugins then refuse the request |
| `--once` | off | Reads once, then stops |

## Read the events with your tool

The collector writes one JSON object per line, a format that most monitoring tools read. Point yours at the file given to `--output`.

- **Avoid duplicates.** Identify each event by `site` and `event_id` together, never by `event_id` alone: a hacked site could otherwise overwrite the events of another.
- **Give access to the file.** Only the account that runs the collector can read it. Your tool must run under the same account, or as root.
- **Set a limit.** A broken or hacked site can send up to 100,000 events per reading. Set a quota or an alert in your tool.

For Elasticsearch, the repository has a [Filebeat configuration](https://github.com/jeremygachet/central-observability-connector/blob/main/docs/elasticsearch.md) to adapt. It is an illustration, which the project's tests do not cover.

### Read the address directly

A tool that can send an HTTPS request with a header can do without the collector. It must then keep the position itself and check what it receives.

```http
GET https://example.com/wp-json/central-observability-connector/v1/events?after=0&limit=1000
X-Centobs-Token: <the content of example.token>
```

If the site uses plain permalinks, the address is `https://example.com/?rest_route=/central-observability-connector/v1/events`.

| Parameter | Content |
|---|---|
| `after` | Last position received, 0 the first time |
| `stream` | Value of `X-Centobs-Stream` received last, empty the first time |
| `checkpoint` | Value of `X-Centobs-Checkpoint` received last, 0 the first time |
| `limit` | Events per page: 1000 by default, 5000 at most |

The answer has one JSON object per line, without the `site` field, which the collector adds. Its headers say how to go on:

| Header | Content |
|---|---|
| `X-Centobs-Cursor` | Next value of `after` |
| `X-Centobs-Stream` | Name of the current numbering. It changes when the table is emptied or a backup is restored |
| `X-Centobs-Checkpoint` | Date of the last row, which reveals a restored backup |
| `X-Centobs-Count` | Number of events sent. If you receive fewer lines, the answer was cut |
| `X-Centobs-More` | `1` if another page is waiting |

## What is recorded

There are three kinds of event, named in `event_name`. The [event format](https://github.com/jeremygachet/central-observability-connector/blob/main/docs/event-format.md) describes every field.

| Event | When | Content |
|---|---|---|
| `request` | At each request handled by PHP | Kind of page, method, response code, duration, database queries, memory. After a PHP fatal error: its type, class, file and line. If an attack is recognised: its category |
| `login_failed` | At each failed login | Number of attempts, never the name that was tried |
| `site_state` | Once an hour at most, during a reading | Versions of WordPress, PHP and the theme, number of plugins, pending updates, failed logins, late scheduled tasks, page cache |

The attack categories are `sql_injection`, `code_injection`, `path_traversal`, `xss`, `webshell`, `jndi`, `enumeration` and `scanner`. A category is a hint, not proof, and nothing is blocked.

The site keeps the events for about three days, up to 50,000 rows. If the collector stops for longer, `buffer_dropped` estimates how many were lost.

### What the plugin cannot see

- Pages served by a cache, images and other files, which do not go through PHP. With a page cache, most visits are missing.
- Errors that happen before the plugin is loaded.
- WP-CLI commands.

## What is never recorded

- The page address, its parameters, the search terms and the referring page.
- The IP address, the browser, the cookies, the user name and the e-mail address.
- The content of forms, the tokens and the text of error messages.

The page address, the IP address and the browser name are compared in memory with known attacks, then forgotten.

### Names that can appear

- The technical name of a content type, such as `page:book`.
- The folder name of your theme and, after a fatal error, the plugin or theme file and the class of the error.
- The first part of the REST routes added by a plugin, such as `rest:/shop/v3/{...}`. If a plugin adds its path under a WordPress route, such as `/wp/v2/posts/smith`, the path can be recorded in full.

WordPress offers a text for your privacy policy in Settings, Privacy, Policy Guide.

## Access and security

- **In WordPress,** only administrators can see the page and change the settings.
- **The token only opens reading.** It gives access to the events and to nothing else on the site.
- **The site does not know the token.** It only keeps its SHA-256 fingerprint, which is not enough to find the token.
- **Without the right token or without HTTPS,** the address answers with the usual 404 of WordPress.
- **The collector does not trust the site.** It limits the size and duration of answers, checks every field and does not follow redirects.

To change the token, create another one in a new file, paste its fingerprint into WordPress and restart the collector with it. To close access, use the "Revoke access" button.

To report a vulnerability, use the [private form on GitHub](https://github.com/jeremygachet/central-observability-connector/security/advisories/new).

## Settings

| Where | Setting | Default | Use |
|---|---|---|---|
| Settings, Observability | Recognise known attacks | On | Adds the attack category. Everything happens on the site |
| Settings, Observability | List of malicious addresses | Off | Compares visitors' IP addresses with the IPsum list, which your server downloads from GitHub once a day. Only the word `malicious` or `suspicious` is kept |
| `wp-config.php` | `CENTOBS_MAX_ROWS` | 50000 | Rows kept, 200,000 at most. 50,000 rows take about 13 MB |

## If something goes wrong

### The collector gets a 404

The token is not recognised, or WordPress does not know that the visit is in HTTPS. Check the fingerprint first. If a proxy or a CDN receives HTTPS and talks to the site in HTTP, add this to `wp-config.php`, above "That's all, stop editing!", only if the proxy always sets this header itself:

```php
if ( 'https' === ( $_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '' ) ) {
	$_SERVER['HTTPS'] = 'on';
}
```

### The collector gets a 401

Another plugin closes the REST API to anonymous visitors. In that plugin, allow the route `/central-observability-connector/v1/events`, which checks the token itself.

### Visits are missing

A page cache is probably answering before PHP. The "Page cache" line in Settings, Observability names the one that was recognised.

### Deactivating or deleting the plugin

Deactivating empties the table and keeps the settings. Deleting removes the table, the settings, the scheduled tasks and the files. Copies in your database backups are not touched.

## Coming in version 0.2.0

These changes are being prepared and are not in the version you can download today.

- **OpenTelemetry format.** The output will use the names of the OpenTelemetry standard. For now, it uses the plugin's own field names.
- **Text of error messages,** as an option that is off by default. E-mail addresses, IP addresses, tokens and quoted text will be masked, but a name written in plain text could get through.
- **More security events:** new administrator account, administrator login, plugin or theme installed or changed.
- **More failures:** PHP warnings, e-mails that were not sent, scheduled tasks that failed.
- **More on slow pages:** calls to outside services and time spent in the database.

Form contents, IP addresses, user names and full page addresses will stay out.
