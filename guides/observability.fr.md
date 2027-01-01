## Installer l’extension

Tout se fait dans l’administration de WordPress, avec un compte administrateur.

1. **Téléchargez l’extension**

   Récupérez [central-observability-connector.zip](https://github.com/jeremygachet/central-observability-connector/releases/latest/download/central-observability-connector.zip), sans le décompresser. Le bouton vert « Code » de GitHub donne le code source, qui est autre chose : ne l’installez pas.
2. **Ajoutez-la à WordPress**

   Ouvrez la page d’ajout du menu Extensions, puis cliquez sur Téléverser une extension. Choisissez le zip, installez l’extension, puis activez-la.
3. **Vérifiez qu’elle enregistre**

   Ouvrez Réglages, puis Observabilité. La ligne « Événements enregistrés » indique combien d’événements attendent.

Pour mettre à jour, faites de même avec le nouveau zip et choisissez de remplacer la version actuelle. Les réglages et les mesures sont conservés, et une mise à jour n’active jamais une option. Si vous utilisez le collecteur, [mettez-le à jour en premier](#mettre-à-jour).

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
   python3 collector/collector.py --url https://example.com --site example.com --token example.token --state example.state --output example.jsonl
   ```

   Remplacez example.com par votre site. Dans WordPress, « Dernier relevé » donne l’heure de la dernière lecture.
5. **Faites lire le fichier par votre outil**

   La sortie suit la norme [OpenTelemetry](https://opentelemetry.io/). Pour un outil qui ne la lit pas, comme Logstash ou Filebeat, ajoutez `--format flat` à la commande. La page [Logstash et autres outils](page:observability-tools) donne une configuration pour chacun.

Prévoyez une relance automatique du collecteur, par exemple avec systemd ou un conteneur. Il réessaie quand le site ne répond pas et reprend où il en était, mais il s’arrête si le disque est plein.

Pour plusieurs sites, lancez un collecteur par site, chacun avec ses propres fichiers de jeton, d’état et de sortie.

Un site en panne ou piraté peut envoyer jusqu’à 100 000 événements par lecture. Prévoyez un quota ou une alerte dans votre outil de supervision.

### Options du collecteur

| Option | Par défaut | Rôle |
|---|---|---|
| `--url` | obligatoire | Adresse du site |
| `--site` | obligatoire | Nom ajouté à chaque événement, pour distinguer vos sites |
| `--token` | obligatoire | Fichier qui contient le jeton |
| `--state` | obligatoire | Fichier où le collecteur note jusqu’où il a lu |
| `--output` | sortie standard | Fichier des événements. À 50 Mo, il devient `example.jsonl.1`, qui remplace le précédent |
| `--format` | `otlp` | `otlp` pour le format OpenTelemetry, `flat` pour un objet JSON simple par événement |
| `--interval` | 60 | Secondes entre deux lectures. L’attente s’allonge jusqu’à 15 minutes après des échecs |
| `--limit` | 1000 | Événements demandés par page. Le site en envoie 1 000 au maximum à la fois |
| `--bearer` | non | Envoie le jeton dans `Authorization: Bearer`. Certaines extensions de connexion refusent alors la requête |
| `--once` | non | Lit une fois, puis s’arrête |

## Mettre à jour

Mettez à jour le collecteur, puis l’extension. Un ancien collecteur ne connaît pas les nouveaux événements et les jette. L’inverse est sans risque : un nouveau collecteur comprend une ancienne extension.

De la version 0.1.0 à la 0.2.0 :

1. **Arrêtez le collecteur et remplacez-le**

   Lancez `git pull` dans son dossier, ou remplacez `collector.py`.
2. **Choisissez le format de sortie**

   La sortie est maintenant au format OpenTelemetry. Pour ne rien changer dans votre supervision, ajoutez `--format flat` à la commande. Pour utiliser OpenTelemetry, donnez un nouveau nom de fichier à `--output`. Dans les deux cas, gardez le même `--state` : rien n’est perdu ni répété.
3. **Lancez le collecteur, puis mettez à jour l’extension**

   Le collecteur refuse de mélanger les deux formats dans un fichier, et le dit.

## Ce qui est enregistré

Il y a cinq sortes d’événements. Le [format des événements](https://github.com/jeremygachet/central-observability-connector/blob/main/docs/event-format.md), en anglais, décrit chaque champ, avec son nom dans les deux formats de sortie.

| Événement | Quand | Contenu |
|---|---|---|
| `request` | À chaque requête traitée par PHP | Type de page, méthode, code de réponse, durée, requêtes SQL, mémoire, et les détails ci-dessous |
| `login_failed` | À chaque connexion ratée | Nombre d’essais, jamais le nom essayé |
| `site_change` | Quand le site change | Extension ou thème installé, mis à jour, activé, désactivé ou supprimé, WordPress mis à jour, éditeur de fichiers utilisé, nouvel administrateur. Jamais qui l’a fait |
| `site_state` | Une fois par heure au plus, pendant une lecture | Versions, nom du thème, nombre d’extensions et d’administrateurs, mises à jour en attente, connexions ratées, tâches planifiées en retard, cache de pages |
| `admin_login` | À chaque connexion d’un administrateur, si vous activez l’option | Date et heure, sans le nom |

Une requête précise aussi, quand il y a quelque chose à dire :

- **Les pannes :** erreurs fatales de PHP, avec leur type, leur fichier, leur ligne et les fichiers qui y ont mené, tâches planifiées en échec, et nombre d’e-mails que WordPress n’a pas pu envoyer.
- **Les lenteurs :** appels vers d’autres serveurs, avec leur nombre, leur durée et le nombre d’échecs. Le nom du serveur est donné quand un appel échoue ou dure une seconde ou plus.
- **La sécurité :** catégorie d’une attaque reconnue. C’est un indice, pas une preuve, et rien n’est bloqué.

Le site garde les événements environ trois jours, dans la limite de 50 000 lignes. Si le collecteur s’arrête plus longtemps, `buffer_dropped` estime combien ont été perdus.

### Ce que l’extension ne voit pas

- Les pages servies par un cache, les images et les autres fichiers, qui ne passent pas par PHP. Avec un cache de pages, la plupart des visites manquent.
- Les changements faits sans WordPress, par FTP ou directement dans la base. Qui contrôle le site peut aussi désactiver l’extension : prévoyez une alerte quand plus aucun événement n’arrive.
- Les appels à d’autres serveurs faits directement avec cURL, et les e-mails perdus après leur remise par WordPress.
- Les erreurs survenues avant le chargement de l’extension, et les commandes WP-CLI, sauf les changements qu’elles font sur le site.

## Ce qui reste exclu

Ceci n’est jamais enregistré, quelles que soient les options :

- L’adresse de la page, ses paramètres, les mots cherchés et la page d’origine.
- L’adresse IP, le navigateur, les cookies, le nom d’utilisateur et l’adresse e-mail, en tant que champs d’un événement.
- Le contenu des formulaires et les jetons.

L’adresse de la page et le nom du navigateur sont comparés en mémoire à des attaques connues, puis oubliés. L’adresse IP n’est comparée qu’à la liste d’adresses malveillantes, si vous l’activez.

Le texte des messages d’erreur n’est pas enregistré non plus, sauf si vous activez [son option](#texte-des-messages-derreur). Ce texte peut contenir des données personnelles.

### Ce qui peut encore concerner une personne

Par défaut, aucun champ n’est prévu pour une donnée personnelle. Deux choses peuvent encore dire quelque chose d’une personne :

- La date de chaque visite dans l’administration et de chaque changement, quand une seule personne gère le site.
- Un nom technique qui contient le nom d’une personne.

Ces noms techniques peuvent apparaître :

- Le type de contenu, comme `page:book`, et le nom des dossiers de vos extensions et de vos thèmes.
- Après une erreur, le fichier de l’extension ou du thème et la classe de l’erreur.
- Le nom d’une tâche planifiée en échec, et celui d’un serveur que votre site appelle.
- Le début des routes REST ajoutées par une extension, comme `rest:/shop/v3/{...}`. Si une extension place son chemin sous une route de WordPress, comme `/wp/v2/posts/dupont`, il peut être enregistré en entier.

WordPress propose un texte pour votre politique de confidentialité dans Réglages, Confidentialité, Guide de politique.

## Accès et sécurité

- **Dans WordPress,** seuls les administrateurs voient la page et changent les réglages.
- **Le jeton n’ouvre que la lecture.** Il donne accès aux événements, et à rien d’autre sur le site.
- **Le site ne connaît pas le jeton.** Il n’en garde que l’empreinte SHA-256, qui ne permet pas de le retrouver.
- **Sans le bon jeton ou sans HTTPS,** l’adresse répond par le 404 habituel de WordPress.
- **Le collecteur ne fait pas confiance au site.** Il limite la taille et la durée des réponses, contrôle chaque champ et ne suit pas les redirections.

Pour changer de jeton, créez-en un autre dans un nouveau fichier, collez son empreinte dans WordPress et relancez le collecteur avec ce fichier. Pour fermer l’accès, utilisez le bouton « Couper l’accès ».

Pour signaler une faille, utilisez le [formulaire privé de GitHub](https://github.com/jeremygachet/central-observability-connector/security/advisories/new).

## Options

Elles se trouvent dans Réglages, Observabilité.

| Option | Au départ | À savoir |
|---|---|---|
| Reconnaître les attaques connues | Activée | Ajoute la catégorie de l’attaque. Tout se passe sur le site |
| Liste d’adresses malveillantes | Désactivée | Compare l’adresse IP des visiteurs à la liste IPsum, que votre serveur télécharge depuis GitHub une fois par jour. Seul le mot `malicious` ou `suspicious` est gardé |
| Compter les avertissements PHP | Désactivée | Ajoute le nombre d’avertissements de chaque requête, avec le fichier et la ligne du premier. Ne compte rien si une autre extension gère déjà les erreurs de PHP |
| Enregistrer le texte des messages d’erreur | Désactivée | Peut contenir des données personnelles, voir ci-dessous |
| Enregistrer les connexions des administrateurs | Désactivée | S’il n’y a qu’un administrateur, montre quand cette personne travaille |

Le nombre de lignes gardées se règle dans `wp-config.php` avec `CENTOBS_MAX_ROWS` : 50 000 par défaut, soit environ 13 Mo, et 200 000 au maximum.

### Texte des messages d’erreur

Cette option garde jusqu’à 300 caractères du texte des erreurs fatales, du premier e-mail en échec et, si vous les comptez, du premier avertissement.

Avant d’enregistrer un message, l’extension masque les adresses e-mail et IP, les liens, les chemins de fichiers, le texte entre guillemets, les longs codes, les nombres de quatre chiffres ou plus et ce que le visiteur a envoyé. Le collecteur retire ensuite un message qui contient encore une adresse e-mail, un lien ou une adresse IPv4.

**Ce n’est pas une garantie.** Un nom lu dans votre base peut passer, comme dans « Client Dupont introuvable ». N’activez cette option que si votre politique de confidentialité le permet.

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
