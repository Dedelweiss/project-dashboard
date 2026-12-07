---
type: Marketing
maj: 2026-12-07
---
# Marketing

> Pour le développeur qui jongle avec des dizaines de projets locaux : une seule page, sans installation, pour les lancer et savoir où en est chacun.

## Public cible
D'abord l'auteur, qui l'utilise tous les jours. Ensuite, tout développeur qui accumule de nombreux projets personnels sur sa machine (macOS, Linux ou Windows), souvent en parallèle, et qui veut savoir sans fouiller ce qui tourne, ce qui est en ligne et ce qui n'est pas sauvegardé. Le README est écrit pour être suivi par quelqu'un d'autre.

## Positionnement et message clé
- **Message en une phrase** : tous vos projets sur une page, lancés d'un clic, avec leur état git, leur sauvegarde et leur version en ligne.
- **Ce qui le distingue** : zéro dépendance (Node seul, pas de `npm install`) ; entièrement local ; un simple `project.yaml` par projet ; vigilance sur la sauvegarde (commits non poussés, projets sans remote) ; docs et fiche PDF de chaque projet.

## Offre
Usage privé pour l'instant : pas de dépôt public, pas de licence publiée, pas d'offre. Une diffusion gratuite est envisageable (à vérifier avec l'auteur).

## Canaux de diffusion
| Canal | Usage | État |
|---|---|---|
| Atelier de l'auteur | Outil inscrit dans son registre d'outils personnels. | actif |
| Dépôt public (GitHub) | Partager le code avec une licence. | prévu (à vérifier) |

## Concurrence et alternatives
| Alternative | Ce qu'elle fait mieux | Ce que ce projet fait mieux |
|---|---|---|
| Terminal, `git status` et onglets de navigateur | Rien à installer ni à configurer. | Vue d'ensemble de tous les projets, alertes de sauvegarde, lancement en un clic. |
| pm2 et son tableau de bord | Gestion robuste des processus en production. | Pensé pour des projets personnels : git, stade, en ligne, docs, notes de reprise. |
| Tableaux de bord des hébergeurs (Netlify, Vercel) | Détail complet des déploiements. | Projets locaux et en ligne réunis, quel que soit l'hébergeur. |
| Gestionnaires de projets d'éditeur (VS Code Project Manager…) | Intégrés à l'éditeur. | État git, sauvegarde, statistiques et docs hors de l'éditeur. |

## Indicateurs de réussite
- L'auteur l'ouvre chaque jour et n'a plus de projet « perdu » (indicateur « À sauvegarder » à zéro).
- Aucun indicateur public mesuré pour l'instant.
