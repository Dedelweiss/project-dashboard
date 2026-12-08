# Passation

## Objectif
Dashboard local de tous les projets perso (http://localhost:4321/) : lancer, suivre, documenter, sauvegarder. Va avec la skill globale `/pickup` (`~/.claude/skills/pickup/`), qui conseille quel projet reprendre.

## État actuel
- Tout est sur `main`, poussé sur le dépôt privé https://github.com/Dedelweiss/project-dashboard (créé le 08/12). Dernier commit `642597b`, 70 tests passent, aucune autre branche.
- Journal : `/journal.html` (fil par jour sur 60 jours, billets de `docs/journal.md`) et bloc « Quoi de neuf » sur « Aujourd'hui ».
- Guide de sauvegarde : un clic sur la commande la copie ; « Lancer dans Terminal » pour `git push --all -u origin` ou `gh repo create <dossier> --private --source . --push`. Le serveur choisit la commande (`POST /api/projects/<id>/backup`, en-tête `X-Dashboard`), le navigateur n'envoie que l'id. Les commits passent par « Ouvrir dans Claude ».
- « À reprendre » : daté par `git.lastWork` (dernier commit non `Docs:` sur toutes les branches, ou dernier fichier de code modifié). Même règle que `/pickup`. Le reste du dashboard garde le dernier commit.
- Contour orange au clavier seulement (`:focus-visible`) ; tableau « Tous les projets » sans débordement (mesuré à 390, 1150, 1280, 1440, 1920 px).

## Fichiers clés
- Sauvegarde : `public/js/backup-commands.js` (partagé front/serveur), `public/js/backup-guide.js`, `src/terminal.js`, `src/routes.js` (`backupTerminal`).
- Activité : `src/git.js` (`lastWork`, `changeTime`, `DOCS_COMMIT`, `DOC_FILE`), `public/js/focus.js` (`lastTouched`, `pickupList`).
- Journal : `src/journal*.js`, `public/js/journal-feed.js`, `journal-page.js`, `today-news.js`.
- Tableau : `public/widgets.css`, `public/js/table.js`.
- Hors projet : `~/.claude/skills/pickup/` (`gather.py`, `SKILL.md`), `~/.claude/agents/doc-projet.md` (Sonnet), `~/.claude/rules/best-practices.md`.

## Derniers changements
- 08/12 : Journal ; guide de sauvegarde qui lance dans Terminal ; contour au clavier ; tableau qui tient dans l'écran ; « À reprendre » sur le vrai travail ; fusion dans `main` et création du dépôt GitHub.
- Hors projet : skill `/pickup` inscrite dans l'atelier ; `HANDOFF.md` écrits pour Portfolio et Jarvis (non commités dans ces projets).

## Tentatives ratées et pistes écartées
- Un test de la route `backup` avec l'en-tête valide a vraiment poussé les 3 commits d'ArtRachl (Lucas prévenu, pas annulé). Ces routes se testent avec un id inconnu (404) ou sans en-tête (403).
- Pré-remplir la commande dans Terminal sans l'exécuter : demande la permission Accessibility (System Events), écarté. Lancer les commits depuis le guide : écarté (message, risque `.env`).
- Haiku pour `doc-projet` : déconseillé (texte lu par Lucas, règles anti-IA).
- git-cliff / conventional-changelog pour le Journal : écartés, `git log` suffit.

## Prochaines étapes
1. Trier le tableau au clavier (les en-têtes `th[data-sort]` ne répondent qu'au clic).
2. Option : regrouper dans « Quoi de neuf » les lignes d'un même projet le même jour.
3. Lancer stylelint-scales (commande à jour dans `~/.claude/rules/spacing-shape.md`, avec `--config-basedir`).
4. Compléter les champs « à vérifier » des `project.yaml` des autres projets (réponses de Lucas nécessaires).
5. Option : « Actifs cette semaine » et « Dormants » se fient encore au dernier commit ; leur appliquer `lastWork` si une passe de doc les fausse.
