---
type: Technique
maj: 2026-12-09
---
# Guide d'utilisation du dashboard

> Le détail de chaque fonction du dashboard (vues, configuration, fiches `project.yaml`, statistiques, déploiements, aperçus, docs, sauvegarde) pour qui l'utilise au quotidien.

Pour installer et lancer le dashboard, voir le [README](../README.md).

## Les deux vues

Un en-tête commun à la page principale et à la page Docs donne : **Aujourd'hui**, **Tous les projets**, **Docs**, « Aller à un projet ⌘K », le bouton pour rescanner et le thème. La vue choisie est mémorisée ; `/#aujourdhui` et `/#tous` ouvrent l'une ou l'autre directement.

### Aujourd'hui
- **La date et une phrase de résumé.**
- **Reprendre là où j'en étais** : les projets touchés récemment. Un seul bouton plein, « Reprendre avec Claude », sur le premier projet ; les autres actions (ouvrir, lancer, note, menu ⋯) sont secondaires. « Arrêter » reste dans la rangée, un peu écarté des boutons d'ouverture, et le message qui suit propose « Projet arrêté. Relancer ». Les étapes prévues se déplient sous « N autres étapes ».
- **Activité des 12 dernières semaines** (en haut de la page ; au téléphone, sous « Reprendre ») : une crête par projet, tracée d'après ses commits. Les noms se parcourent avec les flèches haut et bas (un seul arrêt de tabulation). Les crêtes orange sont les projets lancés, celles en couleur de texte (avec un petit cercle après le nom) les sites en ligne. Le résumé à droite suit la souris ; un clic le garde sur un projet ; sinon il montre le premier projet à reprendre.
- **À côté** : les autres projets, rangés par stade, et le bloc « À mettre à l'abri », qui ouvre le [guide de sauvegarde](#guide-de-sauvegarde).

