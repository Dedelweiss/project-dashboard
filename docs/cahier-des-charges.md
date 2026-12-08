---
type: Cahier des charges
maj: 2026-12-08
---
# Cahier des charges

> Un tableau de bord local qui trouve tous les projets d'un développeur, permet de les lancer et de les arrêter, et montre d'un coup d'œil où en est chacun (stade, git, sauvegarde, version en ligne, docs).

## Contexte et objectif
Un développeur qui mène de nombreux projets personnels perd le fil : quel projet tourne sur quel port, lequel est en ligne, lequel dort depuis un mois, où traînent des modifications jamais poussées. Ces informations sont dispersées entre le terminal, git, l'hébergeur et la mémoire. Le dashboard les rassemble sur une page locale, les met à jour seul et donne les actions courantes en un clic. Détail du produit : [PRESENTATION.md](../PRESENTATION.md).

## Utilisateurs et cas d'usage
| Utilisateur | Ce qu'il veut faire |
|---|---|
| L'auteur, au quotidien | Voir tous ses projets, en lancer un, ouvrir sa version locale ou en ligne, reprendre là où il s'était arrêté. |
| L'auteur, en fin de session | Repérer ce qui n'est pas sauvegardé (pas de git, pas de remote, commits non poussés, modifications anciennes). |
| L'auteur, pour présenter un projet | Ouvrir la fiche d'un projet et ses documents, en exporter un PDF. |
| Un autre développeur (macOS, Linux, Windows) | Installer l'outil en suivant le [README](../README.md) et y brancher ses propres dossiers. |

## Fonctionnalités
| Fonction | Description | Priorité | État |
|---|---|---|---|
| Découverte des projets | Scan des dossiers `roots` à la recherche de `project.yaml` ; projets déclarés dans la config. | indispensable | fait |
| Lancer, arrêter, logs | Commande `start` du projet, 400 dernières lignes de sortie ; arrêt d'un projet lancé ailleurs s'il tourne dans son dossier (macOS, Linux). | indispensable | fait |
| Détection « en cours » | Port testé toutes les 2 secondes. | indispensable | fait |
| Ouvrir | Version locale, version en ligne, éditeur (`vscode`, `cursor`, `windsurf`), Claude Code dans Terminal (macOS). | indispensable | fait |
| État git | Branche, dernier commit, fichiers modifiés, lien vers le dépôt. | indispensable | fait |
| Sauvegarde et guide de sauvegarde | Alertes « Pas de git », « Aucun remote », commits non poussés, modifications de plus de 7 jours ; commande à copier d'un clic pour chaque cas ; « Lancer dans Terminal » pour les cas sans décision (push, création du dépôt distant). | indispensable | fait |
| En ligne et déploiements | Adresse en ligne vérifiée chaque minute (404/410 = « Introuvable ») ; dernier déploiement en production Netlify ou Vercel. | utile | fait |
| Vue « Aujourd'hui » | Bandeau de crêtes (une par projet, d'après les commits des 12 semaines), date et phrase de résumé, « Reprendre là où j'en étais », autres projets par stade, « À mettre à l'abri ». | indispensable | fait |
| Vue « Tous les projets » | Tableau triable (projet, stade, 12 semaines, dernier commit, non sauvegardé, suite prévue, actions) avec menu ⋯ ; vue mémorisée, `/#tous` et `/#aujourdhui`. | indispensable | fait |
| Statistiques | Projets actifs, dormants, à sauvegarder, à vérifier ; activité sur 12 semaines ; langages (projets qui les utilisent, dépliables avec part et lignes) et stacks ; repliées sous « Statistiques ». | utile | fait |
| Aperçus | Capture d'écran de chaque projet avec le Chrome installé (Node 22), visible dans la fenêtre d'aperçu. | utile | fait |
| Catégories | Devinées d'après tags et description, ou choisies dans le tableau ; tableau groupé. | utile | fait |
| Notes de reprise | « Où j'en étais », stockées dans `.reprise.md` du projet (50 entrées au plus). | utile | fait |
| Page Docs et fiches projet | Markdown des projets rangé par type, recherche plein texte, schémas Mermaid, export PDF et Markdown. | utile | fait |
| Palette ⌘K et raccourcis clavier | Trouver et ouvrir un projet au clavier ; `a`, `t`, `/`, `j`, `k`. | utile | fait |
| Démarrage automatique | launchd (macOS) ou systemd (Linux). | utile | fait |
| Auto-contrôle et redémarrage | Bandeau et bouton « Redémarrer » si le serveur perd l'accès à ses fichiers ; relance seule après trois échecs. | utile | fait |
| Groupes et « Tout arrêter » | Lancer un groupe de projets d'un clic ; arrêter tout ce que le dashboard a lancé. | utile | fait |
| Notifications | Notification système (macOS) quand un projet lancé s'arrête avec une erreur. | utile | fait |
| Projets non suivis et formulaire `project.yaml` | Dossiers sans `project.yaml` signalés ; création ou modification de la fiche depuis la page. | utile | fait |
| Thème clair / sombre | Sombre par défaut ; suit le système, ou forcé par un bouton (mémorisé dans le navigateur). | utile | fait |

