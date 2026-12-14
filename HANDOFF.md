# Passation

## Objectif
Dashboard local de tous les projets perso (http://localhost:4321/) : lancer, suivre, documenter, sauvegarder. Va avec la skill globale `/pickup`. Chantier du 14/12 : page « Formations » refaite en registre (faite, pas commitée).

## État actuel
- Dépôt GitHub **public** depuis le 09/12, licence MIT, tuto `docs/install.md` (Windows, macOS, Linux) pour un ami sous Windows. Commits signés avec l'adresse GitHub masquée (`git config --local`) ; les 24 anciens gardent l'adresse pro (historique non réécrit, choix assumé).
- Page « Avant / après » faite et poussée.
- Correctifs de la seconde critique faits le 09/12 au soir (commités, pas encore poussés) : dates par le dernier vrai travail (`git.workCommit`, `lastWorkTime` et `workCommit` dans `model.js`), touche `c` à presser deux fois (`shortcuts.js`), rouge plus froid et légende des formes dans `?`.
- Page Formations refaite le 14/12 (direction A « registre » + récompense « diplôme »), pas commitée. 87 tests passent, stylelint-scales sans écart.

## Fichiers clés
- Avant / après : `src/before-after.js` (lecture de `docs/before-after/<date>-<sujet>/{before,after}/`, appariement par nom), route `/api/before-after` dans `src/routes.js`, page `public/before-after.html`, `public/js/before-after-page.js` (rendu), `public/js/before-after-compare.js` (curseur), `public/before-after.css`. Les images passent par `/api/projects/:id/file`.
- Formations : `public/learning.html`, `js/learning-page.js` (état, envoi), `learning-model.js` (calculs testés), `learning-overview.js` (bilan, « Ensuite »), `learning-view.js` (registre par catégorie), `learning-diploma.js` (Obtenu, récompense), `learning-keys.js` ; `learning.css`, `learning-diploma.css` ; serveur `src/learning.js`. Données `learning.json` (hors git) : champ `category` par formation.
- Une nouvelle page HTML doit être ajoutée à la liste blanche `STATIC` de `src/http.js` (sinon 404).
- Démarrage avant affichage : `public/js/boot.js`. « Aujourd'hui » : `index.html`, `ridges.js`, `pickup.js`, `today.css`. Palette : `palette.js`. Docs/Journal/Avant-après : `page-header.js`.

## Derniers changements
- 14/12 : Formations refaite : bilan chiffré + barre unique, bloc « Ensuite » (formation travaillée le plus récemment, Ouvrir le cours, Marquer comme fait), registre par catégorie (une ligne par formation, cases par étape, dépliable), trois formes (certif, badge, cours), clavier j/k/Entrée/x/o, récompense « diplôme » plein écran puis liste « Obtenu ». IBM passé en `badge`, `category: "IA"` ajouté. Avant/après : `docs/before-after/2026-12-14-learning/`. Crête et `learning-profile.js` supprimés.
- 09/12 : page « Avant / après » : liste des passes de tous les projets, filtre par projet, curseur (glisser ou clavier, collant en haut des captures longues) ou côte à côte (gardé dans `localStorage`), notes de la passe dépliables. Lien dans la navigation des quatre pages.

## Tentatives ratées et pistes écartées
- Formations : rampe de crête par carte et métaphore montagne écartées par Lucas le 14/12 (peu stylé ; et le dashboard est un « outil », sans motifs topographiques). IBM en cinq blocs écarté : un seul bloc.
- Retirer l'orange des crêtes et les agrandir : Lucas préfère la version compacte et colorée.
- `:not([aria-pressed])` dans `button:hover` : spécificité trop forte, corrigé par `:where()`.
- Bibliothèque de comparaison (img-comparison-slider) : écartée, le curseur fait vingt lignes sur un `<input type="range">` natif.
- Rappels : routes qui agissent testées avec un id inconnu ou sans en-tête ; pas de Haiku pour `doc-projet`.

## Prochaines étapes
0. Formations : commiter (doc à jour). 7 formations ajoutées le 14/12 dans `learning.json` (catégories Freelance, Vidéo, Corée) ; leurs faits « à vérifier » (prix, dates TOPIK 2027, gratuité Nuri-Sejong et examen DaVinci) restent à confirmer. Proposés mais pas ajoutés : PSC1, PADI Open Water (« Voyage » ?), Hugging Face Agents, Google Gen AI Leader, Microsoft AI-103.
1. Pousser les correctifs (accord de Lucas).
2. Retour de l'ami après installation sous Windows : corriger `docs/install.md` (démarrage automatique non testé).
3. Reste de la critique (P2, P3) dans `docs/before-after/2026-12-09-impeccable/notes.md` : ⌘K et rescan sur Docs et Journal, « Tout arrêter » parmi les filtres, en-tête de 160 px au téléphone, états vides.
4. Proposés à Lucas, en attente : adresse masquée pour tout `~/Documents/Perso/` (includeIf), règle git Lunatech mal écrite (`~/Users/...`).
5. Ensuite : finir les six pages standard des projets suivis.
