## Installer l’extension

Tout se fait dans l’administration de WordPress, avec un compte administrateur.

1. **Téléchargez l’extension**

   Récupérez [central-observability-connector.zip](https://github.com/jeremygachet/central-observability-connector/releases/latest/download/central-observability-connector.zip), sans le décompresser. Le bouton vert « Code » de GitHub donne le code source, qui est autre chose : ne l’installez pas.
2. **Ajoutez-la à WordPress**

   Ouvrez la page d’ajout du menu Extensions, puis cliquez sur Téléverser une extension. Choisissez le zip, installez l’extension, puis activez-la.
3. **Vérifiez qu’elle enregistre**

   Ouvrez Réglages, puis Observabilité. La ligne « Événements enregistrés » indique combien d’événements attendent.

Pour mettre à jour, faites de même avec le nouveau zip et choisissez de remplacer la version actuelle. Les réglages et les mesures sont conservés.

| Prérequis | Détail |
|---|---|
| WordPress | 6.5 ou plus récent. Le multisite n’est pas pris en charge |
| PHP | 8.1 ou plus récent, en 64 bits |
| Base de données | MySQL ou MariaDB. SQLite n’est pas pris en charge, ni un `wp-content/db.php` qui remplace la classe de base de données, comme HyperDB |
| Connexion | HTTPS |

Si le site n’est pas compatible, l’extension refuse de démarrer et dit pourquoi.

## Relier votre supervision

Le site ne se connecte jamais à votre machine. Un script, le collecteur, lit le site chaque minute et écrit les événements dans un fichier. Il lui faut Python 3.12 ou plus récent, sous Linux ou macOS, et rien d’autre. Suivez ces étapes sur votre machine de supervision.

1. **Récupérez le collecteur**

   ```sh
   git clone https://github.com/jeremygachet/central-observability-connector.git
   cd central-observability-connector
   ```
2. **Créez le jeton**

   ```sh
   python3 collector/collector.py --new-token example.token
   ```

   Le jeton est le secret qui ouvre l’accès aux événements. Il reste dans ce fichier, sur votre machine. La commande affiche son empreinte, qui n’est pas un secret.
3. **Collez l’empreinte dans WordPress**

   Dans Réglages, Observabilité, collez les 64 caractères dans « Empreinte » et enregistrez. « Accès du collecteur » passe à « Autorisé ».
4. **Lancez le collecteur**

   ```sh
   python3 collector/collector.py --url https://example.com --site example.com --token example.token --state example.state --output example.ndjson
   ```

   Remplacez example.com par votre site. Dans WordPress, « Dernier relevé » donne l’heure de la dernière lecture.

Prévoyez une relance automatique du collecteur, par exemple avec systemd ou un conteneur. Il réessaie quand le site ne répond pas et reprend où il en était, mais il s’arrête si le disque est plein.

Pour plusieurs sites, lancez un collecteur par site, chacun avec ses propres fichiers de jeton, d’état et de sortie.

### Options du collecteur

| Option | Par défaut | Rôle |
|---|---|---|
| `--url` | obligatoire | Adresse du site |
| `--site` | obligatoire | Nom ajouté à chaque événement, pour distinguer vos sites |
| `--token` | obligatoire | Fichier qui contient le jeton |
| `--state` | obligatoire | Fichier où le collecteur note jusqu’où il a lu |
| `--output` | sortie standard | Fichier des événements. À 50 Mo, il devient `example.ndjson.1`, qui remplace le précédent |
| `--interval` | 60 | Secondes entre deux lectures. L’attente s’allonge jusqu’à 15 minutes après des échecs |
| `--limit` | 1000 | Événements par page, 5000 au maximum |
| `--bearer` | non | Envoie le jeton dans `Authorization: Bearer`. Certaines extensions de connexion refusent alors la requête |
| `--once` | non | Lit une fois, puis s’arrête |

## Lire les événements avec votre outil

Le collecteur écrit un objet JSON par ligne, un format que lisent la plupart des outils de supervision. Indiquez au vôtre le fichier donné à `--output`.

- **Évitez les doublons.** Identifiez chaque événement par `site` et `event_id` ensemble, jamais par `event_id` seul : un site piraté pourrait sinon écraser les événements d’un autre.
- **Donnez accès au fichier.** Seul le compte qui lance le collecteur peut le lire. Votre outil doit tourner sous le même compte, ou en root.
- **Fixez une limite.** Un site en panne ou piraté peut envoyer jusqu’à 100 000 événements par lecture. Prévoyez un quota ou une alerte dans votre outil.

Pour Elasticsearch, le dépôt propose une [configuration Filebeat](https://github.com/jeremygachet/central-observability-connector/blob/main/docs/elasticsearch.md) à adapter, en anglais. C’est une illustration, que les tests du projet ne couvrent pas.

### Lire l’adresse directement

Un outil capable d’envoyer une requête HTTPS avec un en-tête peut se passer du collecteur. Il doit alors retenir lui-même la position et contrôler ce qu’il reçoit.

```http
GET https://example.com/wp-json/central-observability-connector/v1/events?after=0&limit=1000
X-Centobs-Token: <le contenu de example.token>
```

Si le site utilise les permaliens simples, l’adresse est `https://example.com/?rest_route=/central-observability-connector/v1/events`.

| Paramètre | Contenu |
|---|---|
| `after` | Dernière position reçue, 0 la première fois |
| `stream` | Dernière valeur reçue de `X-Centobs-Stream`, vide la première fois |
| `checkpoint` | Dernière valeur reçue de `X-Centobs-Checkpoint`, 0 la première fois |
| `limit` | Événements par page : 1000 par défaut, 5000 au maximum |

La réponse contient un objet JSON par ligne, sans le champ `site`, que le collecteur ajoute. Ses en-têtes disent comment continuer :

| En-tête | Contenu |
|---|---|
| `X-Centobs-Cursor` | Prochaine valeur de `after` |
| `X-Centobs-Stream` | Nom de la numérotation en cours. Il change quand la table est vidée ou qu’une sauvegarde est restaurée |
| `X-Centobs-Checkpoint` | Date de la dernière ligne, qui révèle une sauvegarde restaurée |
| `X-Centobs-Count` | Nombre d’événements envoyés. Si vous recevez moins de lignes, la réponse a été coupée |
| `X-Centobs-More` | `1` si une autre page attend |

## Ce qui est enregistré

Il y a trois sortes d’événements, nommées dans `event_name`. Le [format des événements](https://github.com/jeremygachet/central-observability-connector/blob/main/docs/event-format.md), en anglais, décrit chaque champ.

| Événement | Quand | Contenu |
|---|---|---|
| `request` | À chaque requête traitée par PHP | Type de page, méthode, code de réponse, durée, requêtes SQL, mémoire. Après une erreur fatale de PHP : son type, sa classe, son fichier et sa ligne. Si une attaque est reconnue : sa catégorie |
| `login_failed` | À chaque connexion ratée | Nombre d’essais, jamais le nom essayé |
| `site_state` | Une fois par heure au plus, pendant une lecture | Versions de WordPress, de PHP et du thème, nombre d’extensions, mises à jour en attente, connexions ratées, tâches planifiées en retard, cache de pages |

Les catégories d’attaque sont `sql_injection`, `code_injection`, `path_traversal`, `xss`, `webshell`, `jndi`, `enumeration` et `scanner`. Une catégorie est un indice, pas une preuve, et rien n’est bloqué.

Le site garde les événements environ trois jours, dans la limite de 50 000 lignes. Si le collecteur s’arrête plus longtemps, `buffer_dropped` estime combien ont été perdus.

### Ce que l’extension ne voit pas

- Les pages servies par un cache, les images et les autres fichiers, qui ne passent pas par PHP. Avec un cache de pages, la plupart des visites manquent.
- Les erreurs survenues avant le chargement de l’extension.
- Les commandes WP-CLI.

## Ce qui n’est jamais enregistré

- L’adresse de la page, ses paramètres, les mots cherchés et la page d’origine.
- L’adresse IP, le navigateur, les cookies, le nom d’utilisateur et l’adresse e-mail.
- Le contenu des formulaires, les jetons et le texte des messages d’erreur.

L’adresse de la page, l’adresse IP et le nom du navigateur sont comparés en mémoire à des attaques connues, puis oubliés.

### Les noms qui peuvent apparaître

- Le nom technique d’un type de contenu, comme `page:book`.
- Le nom du dossier de votre thème et, après une erreur fatale, le fichier de l’extension ou du thème et la classe de l’erreur.
- Le début des routes REST ajoutées par une extension, comme `rest:/shop/v3/{...}`. Si une extension place son chemin sous une route de WordPress, comme `/wp/v2/posts/dupont`, il peut être enregistré en entier.

WordPress propose un texte pour votre politique de confidentialité dans Réglages, Confidentialité, Guide de politique de confidentialité.

## Accès et sécurité

- **Dans WordPress,** seuls les administrateurs voient la page et changent les réglages.
- **Le jeton n’ouvre que la lecture.** Il donne accès aux événements, et à rien d’autre sur le site.
- **Le site ne connaît pas le jeton.** Il n’en garde que l’empreinte SHA-256, qui ne permet pas de le retrouver.
- **Sans le bon jeton ou sans HTTPS,** l’adresse répond par le 404 habituel de WordPress.
- **Le collecteur ne fait pas confiance au site.** Il limite la taille et la durée des réponses, contrôle chaque champ et ne suit pas les redirections.

Pour changer de jeton, créez-en un autre dans un nouveau fichier, collez son empreinte dans WordPress et relancez le collecteur avec ce fichier. Pour fermer l’accès, utilisez le bouton « Couper l’accès ».

Pour signaler une faille, utilisez le [formulaire privé de GitHub](https://github.com/jeremygachet/central-observability-connector/security/advisories/new).

## Réglages

| Où | Réglage | Par défaut | Rôle |
|---|---|---|---|
| Réglages, Observabilité | Reconnaître les attaques connues | Oui | Ajoute la catégorie de l’attaque. Tout se passe sur le site |
| Réglages, Observabilité | Liste d’adresses malveillantes | Non | Compare l’adresse IP des visiteurs à la liste IPsum, que votre serveur télécharge depuis GitHub une fois par jour. Seul le mot `malicious` ou `suspicious` est gardé |
| `wp-config.php` | `CENTOBS_MAX_ROWS` | 50000 | Lignes gardées, 200 000 au maximum. 50 000 lignes occupent environ 13 Mo |

## En cas de problème

### Le collecteur reçoit un 404

Le jeton n’est pas reconnu, ou WordPress ne sait pas que la visite est en HTTPS. Vérifiez d’abord l’empreinte. Si un proxy ou un CDN reçoit le HTTPS et parle au site en HTTP, ajoutez ceci dans `wp-config.php`, avant la ligne qui demande de ne plus rien modifier, seulement si le proxy fixe toujours lui-même cet en-tête :

```php
if ( 'https' === ( $_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '' ) ) {
	$_SERVER['HTTPS'] = 'on';
}
```

### Le collecteur reçoit un 401

Une autre extension ferme l’API REST aux visiteurs anonymes. Autorisez-y la route `/central-observability-connector/v1/events`, qui contrôle elle-même le jeton.

### Des visites manquent

Un cache de pages répond sans doute avant PHP. La ligne « Cache de pages » dans Réglages, Observabilité nomme celui qui a été reconnu.

### Désactiver ou supprimer l’extension

La désactivation vide la table et garde les réglages. La suppression retire la table, les réglages, les tâches planifiées et les fichiers. Les copies présentes dans vos sauvegardes de base de données ne sont pas touchées.

## Prévu dans la version 0.2.0

Ces changements sont en préparation : ils ne sont pas dans la version téléchargeable aujourd’hui.

- **Format OpenTelemetry.** La sortie prendra les noms de la norme OpenTelemetry. Pour l’instant, elle utilise les noms de champs de l’extension.
- **Texte des messages d’erreur,** en option désactivée par défaut. Les adresses e-mail, adresses IP, jetons et textes entre guillemets seront masqués, mais un nom écrit en clair pourrait passer.
- **Plus d’événements de sécurité :** nouveau compte administrateur, connexion d’un administrateur, extension ou thème installé ou modifié.
- **Plus de pannes signalées :** avertissements PHP, e-mails non envoyés, tâches planifiées en échec.
- **Plus de détails sur les lenteurs :** appels vers des services externes et temps passé dans la base de données.

Le contenu des formulaires, les adresses IP, les noms d’utilisateurs et les adresses complètes des pages resteront exclus.
