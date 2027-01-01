## Install the plugin

Everything happens in the WordPress administration, with an administrator account.

1. **Download the plugin**

   Get [central-observability-connector.zip](https://github.com/jeremygachet/central-observability-connector/releases/latest/download/central-observability-connector.zip) and do not unzip it. The green "Code" button of GitHub gives the source code, which is something else: do not install it.
2. **Add it to WordPress**

   Open Plugins, choose Add Plugin ("Add New Plugin" in older versions), then Upload Plugin. Choose the zip, click Install Now, then Activate Plugin.
3. **Check that it records**

   Open Settings, then Observability. The "Events stored" line shows how many events are waiting.

To update, do the same with the new zip and choose "Replace current with uploaded". Settings and measurements are kept, and an update never turns an option on. If you use the collector, [update it first](#update).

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
   python3 collector/collector.py --url https://example.com --site example.com --token example.token --state example.state --output example.jsonl
   ```

   Replace example.com with your site. In WordPress, "Last pull" shows the time of the last reading.
5. **Let your tool read the file**

   The output follows the [OpenTelemetry](https://opentelemetry.io/) standard. For a tool that does not read it, such as Logstash or Filebeat, add `--format flat` to the command. The page [Logstash and other tools](page:observability-tools) has a configuration for each one.

Have the collector restarted automatically, with systemd or a container for example. It tries again when the site does not answer and resumes where it was, but it stops if the disk is full.

For several sites, start one collector per site, each with its own token, state and output files.

A broken or hacked site can send up to 100,000 events per reading. Set a quota or an alert in your monitoring tool.

### Collector options

| Option | Default | Use |
|---|---|---|
| `--url` | required | Address of the site |
| `--site` | required | Name added to each event, to tell your sites apart |
| `--token` | required | File that holds the token |
| `--state` | required | File where the collector notes how far it has read |
| `--output` | standard output | File of events. At 50 MB it becomes `example.jsonl.1`, which replaces the previous one |
| `--format` | `otlp` | `otlp` for the OpenTelemetry format, `flat` for one simple JSON object per event |
| `--interval` | 60 | Seconds between two readings. The wait grows up to 15 minutes after failures |
| `--limit` | 1000 | Events asked per page. The site sends 1,000 at a time at most |
| `--bearer` | off | Sends the token in `Authorization: Bearer`. Some login plugins then refuse the request |
| `--once` | off | Reads once, then stops |

## Update

Update the collector first, then the plugin. An older collector does not know the new events and throws them away. The other way round is safe: a new collector understands an older plugin.

From version 0.1.0 to 0.2.0:

1. **Stop the collector and replace it**

   Run `git pull` in its folder, or replace `collector.py`.
2. **Choose the output format**

   The output is now in the OpenTelemetry format. To change nothing in your monitoring, add `--format flat` to the command. To use OpenTelemetry, give a new file name to `--output`. In both cases, keep the same `--state`: nothing is lost or repeated.
3. **Start the collector, then update the plugin**

   The collector refuses to mix both formats in one file, and says so.

## What is recorded

There are five kinds of event. The [event format](https://github.com/jeremygachet/central-observability-connector/blob/main/docs/event-format.md) describes every field, with its name in both output formats.

| Event | When | Content |
|---|---|---|
| `request` | At each request handled by PHP | Kind of page, method, response code, duration, database queries, memory, and the details below |
| `login_failed` | At each failed login | Number of attempts, never the name that was tried |
| `site_change` | When the site changes | Plugin or theme installed, updated, activated, deactivated or deleted, WordPress updated, file editor used, new administrator. Never who did it |
| `site_state` | Once an hour at most, during a reading | Versions, name of the theme, number of plugins and administrators, pending updates, failed logins, late scheduled tasks, page cache |
| `admin_login` | At each login of an administrator, if you turn the option on | Date and time, without the name |

A request also says, when there is something to say:

- **Failures:** PHP fatal errors, with their type, file, line and the files that led there, scheduled tasks that failed, and the number of e-mails that WordPress could not send.
- **Slowness:** calls to other servers, with their number, their duration and how many failed. The name of the server is given when a call fails or takes one second or more.
- **Security:** the category of a recognised attack. It is a hint, not proof, and nothing is blocked.

The site keeps the events for about three days, up to 50,000 rows. If the collector stops for longer, `buffer_dropped` estimates how many were lost.

### What the plugin cannot see

- Pages served by a cache, images and other files, which do not go through PHP. With a page cache, most visits are missing.
- Changes made without WordPress, by FTP or directly in the database. Whoever controls the site can also turn the plugin off, so set an alert for when no event arrives any more.
- Calls to other servers made with cURL directly, and e-mails lost after WordPress handed them over.
- Errors that happen before the plugin is loaded, and WP-CLI commands, except the changes they make to the site.

## What stays out

These are never recorded, whatever the options:

- The page address, its parameters, the search terms and the referring page.
- The IP address, the browser, the cookies, the user name and the e-mail address, as fields of an event.
- The content of forms and the tokens.

The page address and the browser name are compared in memory with known attacks, then forgotten. The IP address is only compared with the list of malicious addresses, if you turn it on.

The text of error messages is not recorded either, unless you turn on [its option](#text-of-error-messages). That text can contain personal data.

### What can still concern a person

No field is meant for personal data by default. Two things can still say something about a person:

- The date of each visit to the administration and of each change, when one person runs the site.
- A technical name that contains a person's name.

These technical names can appear:

- The content type, such as `page:book`, and the folder names of your plugins and themes.
- After an error, the plugin or theme file and the class of the error.
- The name of a scheduled task that failed, and the name of a server that your site calls.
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

## Options

They are in Settings, Observability.

| Option | At first | What to know |
|---|---|---|
| Recognise known attacks | On | Adds the attack category. Everything happens on the site |
| List of malicious addresses | Off | Compares visitors' IP addresses with the IPsum list, which your server downloads from GitHub once a day. Only the word `malicious` or `suspicious` is kept |
| Count PHP warnings | Off | Adds the number of warnings of each request, with the file and line of the first one. Counts nothing if another plugin already handles PHP errors |
| Record the text of error messages | Off | Can contain personal data, see below |
| Record administrator logins | Off | With a single administrator, it shows when that person works |

The number of rows kept is set in `wp-config.php` with `CENTOBS_MAX_ROWS`: 50,000 by default, about 13 MB, and 200,000 at most.

### Text of error messages

This option keeps up to 300 characters of the text of fatal errors, of the first e-mail that fails and, if you count them, of the first warning.

Before storing a message, the plugin masks e-mail and IP addresses, links, file paths, quoted text, long codes, numbers of four digits or more, and what the visitor sent. The collector then removes a message that still contains an e-mail address, a link or an IPv4 address.

**This is not a guarantee.** A name read from your database can get through, as in "Customer Smith not found". Turn this option on only if your privacy policy allows it.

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
