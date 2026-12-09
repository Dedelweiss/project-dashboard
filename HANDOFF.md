# Passation

## Objectif
Dashboard local de tous les projets perso (http://localhost:4321/) : lancer, suivre, documenter, sauvegarder. Va avec la skill globale `/pickup`. Chantier du 09/12 : passe de design Impeccable (faite), puis la page « Avant / après » (faite).

## État actuel
- Passe Impeccable commitée et poussée (`51ca8ee`).
- Page « Avant / après » codée, vérifiée dans le navigateur, commitée mais **pas poussée** (à demander à Lucas).
- 77 tests passent, stylelint-scales sans écart, aucun débordement horizontal à 390 et 1440.
- Site freelance : passe Impeccable commitée sur la branche `try/design-skills` (`1f85b53`), pas fusionnée dans `master`.

## Fichiers clés
- Avant / après : `src/before-after.js` (lecture de `docs/before-after/<date>-<sujet>/{before,after}/`, appariement par nom), route `/api/before-after` dans `src/routes.js`, page `public/before-after.html`, `public/js/before-after-page.js` (rendu), `public/js/before-after-compare.js` (curseur), `public/before-after.css`. Les images passent par `/api/projects/:id/file`.
- Une nouvelle page HTML doit être ajoutée à la liste blanche `STATIC` de `src/http.js` (sinon 404).
- Démarrage avant affichage : `public/js/boot.js`. « Aujourd'hui » : `index.html`, `ridges.js`, `pickup.js`, `today.css`. Palette : `palette.js`. Docs/Journal/Avant-après : `page-header.js`.

## Derniers changements
- 09/12 : page « Avant / après » : liste des passes de tous les projets, filtre par projet, curseur (glisser ou clavier, collant en haut des captures longues) ou côte à côte (gardé dans `localStorage`), notes de la passe dépliables. Lien dans la navigation des quatre pages.

## Tentatives ratées et pistes écartées
- Retirer l'orange des crêtes et les agrandir : Lucas préfère la version compacte et colorée.
- `:not([aria-pressed])` dans `button:hover` : spécificité trop forte, corrigé par `:where()`.
- Bibliothèque de comparaison (img-comparison-slider) : écartée, le curseur fait vingt lignes sur un `<input type="range">` natif.
- Rappels : routes qui agissent testées avec un id inconnu ou sans en-tête ; pas de Haiku pour `doc-projet`.

## Prochaines étapes
1. Pousser le dashboard (accord de Lucas).
2. Site freelance : décider de fusionner `try/design-skills` dans `master` ; y ajouter `notes.md` et la capture téléphone à `docs/before-after/2026-12-08-impeccable/`.
3. « Ce qui reste » de la seconde critique (`docs/before-after/2026-12-09-impeccable/notes.md`) : dater par `lastWork` partout, confirmation de la touche `c`, rouge plus froid en clair, en-tête de 160 px au téléphone.
4. Ensuite : finir les six pages standard des projets suivis.
