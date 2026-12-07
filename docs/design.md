---
type: Design
maj: 2026-12-07
---
# Design

> Un outil de travail sobre, papier clair ou nuit, où la couleur ne sert qu'à dire l'état d'un projet, avec un ciel de constellations discret en fond.

## Intention
Une page qu'on garde ouverte toute la journée : calme, dense mais lisible, sans décor qui gêne la lecture. Les cartes et les chiffres priment ; la couleur signale un état (en cours, en ligne, à sauvegarder, erreur) plutôt que de décorer. Deux touches de caractère : un halo doux en haut de page, bleu au repos et vert dès qu'un projet tourne, et un ciel de constellations où chaque projet en cours a sa figure. Les animations d'arrivée (cartes qui montent, chiffres qui comptent) ne jouent qu'une fois et disparaissent si le système demande moins de mouvement.

## Identité visuelle
Couleurs relevées dans `public/styles.css` (thème clair / thème sombre).

| Élément | Valeur | Usage |
|---|---|---|
| Couleur principale | `#2b59c3` / `#7ea3ff` | Accent : liens d'action, halo de fond au repos. |
| Fond | `#f5f4f0` / `#121211` | Fond de page, ton papier chaud. |
| Surface | `#fcfcfb` / `#1a1a19` | Cartes, champs, boutons. |
| Texte | `#1c1c1a` / `#ecebe6` | Texte courant ; inversé pour les boutons et pastilles actifs. |
| Texte secondaire | `#6d6c66` / `#9b9a93` | Légendes, titres de section. |
| Filets | `#e3e1da` / `#2c2c2a` | Bordures, séparateurs. |
| États | ok `#1d8f4e`, attention `#b86e00`, erreur `#c3352b` (sombre : `#3cc47a`, `#e3a13a`, `#f0675c`) | En cours, alertes, pannes. |
| Stades | idée `#8b8a84`, proto `#8e4fc2`, MVP `#c27a12`, en ligne `#1d8f4e`, pause `#9aa0a6` | Pastille de stade des cartes. |
| Palette des langages | `#2a78d6`, `#eb6834`, `#1baf7a`, `#eda100`, `#e87ba4`, `#008300`, `#6250d6`, autres `#b3b1aa` | Graphiques de langages, ordre fixe, validée pour les daltonismes (commentaire du CSS). |
| Police des titres | Police système (`ui-sans-serif`, `system-ui`, `-apple-system`, `Segoe UI`, `Roboto`) | Titres en graisse 600 à 650, 17 px pour le titre de page. |
| Police du texte | Même police système, 14 px, interligne 1,45 | Texte courant. |
| Police à chasse fixe | `ui-monospace`, `SF Mono`, `Menlo`, `Consolas` | Chemins, commandes, logs, raccourcis. |
| Arrondi | `12px` (cartes), `8px` (champs), pastilles en pilule | Forme générale. |

Icônes : petites icônes SVG en ligne tirées de [Lucide](https://lucide.dev) (licence ISC), dans `public/js/icons.js`. Icône d'onglet dessinée en code (`public/js/favicon.js`) : quatre tuiles, avec un point vert quand un projet tourne. Figures du ciel dans `public/js/sky-figures.js`. Pas de logo.

## Écrans
| Écran | Rôle | État |
|---|---|---|
| Tableau de bord (`public/index.html`) | En-tête collant (recherche, Docs, thème, rescanner), pastilles de filtre, « À reprendre », tuiles de statistiques, cartes ou tableau des projets. | fait |
| Vue tableau | Les projets en tableau triable, groupable par catégorie. | fait |
| Fenêtres (logs, note de reprise, catégorie, guide de sauvegarde, aide clavier) | Actions sur un projet sans quitter la page. | fait |
| Palette ⌘K | Recherche rapide d'un projet au clavier. | fait |
| Formulaire `project.yaml` | Créer ou modifier la fiche d'un projet ; erreurs sous chaque champ. | en cours (non commité) |
| Page Docs (`public/docs.html`) | Tuiles des projets par catégorie, recherche plein texte, filtres par type. | fait |
| Fiche projet et lecture d'un document | Fiche d'une page, documents rendus (tableaux, Mermaid), export PDF et Markdown. | fait |
| Page de panne (`src/broken-page.js`) | Message et bouton « Redémarrer » quand le serveur ne peut plus lire ses fichiers. | en cours (non commité) |

## Règles d'interface
- **Composants** : cartes sur fond `--surface` à bordure fine ; boutons texte ou icône (`.icon-btn`, `.ghost`) ; pastilles de filtre en pilule, inversées quand actives (`aria-pressed`) ; sélecteurs segmentés ; titres de section discrets en gris. Styles rangés par sujet : `styles.css` (base), `overview.css`, `cards.css`, `dialogs.css`, `widgets.css`, `sky.css`, `docs.css`.
- **Adaptation** : contenu centré, 1320 px au plus ; barres qui passent à la ligne ; ajustements sous 520 px (widgets) et 820 px (page Docs). Pensé d'abord pour le bureau.
- **Thème sombre** : oui. Il suit le système, ou est forcé clair ou sombre par le bouton de l'en-tête (mémorisé dans le navigateur). L'impression et le PDF passent en clair, sans le ciel ni le menu.
- **Accessibilité** : raccourcis clavier pour toutes les actions courantes (`/`, `⌘K`, `j`/`k`, `?`…) ; `aria-label` sur les boutons d'icône ; `prefers-reduced-motion` respecté. Contour de focus explicite seulement sur les cartes (à vérifier pour les autres contrôles) ; contrastes non mesurés (à vérifier).

## Ressources
- Pas de maquette : le design est relevé dans le code (`public/*.css`).
- Captures : les aperçus de projets sont générés par le dashboard ; aucune capture du dashboard lui-même n'est versionnée.