## Règles métier
- Un projet est un dossier contenant un `project.yaml`, trouvé dans les `roots` jusqu'à la profondeur `scanDepth`, ou déclaré dans `projects` de la configuration.
- `stage: archivé` retire le projet de « Tous » et des statistiques, sans le supprimer.
- « Arrêter » ne tue un processus que s'il écoute sur le `port` du projet **et** tourne dans le dossier du projet ; sinon l'action est refusée avec une explication.
- Sauvegarde : une modification compte comme ancienne au-delà de 7 jours ; un `project.yaml` non suivi par git n'est pas une modification. Le dashboard ne fait jamais `git fetch`, `commit` ni `push`.
- Catégorie : le choix fait dans le tableau passe avant la clé `category:` du `project.yaml`, qui passe avant la catégorie devinée.
- Docs : seuls les `.md` de la racine, les `README.md` des sous-dossiers directs et ceux des dossiers `docs/`, `doc/`, `documentation/`, `spec/`, `specs/`, `marketing/`, `commercial/`, `business/`, `design/` (3 niveaux) sont lus ; `CLAUDE.md`, `AGENTS.md`, `CHANGELOG.md`, `LICENSE.md`, `CONTRIBUTING.md` et `.reprise.md` sont ignorés. Le type vient du front matter `type:`, sinon du nom et du titre.
- « Reprendre là où j'en étais » : projets touchés depuis moins de trois semaines, hors pause et archives, trois au plus.
- Claude Code est lancé sans `ANTHROPIC_API_KEY` ni `ANTHROPIC_AUTH_TOKEN` : toujours par l'abonnement claude.ai.

## Contraintes
- **Techniques** : Node.js 18 ou plus, sans aucune dépendance npm ; front en modules JavaScript natifs, sans outil de construction. Serveur limité à `127.0.0.1`, requêtes acceptées seulement par `localhost`, en-tête obligatoire pour les actions de lancement. N'exécute que les commandes écrites dans les `project.yaml`. Aperçus et PDF : Node 22 et un navigateur Chromium installé. Fonctions limitées à un système : « Arrêter » (macOS, Linux), Claude Code et notifications (macOS).
- **Légales** : aucune particulière. Les bibliothèques embarquées (marked, DOMPurify, Mermaid) sont listées avec leurs licences dans `public/vendor/README.md`. Les jetons Netlify et Vercel restent sur le serveur local.
- **Budget et délais** : projet personnel, sans budget ni échéance.

## Critères d'acceptation
- [ ] `npm start` ouvre la page sur `http://localhost:4321` sans `npm install` préalable.
- [ ] Un projet avec un `project.yaml` dans un dossier `roots` apparaît dans le tableau au rafraîchissement suivant.
- [ ] « Lancer » démarre le projet, ses logs s'affichent, et sa ligne passe « en cours » ; « Arrêter » l'arrête.
- [ ] Un projet sans remote ou avec des commits non poussés est compté dans « À sauvegarder ».
- [ ] La fiche d'un projet s'exporte en PDF.
- [ ] `npm test` passe (58 tests).

## Hors périmètre
- Hébergement en ligne ou accès depuis une autre machine : l'outil reste local.
- Écritures git (commit, push, fetch) : le dashboard propose les commandes, il ne les lance pas.
- Gestion multi-utilisateur, comptes, droits.
- Exécution de commandes autres que celles des `project.yaml`.