### Tous les projets
Un tableau, une ligne par projet. Colonnes : projet, stade, 12 semaines, dernier commit (le plus récent qui n'est pas une passe `Docs:`), non sauvegardé, suite prévue, actions. Les chiffres tiennent sur une ligne, en mono. Le menu **⋯** de chaque ligne contient : Claude, Note, Fiche et docs, Logs, Catégorie, Réglages, déploiement, Éditeur et Repo. Les graphiques (activité, langages, stacks) sont repliés sous « Statistiques ».

Note, logs, réglages et catégorie s'ouvrent sur la page principale par `/?p=<id>&open=note|logs|sheet|category` : c'est ce qu'utilise la fiche projet.

## Avant / après

La page `/before-after.html` (lien « Avant / après » de l'en-tête) montre les captures des passes de design de tous vos projets suivis.

- Rangez les captures d'une passe dans `docs/before-after/<AAAA-MM-JJ>-<sujet>/before/` et `after/`, avec les mêmes noms de fichiers des deux côtés (PNG, JPEG ou WebP). Une passe sans image commune n'apparaît pas.
- Un `notes.md` facultatif dans le dossier de la passe : sa première ligne `# Titre` devient le titre affiché, le texte se déplie sous les images. Sans notes, le titre est le sujet du dossier.
- Les images sont rangées bureau d'abord, puis téléphone (noms contenant `phone`, `mobile` ou `390`).
- Deux modes : **curseur** (glisser, ou flèches du clavier sur le réglage ; le réglage reste collé en haut pendant le défilement) et **côte à côte**. Le dernier choix est gardé dans le navigateur.
- Un filtre par projet est proposé quand plusieurs projets ont des passes.

## Indiquer où sont vos projets

Le fichier `dashboard.config.json` ressemble à ceci :

```json
{
  "port": 4321,
  "roots": ["~/dev", "~/perso"],
  "scanDepth": 2,
  "editorScheme": "vscode",
  "projects": [
    { "name": "Portfolio", "stage": "en ligne", "online": "https://mon-portfolio.vercel.app" }
  ]
}
```

| Champ | Rôle |
|---|---|
| `roots` | Dossiers scannés à la recherche de fichiers `project.yaml`. |
| `scanDepth` | Profondeur du scan. Avec `2`, `~/dev/client/projet` est trouvé. |
| `editorScheme` | Éditeur ouvert par le bouton « Éditeur » : `vscode`, `cursor` ou `windsurf`. |
| `groups` | Groupes de lancement : `{ "Soirée dev": ["Prospection locale", "Raccord"] }`. Chaque groupe apparaît dans le menu « Groupes » au-dessus de la liste et démarre ses projets d'un clic. |
| `projects` | Projets sans dossier local (en ligne uniquement), ou situés hors des `roots`. Ils acceptent les mêmes champs que `project.yaml`, plus `dir` si besoin. |

Le fichier de config est relu à chaque rafraîchissement : vous n'avez pas besoin de redémarrer.

## Ajouter un `project.yaml` dans chaque projet

```yaml
name: Fonte
description: Jeu idle sur la fonte de la banquise
stage: prototype        # idée | prototype | mvp | en ligne | en pause | archivé
tags: [jeu, web]
start: npm run dev
port: 5173
online: https://fonte.vercel.app
# backup: local        # projet volontairement sans dépôt distant : plus d'alerte « Aucun remote »
next:
  - Équilibrer la courbe 1950-2000
  - Écran de fin
```

Seul `name` est utile, et même lui est facultatif : sans `name`, c'est le nom du dossier qui est affiché. Tout le reste est optionnel :

- **sans `start`**, il n'y a pas de bouton Lancer ;
- **sans `port`**, le dashboard ne peut pas savoir si un projet lancé ailleurs tourne ;
- **sans `online`**, le projet n'affiche pas de statut en ligne.

Le fichier `project.example.yaml` est un modèle commenté.

Le dashboard lit un **YAML simple**, sans dépendance externe. Il comprend `clé: valeur`, les listes `[a, b]` ou en tirets `- item`, les chaînes entre guillemets et les commentaires `#`. Les objets imbriqués et les textes multilignes (`|`, `>`) ne sont pas pris en charge, mais ce format n'en a pas besoin. En cas d'erreur, la ligne du projet affiche la ligne en cause.

> **Conseil.** Commitez `project.yaml` avec le projet et mettez à jour `stage` et `next` dans le même commit que le travail. C'est ce qui évite au dashboard de mentir. Gardez `next` à deux ou trois lignes.

## Statistiques (automatiques)

Dans la vue « Tous les projets », la section repliée « Statistiques » affiche :
- **6 indicateurs** :
  - projets actifs cette semaine (datés par le dernier vrai travail, sans les commits `Docs:` ni les fichiers de doc) ;
  - commits sur 30 jours ;
  - projets **dormants** (stade idée, prototype ou MVP sans commit depuis 30 jours) ;
  - projets **à sauvegarder** (voir [Sauvegarde](#sauvegarde)) ;
  - projets **à vérifier** : site introuvable ou injoignable, dernier déploiement en échec, stade « en ligne » sans adresse, ou dernier commit poussé mais pas encore déployé (plus récent de 15 min que le dernier déploiement en production, sur la même branche) ;
  - lignes de code.

  Un clic sur « Actifs », « Dormants », « À sauvegarder » ou « À vérifier » n'affiche que ces projets ; un second clic, ou le ✕ de la pastille, réaffiche tout.
- **L'activité** : commits par semaine sur 12 semaines, tous projets confondus. Au survol, on voit quels projets ont avancé.
- **Les langages** : répartition en lignes de code, avec la même couleur pour un langage partout, et le nombre de projets qui l'utilisent. Un clic sur un langage déplie ses projets, du plus gros au plus petit, avec la part du langage dans le code du projet (%) et son nombre de lignes. La ligne « Autre » précise les petits langages de chaque projet (Shell, Swift…). Les langages dépliés restent ouverts à chaque rafraîchissement automatique de la page.
- **Les stacks** : chaque techno avec son nombre de projets. Un clic filtre les projets.

Sur chaque projet : stack, mini-graphique des 12 dernières semaines, commits sur 30 jours et un indicateur d'activité (**Actif** < 7 j, **Ralenti** < 30 j, **Dormant** au-delà), compté depuis le dernier vrai travail : les commits `Docs:` et les modifications de `.md`, `project.yaml` et `docs/` ne comptent pas. Les projets en pause ou abandonnés n'ont pas d'indicateur. Le tableau est triable (par exemple par dernier commit).

Comment c'est calculé :
- **Stack** : lue dans `package.json` (Next, React, Expo, Phaser, Supabase, Tailwind…), et via la présence de `Cargo.toml`, `build.sbt`, `pubspec.yaml`, `requirements.txt`, `Dockerfile`, `vercel.json`, etc. Le dashboard regarde la racine du projet et ses sous-dossiers directs, donc un `frontend/` + `backend/` est couvert. Le champ `stack:` du `project.yaml` permet d'ajouter ce qui ne se détecte pas.
- **Langages** : lignes des fichiers de code suivis par git (ou non ignorés). Les lockfiles, fichiers minifiés et `.d.ts` sont exclus.
- **Cache** : les stats sont recalculées après un nouveau commit ou une modification, et au plus tard toutes les 10 minutes.

> Les lignes de code donnent une idée de la taille, pas de la valeur. L'indicateur le plus utile au quotidien, c'est « dormants ».

## Ce qui est automatique

- **Git** : branche, date et message du dernier commit, nombre de fichiers modifiés, lien vers le repo (déduit du remote `origin`).
- **En ligne** : l'URL `online` est vérifiée toutes les minutes. Un code de réponse inférieur à 500 compte comme « en ligne », y compris un 401 dû à la protection Vercel.
- **Local** : le port est testé toutes les 2 secondes. Un projet lancé depuis votre terminal est donc détecté aussi.
- **Tri** : les projets sont classés du plus récemment actif au moins actif, d'après le dernier vrai travail (hors passes `Docs:`). Une passe de doc faite sur tous les projets à la fois ne les fait donc pas tous remonter.

## Dernier déploiement (Netlify, Vercel)

Le menu ⋯ et la ligne du projet donnent l'état du dernier déploiement **en production** : déployé (avec la date), en cours, échec (avec le message d'erreur) ou annulé. L'entrée « déploiement » du menu ⋯ ouvre la page du déploiement chez l'hébergeur.

L'hébergeur est déduit tout seul quand c'est possible :

- l'URL `online` se termine par `.netlify.app` ou `.vercel.app` ;
- ou le projet a été relié avec `vercel link` (fichier `.vercel/project.json`).

Sinon, par exemple avec un nom de domaine personnalisé, indiquez-le dans `project.yaml` :

```yaml
netlify: mon-site        # nom du site Netlify (ou son ID)
vercel: mon-projet       # nom du projet Vercel (ou son ID)
```

Il faut un **jeton d'accès** par hébergeur, dans `dashboard.config.json` (ce fichier n'est pas versionné) :

```json
"tokens": { "netlify": "nfp_…", "vercel": "…" },
"vercelTeam": "team_…"
```

- Netlify : User settings › Applications › Personal access tokens.
- Vercel : Account settings › Tokens. `vercelTeam` n'est utile que pour les projets d'une équipe.
- À défaut, les variables d'environnement `NETLIFY_AUTH_TOKEN` et `VERCEL_TOKEN` sont lues. Attention : le démarrage automatique ne les voit pas.

Les jetons ne quittent jamais le serveur local : ils servent uniquement aux appels vers `api.netlify.com` et `api.vercel.com`. L'état est rafraîchi toutes les minutes, et toutes les 10 secondes pendant une construction. Sans jeton, le projet affiche « jeton manquant ».

## Aperçus

Chaque projet a une capture d'écran, visible dans la fenêtre d'aperçu (les cartes avec aperçu n'existent plus), faite avec le Chrome (ou Chromium, Brave, Edge) déjà installé. Il faut Node 22 ou plus.
- **Capture automatique** : 5 secondes après le démarrage d'un projet en local (elle est refaite au plus toutes les 6 heures), ou une fois depuis l'URL `online` si le projet ne tourne pas.
- **Format** : les apps Expo, React Native ou Flutter sont capturées en format téléphone.
- **Cache** : les captures sont gardées dans `.previews/`. On voit donc à quoi ressemble un projet sans le lancer.
- **Agrandir ou recapturer** : clic sur la vignette, puis « Recapturer ».
- **Désactiver pour un projet** (API sans interface, par exemple) : `preview: false`.
- **Utiliser votre propre image** : `preview: docs/capture.png`, avec un chemin relatif au projet.
- **Navigateur introuvable** : renseignez `"chromePath"` dans `dashboard.config.json`. `"previews": false` coupe les aperçus partout.

Les liens d'artifact claude.ai ne sont pas capturés : ils demandent une connexion, et la vignette montrerait la page de login.

## Arrêter un projet

« Arrêter » fonctionne aussi pour un projet lancé hors du dashboard (terminal, éditeur). Le dashboard cherche le processus qui écoute sur le `port` du projet et ne l'arrête **que s'il tourne dans le dossier de ce projet**. Sinon, il refuse et l'explique. Cette fonction est disponible sur macOS et Linux.

## Projets archivés

Mettez `stage: archivé` pour un projet que vous ne comptez plus toucher. Il disparaît de « Tous » et des statistiques (indicateurs, activité, langages, stacks), sans être supprimé : la pastille **Archivé** le réaffiche.

## Ports

Deux projets qui utilisent le même port (par exemple deux Next.js sur 3000) ne peuvent pas tourner en même temps, et le dashboard les croirait tous deux lancés. Donnez un port distinct à chacun dans `start` (par exemple `npm run dev -- -p 3001`) et dans `port`.

## Démarrage automatique

```bash
npm run agent:install     # démarre le dashboard à chaque ouverture de session (macOS : launchd, Linux : systemd)
npm run agent:status      # état
npm run agent:uninstall   # désactive (et arrête le dashboard)
```

- **PATH** : l'agent garde le `PATH` de votre terminal au moment de l'installation, pour retrouver `npm`, `npx`, `python3` et `git`. Si vous changez de version de Node (nvm…), relancez `npm run agent:install`.
- **Logs** : `~/Library/Logs/project-dashboard.log`.
- **macOS et ~/Documents** : lancé en arrière-plan, Node peut se voir refuser l'accès à `~/Documents`. Le dashboard l'affiche alors en bandeau rouge. Pour corriger : Réglages Système › Confidentialité et sécurité › Fichiers et dossiers (ou Accès complet au disque), autorisez **node**, puis relancez `npm run agent:install`.
- **Double lancement** : si le dashboard tourne déjà, un second `npm start` s'arrête proprement au lieu de planter.

## Catégories

Chaque projet a une catégorie. Le tableau peut être rangé par catégorie en sections ; les filtres et la recherche restent actifs, et la recherche trouve aussi la catégorie.

- **Devinée** (bordure en pointillés) d'après les tags et la description : Portfolio, Jeux, Outils, Applis mobiles, Sites et applis web.
- **Choisie** : l'entrée « Catégorie » du menu ⋯ (ou le bouton Catégorie de la fiche projet) permet d'en prendre une existante, d'en créer une (« Créer et choisir »), de supprimer une catégorie à vous (✕) ou de revenir à la catégorie devinée.
- Vos choix sont enregistrés dans `categories.json`, à côté de `dashboard.config.json` (hors du dépôt), sans toucher aux projets. Une clé `category:` dans `project.yaml` marche aussi ; le choix fait dans le tableau passe avant.

## Docs et fiches projet

Le bouton **Docs** de l'en-tête ouvre la page de toutes les docs : les projets actifs en lignes, rangés par catégorie, le texte « 6/6 pages, N annexes » (pages standard présentes et annexes), une recherche dans le texte de tous les documents (accents ignorés), et des filtres par type. « Fiche et docs » dans le menu ⋯ ouvre directement la **fiche** du projet.

La **fiche projet** (`docs.html?p=`) a une barre d'actions : site local, en ligne, Claude, note, logs, éditeur, repo, réglages, catégorie. Elle explique le projet en une page : stade, catégorie, stack, langages, taille, activité, dernier commit, suite prévue, dernière note de reprise, puis le texte de son `PRESENTATION.md` (le problème, pour qui, ce que fait l'application, comment elle marche avec un schéma, où elle en est), et la liste de ses documents. **⬇ PDF** sur la fiche donne un one-pager à envoyer. Sans `PRESENTATION.md`, la fiche indique quoi y écrire.

Les documents sont rangés par type : **Présentation, Cahier des charges, Marketing, Commercial, Design, Technique, Autres**.

- **Fichiers lus** : les `.md` à la racine, les `README.md` des sous-dossiers directs, et tout ce qui se trouve dans `docs/`, `doc/`, `documentation/`, `spec/`, `specs/`, `marketing/`, `commercial/`, `business/` ou `design/` (3 niveaux). `CLAUDE.md`, `AGENTS.md`, `CHANGELOG.md`, `LICENSE.md`, `CONTRIBUTING.md` et `.reprise.md` sont ignorés.
- **Type** : deviné d'après le nom du fichier et son titre. Pour le fixer (ou créer votre propre type), commencez le fichier par :
  ```
  ---
  type: Cahier des charges
  ---
  ```
- **Schémas** : un bloc ` ```mermaid ` devient un schéma (parcours, séquence, planning Gantt, camembert…), aux couleurs du dashboard. Un schéma invalide affiche son erreur et sa source.
- **Images** : les liens relatifs (`![](img/archi.png)`) sont affichés ; les liens vers un autre `.md` du projet s'ouvrent dans la page.
- **Export** : **⬇ PDF** (A4, thème clair, sans le menu, via le Chrome des aperçus), **⬇ Markdown** (le fichier d'origine) et **Imprimer**.

Le Markdown est rendu par [marked](https://github.com/markedjs/marked), nettoyé par [DOMPurify](https://github.com/cure53/DOMPurify), et les schémas dessinés par [Mermaid](https://mermaid.js.org/), copiés dans `public/vendor/` (versions et empreintes dans `public/vendor/README.md`). Seuls les fichiers de la liste ci-dessus peuvent être lus, et seules les images du projet peuvent être servies.

## Ouvrir Claude Code

« Claude » (ou « Reprendre avec Claude » dans la vue Aujourd'hui) ouvre Terminal dans le dossier du projet et y lance `claude` (macOS). Comme `atelier claude`, la commande retire `ANTHROPIC_API_KEY` et `ANTHROPIC_AUTH_TOKEN` : Claude Code passe par l'abonnement claude.ai, jamais par une facturation à l'usage.

## Palette ⌘K

**⌘K** (ou Ctrl+K) ouvre une recherche rapide des projets. Tapez quelques lettres (`bour`), puis :
- **↵** ouvre seulement : le site local s'il tourne, sinon la version en ligne, sinon la fiche du projet ;
- **⌥↵** ouvre Claude dans le dossier du projet ;
- **⌃↵** lance le projet ;
- **⇧↵** ouvre la version en ligne ;
- **⌘↵** ouvre la note de reprise (l'éditeur de code reste dans le menu ⋯ de la ligne).

Les correspondances en début de mot passent d'abord. La palette suit le motif ARIA « combobox » (lecteurs d'écran).

## Sauvegarde

La colonne « non sauvegardé » signale ce qui n'est pas en sécurité, et l'indicateur **À sauvegarder** les compte :
- **Pas de git / Aucun remote** : rien n'existe en dehors de ce Mac. Pour corriger : `gh repo create --private --source . --push`.
- **N commits non poussés** : commits présents sur aucune branche distante, toutes branches confondues.
- **Modifs non commitées depuis N j** : des fichiers modifiés depuis plus de 7 jours sans commit.

Le dashboard ne fait pas de `git fetch` : l'état distant est celui du dernier fetch ou push.

Un `project.yaml` non suivi par git n'est pas compté comme une modification : c'est la fiche du dashboard, pas du travail en cours.

## Notes de reprise

« Note » (menu ⋯, vue Aujourd'hui ou fiche) enregistre où vous en étiez. La dernière note s'affiche dans « Reprendre là où j'en étais », et les précédentes restent visibles dans la fenêtre de note. Elles sont stockées dans `.reprise.md` à la racine du projet (50 entrées au plus). Commitez ce fichier pour le retrouver sur une autre machine.

## Reprendre là où j'en étais

Dans la vue « Aujourd'hui », les projets touchés le plus récemment (moins de trois semaines, hors pause et archives, trois au plus), avec leur note de reprise (ou à défaut le dernier commit) et la prochaine étape.

## Groupes, tout arrêter, notifications

- **Groupes** : déclarez-les dans `dashboard.config.json` (clé `groups`) ; le menu « Groupes » lance tous les projets d'un groupe.
- **Tout arrêter** : le bouton apparaît à côté du filtre « En cours d'exécution » dès qu'un projet a été lancé depuis le dashboard. Il n'arrête pas ce qui a été lancé ailleurs.
- **Notification** (macOS) : quand un projet lancé depuis le dashboard s'arrête tout seul avec une erreur, une notification système le signale, même si la page n'est pas à l'écran.

## Guide de sauvegarde

Dans la vue « Aujourd'hui », ouvrez « À mettre à l'abri » (ou la tuile « À sauvegarder » des statistiques, puis « Guide de sauvegarde ») : pour chaque projet, ce qui manque et la commande qui le règle. Un clic sur le texte de la commande la copie. Le bouton « Lancer dans Terminal » n'existe que pour les cas sans décision : commits non poussés (`git push --all -u origin`) et absence de dépôt distant (`gh repo create <dossier> --private --source . --push`). Les commits passent toujours par « Ouvrir dans Claude ». Le serveur choisit la commande d'après l'état git (`POST /api/projects/<id>/backup`, en-tête `X-Dashboard` requis) : le navigateur n'envoie jamais de commande. Le dashboard ne commite jamais lui-même. « Local uniquement » retire l'alerte pour un projet volontairement sans dépôt distant.

## Raccourcis clavier

`a` Aujourd'hui · `t` Tous les projets (aussi sur Docs et Journal, avec le même bouton de thème) · `c` Reprendre avec Claude · lien d'évitement « Aller au contenu » au premier Tab · `/` passer au tableau et chercher · `⌘K` aller à un projet · `r` rescanner · `j` / `k` projet suivant / précédent de la vue · `n` note · `d` fiche et docs · `Échap` effacer les filtres · `?` aide.

Au téléphone (moins de 720 px), le tableau « Tous les projets » devient une ligne empilée par projet, avec un menu « Trier par » ; les cibles font 44 px au doigt.

## Si le dashboard tombe en panne

Lancé en arrière-plan, Node peut se voir retirer par macOS l'accès au dossier du dashboard. Le serveur le détecte (il teste chaque minute qu'il peut ouvrir ses propres fichiers), affiche un bandeau avec un bouton « Redémarrer », et se relance seul après trois échecs (au plus une fois par demi-heure) quand le démarrage automatique est installé. `/api/health` répond alors 503.


## Bon à savoir

- Quand vous arrêtez le dashboard (Ctrl+C), il arrête aussi les projets qu'il a lancés.
- Les logs affichent les 400 dernières lignes de sortie de chaque projet lancé depuis le dashboard.
