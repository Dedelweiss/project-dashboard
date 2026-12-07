---
type: Feuille de route
maj: 2026-12-07
---
# Feuille de route

> Utilisé au quotidien en MVP 0.4.0 ; prochain cap : la refonte de l'interface (maquette validée le 07/12/2026), puis compléter les fiches des projets suivis.

## Où en est le projet
- Stade : **mvp**, au 2026-11-20 (version 0.4.0 dans `package.json`).
- Ce qui marche : découverte des projets, lancer / arrêter, état git et sauvegarde, en ligne et déploiements, statistiques, aperçus, catégories, page Docs avec fiches et PDF, palette ⌘K, démarrage automatique. 16 fichiers de tests, 55 tests (`npm test`).
- Ce qui manque : la refonte de l'interface. Plusieurs `project.yaml` de projets suivis ont encore des champs « à vérifier ».

## Jalons
| Jalon | Contenu | Date | État |
|---|---|---|---|
| Version 0.4.0 | Premier commit, reprise d'une version déjà avancée : cartes, lancer / arrêter, git, en ligne, statistiques, aperçus. | 2026-11-06 | atteint |
| Code en modules | Serveur et page découpés en modules, sans changement de comportement. | 2026-11-06 | atteint |
| Déploiements | Dernier déploiement Netlify et Vercel ; site introuvable (404/410) signalé. | 2026-11-06 | atteint |
| Tuiles et catégories | Tuiles de statistiques cliquables, « À vérifier », catégories devinées ou choisies, vue groupée. | 2026-11-06 | atteint |
| Claude Code | Bouton qui ouvre Claude Code dans Terminal, dans le dossier du projet. | 2026-11-06 | atteint |
| Page Docs | Markdown par type, Mermaid, export PDF, fiches projet, recherche plein texte. | 2026-11-06 | atteint |
| Fiabilité et confort | Auto-contrôle et redémarrage, groupes, tout arrêter, notifications, projets non suivis, formulaire `project.yaml`, ciel, « À reprendre », thème. | 2026-12-07 | atteint |
| Pages standard des projets | Six pages par projet (modèles dans `templates/`), lues par la page Docs. | à fixer | en cours |

## Prochaines étapes
1. Refonte de l'interface : vues Aujourd'hui, Tous les projets, fiche projet et Docs (maquette validée le 07/12/2026).
2. Compléter les champs « à vérifier » des `project.yaml`.

## Décisions prises
| Date | Décision | Raison |
|---|---|---|
| 2026-11-06 | Aucune dépendance npm, Node 18 ou plus. | Installer et lancer sans `npm install` (README). |
| 2026-11-06 | Front en modules JavaScript natifs, sans outil de construction. | Tout est servi tel quel ; un module par responsabilité. |
| 2026-11-06 | Serveur limité à `127.0.0.1` et aux commandes des `project.yaml`. | Sécurité : outil local qui lance des commandes. |
| 2026-11-06 | marked, DOMPurify et Mermaid copiés dans `public/vendor/`. | Rendu Markdown sûr et schémas sans dépendance réseau ni installation. |
| 2026-11-06 | Claude Code lancé sans `ANTHROPIC_API_KEY`. | Passer par l'abonnement claude.ai, jamais par une facturation à l'usage. |
| 2026-11-06 | Le dashboard ne commite ni ne pousse jamais lui-même. | Il signale et propose la commande ; l'utilisateur garde la main. |
| 2026-11-06 | Type d'un document fixé par le front matter `type:`. | Ranger les docs de façon fiable sur la page Docs. |

## Idées en réserve
- Bouton Claude Code hors macOS, et « Arrêter » sous Windows (limites actuelles, à vérifier).
- Aucune autre idée notée.
