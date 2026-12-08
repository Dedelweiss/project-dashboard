# Passation

## Objectif
Dashboard local de tous les projets perso (http://localhost:4321/) : lancer, suivre, documenter. Dernière évolution : un Journal des nouveautés, façon blog, pour rendre le dashboard plus vivant.

## État actuel
- Branche `journal` (partie de `ui-focus-and-scale`, elle-même pas encore fusionnée dans `main`). **Rien de commité** : tout est dans l'arbre de travail, doc mise à jour par `doc-projet`, 62 tests passent.
- Page `/journal.html` : fil par jour sur 60 jours (billets de `docs/journal.md` en tête, puis par projet : nouveau projet, changement de stade, docs créées en liens, nombre de docs mises à jour, 3 premiers commits, le reste replié). Filtre par projet et « Billets seulement ».
- Sur « Aujourd'hui », bloc « Quoi de neuf » (5 dernières nouveautés) et compteur à côté de « Journal » dans l'en-tête. « Nouveau » = plus récent que la dernière visite du journal (`localStorage.journalSeen`, 7 jours par défaut).
- Vérifié dans Playwright : bureau en clair et en sombre, téléphone 390 px sans débordement, aucune erreur console. Serveur redémarré.

## Fichiers clés
- `src/journal.js` (git : `parseLog`, `parseStages`, `buildEntries`, cache 60 s), `src/journal-posts.js` (`## AAAA-MM-JJ Titre`), `src/journal-routes.js` (`GET /api/journal`).
- `public/js/journal-feed.js` (données, formulations, HTML partagé), `journal-page.js`, `today-news.js`, `public/journal.css`, `public/journal.html`.
- `templates/journal.template.md`, `docs/journal.md` (2 premiers billets), `test/journal.test.js`.
- Hors projet : `~/.claude/agents/doc-projet.md` (étape 5 : écrire un billet par évolution visible), `~/.claude/rules/best-practices.md`.

## Derniers changements
- Fonctionnalité Journal (ci-dessus) ; lien Journal dans l'en-tête de index.html et docs.html ; `journal.html` ajouté à la liste blanche de `src/http.js`.

## Tentatives ratées et pistes écartées
- git-cliff / conventional-changelog écartés : ils exigent des commits « conventional » et produisent un CHANGELOG pour développeurs ; lire `git log` suffit.
- Pas d'accent orange pour « nouveau » : réservé au projet sélectionné et à ce qui tourne (`docs/design.md`).
- HANDOFF.md et REVUE.md exclus des docs « mises à jour » (bruit de chaque session).

## Prochaines étapes
1. Commiter sur `journal` (à valider par Lucas), puis fusionner `ui-focus-and-scale` et `journal` dans `main`.
2. Option : regrouper dans « Quoi de neuf » les lignes d'un même projet le même jour (aujourd'hui, Dashboard projets peut y apparaître 3 fois).
3. Option : écrire un `docs/journal.md` pour les autres projets (doc-projet le fera à la prochaine évolution de chacun).
4. Reste de la session précédente : tri du tableau au clavier ; stylelint-scales ; règle de facturation du `CLAUDE.md` global à reformuler.
