## Choisir un outil

Il y a deux façons d’amener les événements de votre site dans votre supervision.

- **Lire le fichier du collecteur.** C’est la voie conseillée. Le collecteur retient sa position, refuse une réponse coupée et contrôle chaque champ. Votre outil lit seulement un fichier sur votre machine.
- **Appeler l’adresse de l’extension.** Un programme de moins, mais votre outil doit alors faire ce travail lui-même, et la plupart ne le peuvent pas.

| Outil | Méthode | Reprend après un redémarrage | Événements répétés |
|---|---|---|---|
| [OpenTelemetry Collector](#opentelemetry-collector) | Fichier | Oui | Reconnus par `log.record.uid` |
| [Filebeat](#filebeat), [Logstash](#logstash), [Vector](#vector), [Fluent Bit](#fluent-bit) | Fichier | Oui | Refusés grâce à leur identifiant |
| [Grafana Alloy et Loki](#grafana-alloy-et-loki) | Fichier | Oui, sauf dans deux cas | Enregistrés deux fois |
| [Filebeat avec cel](#filebeat-avec-cel) | Adresse | Oui | Refusés grâce à leur identifiant |
| [curl dans un script](#curl-dans-un-script) | Adresse | Oui | Une page, après un arrêt au mauvais moment |
| [Logstash avec http_poller](#logstash-avec-http_poller) | Adresse | Non, il relit tout | Refusés grâce à leur identifiant |

Les configurations de cette page viennent du dépôt de l’extension, où elles ont été essayées sur les événements d’un vrai WordPress. Ce sont des exemples : remplacez les adresses et ajoutez le compte de votre destination. Les [notes complètes](https://github.com/jeremygachet/central-observability-connector/blob/main/docs/other-tools.md), en anglais, donnent les versions et ce qui a été testé.

## Lire le fichier du collecteur

Commencez par [relier le collecteur](page:observability-guide#relier-votre-supervision). Sa sortie par défaut est faite pour l’OpenTelemetry Collector. Pour tous les autres outils, ajoutez `--format flat` :

```sh
python3 collector/collector.py --url https://example.com --site example.com --format flat --token example.token --state example.state --output /var/lib/centobs/example.com.ndjson
```

- **Utilisez le même compte.** Seul le compte du collecteur peut lire ses fichiers : lancez votre outil sous ce compte.
- **Ne laissez pas votre outil arrêté longtemps.** À 50 Mo, le fichier est renommé, et un seul ancien fichier est gardé. Ce que votre outil n’a pas lu avant le renommage suivant est perdu.

### OpenTelemetry Collector

Il lit la sortie par défaut, sans `--format flat`. Il vous faut la distribution « contrib », `otelcol-contrib`, car la version ordinaire ne sait pas lire ce type de fichier. Faites écrire la sortie du script dans `/var/lib/centobs/example.jsonl`, puis utilisez cette configuration :

{{opentelemetry-collector.yaml}}

- Créez d’abord le dossier `offsets`, sur un disque conservé. Il contient la position dans les fichiers et les événements en attente.
- Si votre supervision répond 401, 403, 404 ou 500, le Collector jette les événements et continue. Prévoyez une alerte sur les mots `Exporting failed. Dropping data`.
- Il s’agit uniquement de journaux, sans métriques ni traces. Votre outil peut en tirer des métriques, comme la moyenne de `centobs.request.duration`.

La [page OpenTelemetry](https://github.com/jeremygachet/central-observability-connector/blob/main/docs/opentelemetry.md) du dépôt, en anglais, explique chaque ligne.

Pour envoyer les événements à Elasticsearch, utilisez plutôt celle-ci :

{{opentelemetry-collector-elasticsearch.yaml}}

Les événements arrivent dans le data stream `logs-generic.otel-default`. Vérifiez avant de commencer que le compte a le droit d’y écrire : si Elasticsearch refuse chaque événement, ils sont perdus.

### Filebeat

{{filebeat.yaml}}

Créez l’index avant le premier événement, par exemple dans les Dev Tools de Kibana. Sinon, Elasticsearch devine le type des champs. Cet index convient aussi à Logstash, Vector et Fluent Bit.

{{elasticsearch-index.txt}}

### Logstash

{{logstash.conf}}

Réglez `queue.type: persisted` dans `logstash.yml`. Avec la file d’attente par défaut, des événements déjà lus sont perdus si Logstash est tué pendant qu’Elasticsearch ne répond pas.

### Vector

{{vector.yaml}}

La position dans le fichier n’avance qu’une fois les événements reçus par Elasticsearch. Un événement répété apparaît dans les journaux comme une erreur `version_conflict_engine_exception` : il est déjà enregistré, et rien n’est perdu.

### Fluent Bit

{{fluent-bit.yaml}}

Gardez `storage.type: filesystem` et `retry_limit: no_limits`. Sans eux, des événements sont perdus quand la destination s’arrête.

### Grafana Alloy et Loki

{{alloy.conf}}

Loki n’a pas d’identifiant d’événement : un événement répété est enregistré deux fois. Des événements peuvent se perdre dans deux cas :

- Si Alloy est tué pendant que Loki ne répond pas, les événements en cours d’envoi sont perdus.
- Si le collecteur renomme son fichier pendant qu’Alloy est arrêté, ce qu’Alloy n’avait pas lu est perdu.

## Appeler l’adresse de l’extension

L’adresse est `https://example.com/wp-json/central-observability-connector/v1/events`, avec le jeton dans l’en-tête `X-Centobs-Token`. Créez le jeton et collez son empreinte comme dans le [guide](page:observability-guide#relier-votre-supervision), même si vous n’utilisez pas le collecteur ensuite.

- **Protégez le jeton.** Gardez-le dans un fichier lisible par un seul compte, dans une variable d’environnement ou dans le coffre de l’outil. Ne le mettez jamais dans l’adresse, qui finit dans les journaux.
- **Ne suivez pas les redirections,** et ne désactivez jamais la vérification des certificats. Le jeton pourrait partir vers un autre serveur.
- **Les champs ne sont pas contrôlés.** Un site piraté peut envoyer n’importe quoi. Les configurations ci-dessous empêchent un événement de choisir son site, son identifiant ou sa destination.
- **Un seul lecteur par site.** Le nombre d’événements perdus est calculé pour un seul.

Si le site utilise les permaliens simples, l’adresse est `https://example.com/?rest_route=/central-observability-connector/v1/events`, et les paramètres suivent avec `&`.

### Filebeat avec cel

Le meilleur choix sans le collecteur. Il faut Filebeat 9.6 ou plus récent.

{{filebeat-cel.yaml}}

Rangez le jeton dans le coffre de Filebeat avec `filebeat keystore add CENTOBS_TOKEN`. Après une erreur, la même page est redemandée une minute plus tard.

### curl dans un script

Il écrit un fichier que tous les outils ci-dessus savent lire, sauf l’OpenTelemetry Collector. Il faut curl 7.84 ou plus récent, et [jq](https://jqlang.org/).

{{pull.sh}}

- Le fichier `token.header`, lisible par ce seul compte, contient une ligne : `X-Centobs-Token:` suivi du jeton.
- Lancez le script chaque minute avec cron ou un timer systemd, jamais deux fois en même temps.
- Rien ne limite la taille de `events.ndjson` : prévoyez une rotation, par exemple avec logrotate.

### Logstash avec http_poller

Pour les petits sites seulement. Cette entrée ne retient pas sa position : elle relit à chaque fois les 1 000 événements les plus anciens. Elle convient à un site qui enregistre moins de 1 000 événements en trois jours. Au-delà, utilisez le collecteur et la [configuration Logstash](#logstash) ci-dessus.

{{logstash-http-poller.conf}}

Vérifiez que l’adresse de votre site ne redirige pas : lors des tests, Logstash 9.6.0 a envoyé le jeton à la nouvelle adresse, même avec `follow_redirects => false`.

### Écrire votre propre lecteur

| Paramètre | Contenu |
|---|---|
| `after` | Dernière position reçue, 0 la première fois |
| `stream` | Dernière valeur reçue de `X-Centobs-Stream`, vide la première fois |
| `checkpoint` | Dernière valeur reçue de `X-Centobs-Checkpoint`, 0 la première fois |
| `limit` | Événements par page. Le site n’en envoie jamais plus de 1 000 à la fois |

La réponse contient un objet JSON par ligne, sans le nom du site. Ses en-têtes disent comment continuer :

| En-tête | Contenu |
|---|---|
| `X-Centobs-Cursor` | Prochaine valeur de `after` |
| `X-Centobs-Stream` | Nom de la numérotation en cours. Il change quand la table est vidée ou qu’une sauvegarde est restaurée |
| `X-Centobs-Checkpoint` | Date de la dernière ligne, qui révèle une sauvegarde restaurée |
| `X-Centobs-Count` | Nombre d’événements envoyés. Si vous recevez moins de lignes, la réponse a été coupée |
| `X-Centobs-More` | `1` si une autre page attend |

## Les outils qui ne conviennent pas

- **Vector, Telegraf, Fluent Bit, Grafana Alloy et l’OpenTelemetry Collector** ne savent pas suivre les pages de l’adresse. Sauf Telegraf, ils peuvent lire le fichier du collecteur.
- **Telegraf** enregistre des métriques : deux événements avec la même heure et les mêmes étiquettes s’écrasent, même quand il lit le fichier.

Les noms de produits sont des marques de leurs propriétaires. Ce projet n’est ni affilié à ces sociétés, ni approuvé par elles.
