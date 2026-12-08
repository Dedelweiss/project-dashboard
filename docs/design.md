---
type: Design
maj: 2026-12-08
---
# Design

> Un outil de travail sobre, fond presque noir ou clair, avec un seul accent orange réservé au projet sélectionné et à ce qui tourne, et des crêtes tracées d'après les commits.

## Intention
Une page qu'on garde ouverte toute la journée : calme, dense mais lisible, sans décor qui gêne la lecture. Le projet est de type outil (`Signature : outil` dans `CLAUDE.md`) : sobriété, un seul accent, métadonnées en mono, précision. La couleur ne décore pas : l'orange désigne le projet sélectionné et ce qui tourne, et les stades ne se distinguent plus par la couleur. Le seul dessin est le bandeau de crêtes de la vue « Aujourd'hui », une ligne par projet tracée d'après ses commits des 12 semaines. Il n'y a plus d'animation d'arrivée.

## Identité visuelle
Couleurs relevées dans `public/styles.css` (thème sombre par défaut / thème clair).

| Élément | Valeur | Usage |
|---|---|---|
| Accent | `#ff6a2b` / `#d9480f` | Projet sélectionné (sa crête), projets qui tournent. Rien d'autre. |
| Fond | `#0e1013` / `#fafafa` | Fond de page. |
| Texte | `#eceef1` | Texte courant (thème sombre). |
| Texte secondaire | `#a3a8b0` | Légendes, métadonnées. |
| Filets | `#2a2f36` et `#3a3f47` | Bordures, séparateurs. |
| Police des titres | Instrument Serif (italique pour un mot) | Titres de page et de section. |
| Police du texte | Geist | Texte courant et interface. |
| Police des chiffres | Geist Mono | Chiffres, dates, chemins, métadonnées ; les chiffres du tableau tiennent sur une ligne. |

Les polices sont embarquées dans `public/vendor/fonts/` (licence SIL OFL 1.1, voir `public/vendor/README.md`) et servies par `src/http.js`. Le thème suit le système, ou est forcé par le bouton de l'en-tête. Les valeurs claires de texte, de texte secondaire et de filets, les couleurs d'état (erreur, attention) et les rayons sont à relever dans `public/styles.css` (à vérifier).

Icônes : petites icônes SVG en ligne tirées de [Lucide](https://lucide.dev) (licence ISC), dans `public/js/icons.js`. Icône d’onglet : deux crêtes sur une tuile `#0e1013` (`public/favicon.svg`), celle de devant passe à l’orange quand un projet tourne (`public/js/favicon.js`). Pas de logo.

## Écrans
| Écran | Rôle | État |
|---|---|---|
| En-tête commun | Aujourd'hui, Tous les projets, Docs, Journal, « Aller à un projet ⌘K », rescanner, thème. | fait |
| Aujourd'hui (`public/index.html`, `#aujourdhui`) | Bandeau de crêtes, date et phrase de résumé, « Reprendre là où j'en étais », autres projets par stade, « À mettre à l'abri », bloc « Quoi de neuf » (5 dernières nouveautés). | fait |
| Tous les projets (`#tous`) | Tableau : projet, stade, 12 semaines, dernier commit, non sauvegardé, suite prévue, actions ; menu ⋯ ; statistiques repliées sous « Statistiques ». | fait |
| Fenêtres (logs, note, catégorie, réglages, guide de sauvegarde, aide clavier, aperçu) | Actions sur un projet sans quitter la page, ouvertes aussi par `/?p=<id>&open=note\|logs\|sheet\|category`. | fait |
| Palette ⌘K | Recherche rapide d'un projet au clavier. | fait |
| Page Journal (`public/journal.html`) | Fil par jour des commits, docs, changements de stade et billets ; filtre par projet, « Billets seulement », marque « nouveau » ; compteur dans l'en-tête. | fait |
| Page Docs (`public/docs.html`) | Les projets en lignes par catégorie, texte « 6/6 pages, N annexes », recherche plein texte, filtres par type. | fait |
| Fiche projet (`docs.html?p=`) | Barre d'actions (site local, en ligne, Claude, note, logs, éditeur, repo, réglages, catégorie), documents rendus, export PDF et Markdown. | fait |
| Page de panne (`src/broken-page.js`) | Message et bouton « Redémarrer » quand le serveur ne peut plus lire ses fichiers. | fait |

## Règles d'interface
- **Un seul accent** : l'orange, jamais deux couleurs d'accent sur un écran ; plus de couleurs par stade.
- **Composants** : lignes et filets plutôt que cartes ; plus de points médians dans les textes affichés. Styles rangés par sujet : `styles.css` (base), `controls.css`, `today.css`, `widgets.css`, `overview.css`, `dialogs.css`, `docs.css`, `journal.css` (page Journal et bloc « Quoi de neuf »).
- **Crêtes** : tracées par `public/js/ridge-path.js` et `ridges.js` ; un clic sur un nom sélectionne le projet, sa crête passe en orange et un résumé s'affiche.
- **Thème sombre** : par défaut ; le clair existe. L'impression et le PDF passent en clair.
- **Raccourcis** : `a` Aujourd'hui, `t` Tous les projets, `/` recherche (passe au tableau), `⌘K`, `j`/`k` parcourent les projets de la vue, `?` aide.
- **Accessibilité** : `aria-label` sur les boutons d'icône ; `prefers-reduced-motion` respecté pour le défilement des raccourcis. Contrastes non mesurés (à vérifier).
- **Adaptation** : pensé d'abord pour le bureau ; ajustements sous 520, 720, 820, 900 et 1100 px (le tableau défile seul dans son conteneur quand l'écran est trop étroit ; « Dernier commit » et « Suite prévue » se partagent la place restante).

## Ressources
- Pas de maquette dans le dépôt : le design est relevé dans le code (`public/*.css`).
- Captures : les aperçus de projets sont générés par le dashboard ; aucune capture du dashboard lui-même n'est versionnée.
