# Passation

## Objectif
Dashboard local de tous les projets perso (http://localhost:4321/) : lancer, suivre, documenter, sauvegarder. Va avec la skill globale `/pickup` (`~/.claude/skills/pickup/`), qui conseille quel projet reprendre.

## État actuel
- Tout est sur `main`, poussé sur le dépôt privé https://github.com/Dedelweiss/project-dashboard (créé le 08/12). Dernier commit de code `e55d882`, 72 tests passent, aucune autre branche.
- Journal : `/journal.html` (fil par jour sur 60 jours, billets de `docs/journal.md`) et bloc « Quoi de neuf » sur « Aujourd'hui ».
- Guide de sauvegarde : un clic sur la commande la copie ; « Lancer dans Terminal » pour `git push --all -u origin` ou `gh repo create <dossier> --private --source . --push`. Le serveur choisit la commande (`POST /api/projects/<id>/backup`, en-tête `X-Dashboard`), le navigateur n'envoie que l'id. Les commits passent par « Ouvrir dans Claude ».
- « À reprendre », « Actifs cette semaine » et « Dormants » : datés par `git.lastWork` (dernier commit non `Docs:` sur toutes les branches, ou dernier fichier de code modifié). Même règle que `/pickup`. Le tri, les crêtes et la colonne « Dernier commit » gardent le dernier commit.
- « Quoi de neuf » : une ligne par projet et par jour, menée par le billet du jour s'il existe, « (et N autres) ».
- Tableau « Tous les projets » : tri au clavier (un `<button>` dans chaque en-tête, Entrée ou Espace), sans débordement (mesuré à 390, 1150, 1280, 1440, 1920 px). Contour orange au clavier seulement (`:focus-visible`).
- stylelint-scales passé sur `public/**/*.css` le 08/12 : aucun écart.

## Fichiers clés
- Sauvegarde : `public/js/backup-commands.js` (partagé front/serveur), `public/js/backup-guide.js`, `src/terminal.js`, `src/routes.js` (`backupTerminal`).
- Activité : `src/git.js` (`lastWork`, `changeTime`, `DOCS_COMMIT`, `DOC_FILE`), `public/js/focus.js` (`workDays`, `lastTouched`, `pickupList`).
- Journal : `src/journal*.js`, `public/js/journal-feed.js` (`groupByProjectDay`), `journal-page.js`, `today-news.js`.
- Tableau : `public/widgets.css`, `public/js/table.js`.
- Hors projet : `~/.claude/skills/pickup/` (`gather.py`, `SKILL.md`), `~/.claude/agents/doc-projet.md` (Sonnet), `~/.claude/rules/best-practices.md`.

## Derniers changements
- 08/12 : Journal ; guide de sauvegarde qui lance dans Terminal ; contour au clavier ; tableau qui tient dans l'écran ; « À reprendre » sur le vrai travail ; fusion dans `main` et création du dépôt GitHub.
- 08/12 (`e55d882`) : tri au clavier, « Quoi de neuf » regroupé, tuiles « Actifs » et « Dormants » sur `lastWork`.
- Hors projet : skill `/pickup` inscrite dans l'atelier ; `HANDOFF.md` écrits pour Portfolio et Jarvis (non commités dans ces projets).

## Tentatives ratées et pistes écartées
- Un test de la route `backup` avec l'en-tête valide a vraiment poussé les 3 commits d'ArtRachl (Lucas prévenu, pas annulé). Ces routes se testent avec un id inconnu (404) ou sans en-tête (403).
- Pré-remplir la commande dans Terminal sans l'exécuter : demande la permission Accessibility (System Events), écarté. Lancer les commits depuis le guide : écarté (message, risque `.env`).
- Haiku pour `doc-projet` : déconseillé (texte lu par Lucas, règles anti-IA).
- git-cliff / conventional-changelog pour le Journal : écartés, `git log` suffit.

## Prochaines étapes
1. Compléter les champs « à vérifier » des `project.yaml` des autres projets, **en attente des réponses de Lucas** (questions posées le 08/12) : stades d'ArtRachl, Bars Explorer (« en pause » ?), Buddy Sports, Klub Busan, Personal Training, Pomoflow, Raccord, Worldcup Bets (en ligne ? adresse ?) et Portfolio (adresse, ou « prototype » s'il n'est pas déployé) ; suite prévue de Fonte (« Globe 3D avec les usines visibles ») ; vérifier le pas à pas du bot Telegram dans le README de Jarvis (faisable sans Lucas). Ces modifications se font dans le `project.yaml` de chaque projet, pas ici.
2. Finir les six pages standard (modèles de `templates/`) des projets suivis.
