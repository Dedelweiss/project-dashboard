---
type: Design
maj: 2026-12-14
---
# Design

> Un outil de travail sobre, fond presque noir ou clair, avec un seul accent orange pour ce qui tourne, et des crêtes tracées d'après les commits.

## Intention
Une page qu'on garde ouverte toute la journée : calme, dense mais lisible, sans décor qui gêne la lecture. Le projet est de type outil (`Signature : outil` dans `CLAUDE.md`) : sobriété, un seul accent, métadonnées en mono, précision. La couleur ne décore pas : l'orange désigne ce qui tourne, dans les listes comme sur les crêtes, et les stades ne se distinguent plus par la couleur. Le seul dessin est le bandeau de crêtes de la vue « Aujourd'hui », une ligne par projet tracée d'après ses commits des 12 semaines. Il n'y a plus d'animation d'arrivée.

## Identité visuelle
Couleurs relevées dans `public/styles.css` (thème sombre par défaut / thème clair).

| Élément | Valeur | Usage |
|---|---|---|
| Accent | `#ff6a2b` / `#c8420d` | Projets qui tournent (point, nom et crête). Rien d'autre (4,7:1 sur `#fafafa` en clair). |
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
| Aujourd'hui (`public/index.html`, `#aujourdhui`) | Date et phrase de résumé, « Reprendre là où j'en étais », « Activité des 12 dernières semaines » (crêtes), autres projets par stade, « À mettre à l'abri », bloc « Quoi de neuf » (5 dernières nouveautés). | fait |
| Tous les projets (`#tous`) | Tableau : projet, stade, 12 semaines, dernier commit, non sauvegardé, suite prévue, actions ; menu ⋯ ; statistiques repliées sous « Statistiques ». | fait |
| Fenêtres (logs, note, catégorie, réglages, guide de sauvegarde, aide clavier, aperçu) | Actions sur un projet sans quitter la page, ouvertes aussi par `/?p=<id>&open=note\|logs\|sheet\|category`. | fait |
| Palette ⌘K | Recherche rapide d'un projet au clavier (combobox ARIA) ; ↵ ouvre, ⌥↵ Claude, ⌃↵ lancer, ⇧↵ en ligne, ⌘↵ note. | fait |
| Page Journal (`public/journal.html`) | Fil par jour des commits, docs, changements de stade et billets ; filtre par projet, « Billets seulement », marque « nouveau » ; compteur dans l'en-tête. | fait |
| Page Formations (`public/learning.html`) | Registre par catégorie, une ligne par formation, étapes dépliables ; bilan et bloc « Ensuite » ; liste « Obtenu » en diplômes et récompense en plein écran ; clavier `j`/`k`, Entrée, `x`, `o`. Orange = seulement « Ensuite ». Formes : carré plein = certification, carré creux = badge de fin de cours, point = cours sans badge. Styles `learning.css`, `learning-diploma.css`. | fait |
| Page Docs (`public/docs.html`) | Les projets en lignes par catégorie, texte « 6/6 pages, N annexes », recherche plein texte, filtres par type. | fait |
| Fiche projet (`docs.html?p=`) | Barre d'actions (site local, en ligne, Claude, note, logs, éditeur, repo, réglages, catégorie), documents rendus, export PDF et Markdown. | fait |
| Page de panne (`src/broken-page.js`) | Message et bouton « Redémarrer » quand le serveur ne peut plus lire ses fichiers. | fait |

## Règles d'interface
- **Un seul accent** : l'orange, réservé à « tourne » ; jamais deux couleurs d'accent sur un écran ; plus de couleurs par stade. Un problème de sauvegarde est en rouge (`--st-serious`) avec un losange, pas un point rond.
- **Un seul bouton plein par écran** : « Reprendre avec Claude » (premier projet) ; le reste en liens ou boutons discrets.
- **Chargement** : la vue enregistrée est appliquée avant le premier affichage (`public/js/boot.js`), « Chargement des projets… » remplace la page vide, et la place des crêtes est réservée.
- **Composants** : lignes et filets plutôt que cartes ; plus de points médians dans les textes affichés. Styles rangés par sujet : `styles.css` (base), `controls.css`, `today.css`, `widgets.css`, `overview.css`, `dialogs.css`, `docs.css`, `journal.css` (page Journal et bloc « Quoi de neuf »).
- **Crêtes** : tracées par `public/js/ridge-path.js` et `ridges.js`, lignes de 14 px à la souris et de 24 px au doigt. Orange = tourne sur ce Mac ; couleur de texte et petit cercle après le nom = en ligne ; gris = le reste (pas de deuxième accent). Le résumé à droite suit la souris (nom ou crête) ; un clic épingle le projet ; sinon il montre le premier projet à reprendre. Le projet affiché a la crête épaisse. Flèches haut/bas entre les noms (un seul arrêt de tabulation).
- **Thème sombre** : par défaut ; le clair existe. L'impression et le PDF passent en clair.
- **Raccourcis** : `a` Aujourd'hui, `t` Tous les projets, `/` recherche (passe au tableau), `⌘K`, `j`/`k` parcourent les projets de la vue, `c` Reprendre avec Claude, `?` aide. Docs et Journal partagent le bouton de thème et les touches `a`/`t` (`public/js/page-header.js`).
- **Accessibilité** : `aria-label` sur les boutons d'icône ; lien d'évitement « Aller au contenu » ; palette en combobox ARIA ; `prefers-reduced-motion` respecté ; placeholders et sélection aux couleurs du thème ; cibles de 44 px au doigt (`pointer: coarse`). Contraste de l'accent clair mesuré (4,7:1) ; les autres contrastes restent à mesurer (à vérifier).
- **Adaptation** : pensé d'abord pour le bureau ; sous 720 px le tableau devient une ligne empilée par projet (menu « Trier par » seulement là) ; ajustements sous 520, 720, 820, 900 et 1100 px (le tableau défile seul dans son conteneur quand l'écran est trop étroit ; « Dernier commit » et « Suite prévue » se partagent la place restante).

## Ressources
- Pas de maquette dans le dépôt : le design est relevé dans le code (`public/*.css`).
- Captures : les aperçus de projets sont générés par le dashboard ; comparaison avant/après de la passe Impeccable du 09/12/2026 dans `docs/before-after/2026-12-09-impeccable/` (`before/` et `after/`, `desktop-full.jpeg` et `phone-full.jpeg`).
