# Passation

## Objectif
Dashboard local de tous les projets perso (http://localhost:4321/) : lancer, suivre, documenter, sauvegarder. Dernières évolutions : le Journal des nouveautés et un guide de sauvegarde qui lance lui-même les commandes sans risque.

## État actuel
- Branche `journal`, tout est commité (`b7ea0cc`), 68 tests passent, rien n'est poussé. `journal` part de `ui-focus-and-scale` ; aucune des deux n'est fusionnée dans `main` (3 commits d'avance).
- Journal : `/journal.html` (fil par jour sur 60 jours, billets de `docs/journal.md` en tête) et bloc « Quoi de neuf » sur « Aujourd'hui ».
- Guide de sauvegarde : un clic sur la commande la copie ; « Lancer dans Terminal » pour `git push --all -u origin` ou `gh repo create <dossier> --private --source . --push`. Les commits passent par « Ouvrir dans Claude ». Le serveur choisit la commande (`POST /api/projects/<id>/backup`, en-tête `X-Dashboard`) ; le navigateur n'envoie que l'id.
- Contour orange des lignes et cartes : au clavier seulement (`:focus-visible`).
- Tableau « Tous les projets » : ne déborde plus ; mesuré à 390, 1150, 1280, 1440, 1920 px (`scrollWidth` = largeur de l'écran). Sous ~1150 px, le tableau défile dans son cadre.

## Fichiers clés
- Sauvegarde : `public/js/backup-commands.js` (partagé front/serveur, `runnableBackup`), `public/js/backup-guide.js`, `src/terminal.js` (`runBackup`, `inFolder`, `openClaude`), `src/routes.js` (`backupTerminal`), `test/backup-commands.test.js`.
- Tableau : `public/widgets.css` (`td.wrap { width: 24%; max-width: 0 }`, `.tablewrap { overflow-x: auto }`), `public/js/table.js`.
- Journal : `src/journal.js`, `src/journal-posts.js`, `src/journal-routes.js`, `public/js/journal-feed.js`, `journal-page.js`, `today-news.js`.
- Hors projet : `~/.claude/agents/doc-projet.md` (Sonnet), `~/.claude/rules/best-practices.md`.

## Derniers changements
- Commit `b7ea0cc` : Journal, guide de sauvegarde qui lance dans Terminal, contour au clavier seulement, tableau qui tient dans l'écran. Doc mise à jour par `doc-projet` (guide, cahier des charges, design, billet du 08/12).
- `best-practices.md` : `:focus-visible` sur les éléments focalisables ; mesurer `scrollWidth` à plusieurs largeurs sur chaque vue ; astuce `max-width: 0` pour les colonnes avec « … » ; ne jamais tester une route qui agit avec une requête valide sur un vrai projet.

## Tentatives ratées et pistes écartées
- Un test de la route `backup` avec l'en-tête valide a vraiment poussé les 3 commits d'ArtRachl sur GitHub (Lucas prévenu, pas annulé). Tester ces routes avec un id inconnu (404) ou sans en-tête (403) seulement.
- Pré-remplir la commande dans Terminal sans l'exécuter : demande la permission Accessibility de macOS (System Events), écarté.
- Lancer les commits depuis le guide : écarté (message à écrire, risque d'embarquer un `.env`).
- git-cliff / conventional-changelog pour le Journal : écartés, `git log` suffit.
- Haiku pour `doc-projet` : déconseillé (texte lu par Lucas, règles anti-IA) ; il reste sur Sonnet.

## Prochaines étapes
1. Fusionner `ui-focus-and-scale` puis `journal` dans `main` (à valider par Lucas), puis pousser si un dépôt distant est créé : le dashboard lui-même n'a pas de remote (« Lancer dans Terminal » dans le guide le crée).
2. Trier le tableau au clavier.
3. Option : regrouper dans « Quoi de neuf » les lignes d'un même projet le même jour.
4. Lancer stylelint-scales (commande dans `~/.claude/rules/spacing-shape.md`) ; reformuler la règle de facturation du `CLAUDE.md` global.
