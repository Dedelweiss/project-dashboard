---
type: Technique
maj: 2026-12-14
---
# Dashboard projets

> Un mini-dashboard local pour voir tous vos projets au même endroit, les lancer et les arrêter, et suivre leur stade, leur état git et leur version en ligne.

## En bref

| | |
|---|---|
| **Stade** | mvp |
| **Stack** | Node.js 18+ sans dépendance, HTML/CSS et modules JavaScript natifs (sans outil de construction) |
| **Plateformes** | Web local (navigateur), serveur sous macOS, Linux et Windows |
| **En ligne** | — (appli locale, sur http://localhost:4321) |
| **Présentation** | [PRESENTATION.md](PRESENTATION.md) |

## Démarrer

### Prérequis
- Node.js 18 ou plus (`engines` de `package.json`).
- Node 22 ou plus et un Chrome, Chromium, Brave ou Edge installé, pour les aperçus et l'export PDF (facultatif).
- Git, pour l'état des projets.

### Installation
Pour l'installer sur un autre ordinateur (Windows, macOS ou Linux) : [Installer le dashboard chez soi](docs/install.md).

Aucune dépendance : pas besoin de `npm install`.

```bash
cd project-dashboard
```

Au premier lancement, le fichier `dashboard.config.json` est créé à partir de `dashboard.config.example.json`. Adaptez-le (voir [Configuration](#configuration)).

### Lancer
```bash
npm start        # ou : node server.js ; puis ouvrir http://localhost:4321
```

Si le dashboard tourne déjà, un second `npm start` s'arrête proprement au lieu de planter.

## Utilisation

1. Indiquez dans `dashboard.config.json` les dossiers où sont vos projets (`roots`).
2. Ajoutez un `project.yaml` dans chaque projet (nom, stade, commande `start`, `port`, adresse `online`, étapes `next`). Le fichier `project.example.yaml` est un modèle commenté.
3. Ouvrez http://localhost:4321. La page a deux vues, choisies dans l'en-tête, et deux pages, **Journal** et **Avant / après**, s'ouvrent depuis les liens du même nom (la dernière est mémorisée ; `/#aujourdhui` et `/#tous` ouvrent l'une ou l'autre directement) :
   - **Aujourd'hui** : la date, « Reprendre là où j'en étais » (classé par dernier vrai travail : les commits `Docs:` et les modifications de `.md`, `project.yaml` et `docs/` ne comptent pas ; un seul bouton plein, « Reprendre avec Claude », touche `c` deux fois), « Activité des 12 dernières semaines » (une crête par projet d'après les commits, flèches haut/bas entre les noms), les autres projets par stade et « À mettre à l'abri » ;
   - **Tous les projets** : un tableau (projet, stade, 12 semaines, dernier commit, non sauvegardé, suite prévue, actions) ; le menu ⋯ de chaque ligne donne Claude, Note, Fiche et docs, Logs, Catégorie, Réglages, déploiement, Éditeur et Repo. Sous 720 px, chaque projet est une ligne empilée. Les statistiques sont repliées sous « Statistiques » ; dans « Langages », un clic sur un langage déplie les projets qui l'utilisent (part et lignes).
4. **Journal** (`/journal.html`) : les nouveautés des 60 derniers jours, jour par jour, lues dans git : commits par projet, docs créées ou modifiées, changements de `stage:` dans `project.yaml`, nouveaux projets (`HANDOFF.md` et `REVUE.md` exclus). Un filtre par projet et « Billets seulement » ; les nouveautés depuis votre dernière visite sont marquées « nouveau » (mémorisé dans le navigateur, clé `journalSeen`). Sur « Aujourd'hui », le bloc « Quoi de neuf » reprend les 5 dernières (une ligne par projet et par jour : titre du billet du jour, sinon résumé des commits, suivi de « (et N autres) »), et un compteur s'affiche à côté de « Journal » dans l'en-tête.
5. **Avant / après** (`/before-after.html`) : les captures des passes de design de chaque projet, lues dans `docs/before-after/<AAAA-MM-JJ>-<sujet>/{before,after}/`. Les images de même nom sont appariées (bureau avant téléphone) et le titre vient du `notes.md` de la passe (sa première ligne `# …`). Deux modes, dont le choix est gardé dans le navigateur (clé `ba-mode`) : **curseur** (glisser, ou flèches du clavier ; le curseur reste collé en haut au défilement) ou **côte à côte** ; les notes se déplient sous chaque passe.
6. **Formations** (`/learning.html`) : les cours et certifications suivis, en registre par catégorie, une ligne par formation, étapes dépliables. Trois formes : carré plein = certification avec examen, carré creux = badge de fin de cours, point = cours sans badge. L'orange marque seulement le bloc « Ensuite » (la formation travaillée le plus récemment). Clavier : `j`/`k` changent de formation, Entrée déplie, `x` coche l'étape suivante, `o` ouvre le cours. Une formation obtenue (date, lien Credly) passe dans la liste « Obtenu », présentée en diplômes, avec une récompense en plein écran. Données dans `learning.json` (personnel, hors git, créé depuis `learning.example.json`), lu aussi par Jarvis. Champs : `kind` (`certification`, `badge`, `credential`, `course`), `category`, étapes, dates faites, obtention. Écritures par `GET /api/learning` et `POST /api/learning/{step,add-step,obtained}` avec l'en-tête `X-Dashboard`.
7. **Billets** : un projet qui a un `docs/journal.md` (sections `## AAAA-MM-JJ Titre`, modèle `templates/journal.template.md`) voit ses billets passer en tête de leur journée.

Le détail de chaque fonction est dans le [guide d'utilisation](docs/guide.md) :

- [Indiquer où sont vos projets](docs/guide.md#indiquer-où-sont-vos-projets) et [ajouter un `project.yaml`](docs/guide.md#ajouter-un-projectyaml-dans-chaque-projet) ;
- les deux vues, statistiques, ce qui est automatique, dernier déploiement (Netlify, Vercel), aperçus ;
- arrêter un projet, projets archivés, ports, démarrage automatique ;
- catégories, docs et fiches projet, ouvrir Claude Code, palette ⌘K ;
- sauvegarde et guide de sauvegarde, notes de reprise, « Reprendre là où j'en étais » ;
- groupes, tout arrêter, notifications, raccourcis clavier, panne du dashboard.

### Bon à savoir
- Une nouvelle page HTML doit être ajoutée à la liste blanche `STATIC` de `src/http.js`, sinon elle répond 404.
- La palette ⌘K : Entrée ouvre, ⌥↵ Claude, ⌃↵ lancer, ⇧↵ en ligne, ⌘↵ note. Docs et Journal ont le même bouton de thème et les touches `a`/`t`.
- Quand vous arrêtez le dashboard (Ctrl+C), il arrête aussi les projets qu'il a lancés.
- Les logs affichent les 400 dernières lignes de sortie de chaque projet lancé depuis le dashboard.

## Architecture

Un serveur Node.js sans dépendance lit la configuration, cherche les `project.yaml` dans les dossiers indiqués, interroge git, les ports, les sites en ligne et les API Netlify et Vercel, puis sert une page en modules JavaScript natifs. Pas d'outil de construction : tout est servi tel quel.

```
server.js          point d'entrée (config, démarrage du serveur HTTP)
src/               un module par sujet : config, manifest (lecture de project.yaml), discovery, git, stack,
                   stats, online, journal (nouveautés lues dans git), journal-posts (billets de docs/journal.md) et journal-routes (`GET /api/journal`), before-after (passes de design, `GET /api/before-after`), learning et learning-routes (formations, `/api/learning`), processes, ports, notes, chrome et previews (aperçus), deploys, netlify
                   et vercel (dernier déploiement), selfcheck, health-routes et broken-page (auto-contrôle
                   et redémarrage), group-routes (groupes, tout arrêter), notify (notification système),
                   http et routes (API)
public/index.html  structure de la page ; styles rangés par sujet (styles.css la base, controls.css, today.css,
                   widgets.css, overview.css, dialogs.css, docs.css, journal.css, before-after.css) ; journal.html est la page Journal, before-after.html la page Avant / après, learning.html la page Formations (learning.css, learning-diploma.css)
public/js/         modules JavaScript natifs, un par écran ou responsabilité (main.js est l'entrée ;
                   boot.js applique la vue et le thème avant le premier affichage, page-header.js est l'en-tête commun de Docs, Journal et Avant / après ; before-after-page.js et before-after-compare.js font la page Avant / après ; learning-page.js (état, enregistrement), learning-model.js (calculs), learning-overview.js, learning-view.js, learning-diploma.js et learning-keys.js font la page Formations ;
                   paint.js ne redessine une vue que si son HTML change et garde le focus clavier)
public/vendor/     marked, DOMPurify, Mermaid et les polices (fonts/) embarqués (voir public/vendor/README.md)
tools/agent.js     démarrage automatique (launchd sous macOS, systemd sous Linux)
test/              tests automatiques (node --test)
templates/         modèles de docs communs à tous les projets
```

### Sécurité
Le serveur n'écoute que sur `127.0.0.1`. Il refuse les requêtes qui n'arrivent pas par `localhost`, et les actions de lancement exigent un en-tête qu'un site tiers ne peut pas envoyer. Il n'exécute que les commandes écrites dans vos propres `project.yaml`. Les jetons Netlify et Vercel ne quittent jamais le serveur local.

## Configuration

| Variable / fichier | Rôle | Obligatoire |
|---|---|---|
| `dashboard.config.json` | Configuration personnelle (non versionnée), créée depuis `dashboard.config.example.json` : `port`, `roots`, `scanDepth`, `editorScheme`, `groups`, `projects`, `tokens`, `vercelTeam`, `chromePath`, `previews`. Détail dans le [guide](docs/guide.md#indiquer-où-sont-vos-projets). | oui (créé seul) |
| `project.yaml` | Fiche de chaque projet suivi (modèle : `project.example.yaml`). | non |
| `learning.json` | Formations suivies (non versionné, modèle : `learning.example.json`) ; page Formations, lu aussi par Jarvis. | non |
| `categories.json` | Catégories choisies dans le tableau (non versionné, créé par le dashboard). | non |
| `DASHBOARD_CONFIG` | Chemin d'un autre fichier de configuration. | non |
| `NETLIFY_AUTH_TOKEN` | Jeton Netlify, si `tokens.netlify` est absent de la config. Le démarrage automatique ne le voit pas. | non |
| `VERCEL_TOKEN` | Jeton Vercel, si `tokens.vercel` est absent de la config. Le démarrage automatique ne le voit pas. | non |

Le fichier de config est relu à chaque rafraîchissement : pas besoin de redémarrer.

## Tests et qualité
```bash
npm test         # node --test test/*.test.js
```
Tests unitaires sans dépendance (`node --test`) : catégories, déploiements, docs, reprise, git, groupes, écriture de `project.yaml`, état en ligne, auto-contrôle, synchronisation, terminal, commandes de sauvegarde, projets non suivis, langages par projet, journal (git, billets, regroupement par jour), avant/après (appariement des images, titre des notes), formations (avancement, prochaine étape, catégories, totaux, liste obtenue). 87 tests.

## Déploiement
Pas de déploiement en ligne : appli locale uniquement.

### Démarrage automatique
```bash
npm run agent:install     # démarre le dashboard à chaque ouverture de session (macOS : launchd, Linux : systemd)
npm run agent:status      # état
npm run agent:uninstall   # désactive (et arrête le dashboard)
```

Détails (PATH, logs, accès à `~/Documents` sous macOS) dans le [guide](docs/guide.md#démarrage-automatique).

### Autres façons de le lancer au démarrage
- **macOS / Linux** : ajoutez un alias `alias projets="cd ~/chemin/project-dashboard && npm start"`, ou utilisez `pm2 start server.js --name dashboard`.
- **Windows** : créez un raccourci vers `npm start` dans le dossier de démarrage (`shell:startup`).

## Documentation
| Document | Contenu |
|---|---|
| [PRESENTATION.md](PRESENTATION.md) | Le projet en une page : problème, public, fonctions, état. |
| [docs/guide.md](docs/guide.md) | Guide d'utilisation détaillé : configuration, `project.yaml`, chaque fonction du dashboard. |
| [docs/install.md](docs/install.md) | Installer le dashboard sur un autre ordinateur : Windows, macOS ou Linux, démarrage automatique, ce qui marche selon le système. |
| [docs/cahier-des-charges.md](docs/cahier-des-charges.md) | Cahier des charges : utilisateurs, fonctions et leur état, règles métier, contraintes. |
| [docs/design.md](docs/design.md) | Design : couleurs, polices, écrans et règles d'interface relevés dans le CSS. |
| [docs/feuille-de-route.md](docs/feuille-de-route.md) | Feuille de route : jalons, prochaines étapes, décisions prises. |
| [docs/journal.md](docs/journal.md) | Journal : les nouveautés du dashboard, une section par date. |
| [docs/marketing.md](docs/marketing.md) | Marketing : public, message, canaux, alternatives. |
| [templates/](templates/) | Modèles de docs communs à tous les projets. |
| [public/vendor/README.md](public/vendor/README.md) | Bibliothèques embarquées : versions, sources, licences et empreintes. |

## Licence

MIT : voir [LICENSE](LICENSE). Libre d'utiliser, de modifier et de redistribuer, en gardant la mention de copyright.
