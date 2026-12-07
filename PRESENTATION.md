---
type: Présentation
maj: 2026-12-07
---
# Dashboard projets

> Un tableau de bord local qui réunit tous les projets d'un développeur sur une seule page, pour les lancer, les suivre et savoir où en est chacun.

## Le problème
Quand on mène beaucoup de projets personnels en parallèle, on perd vite le fil : quel projet tourne sur quel port, lequel est en ligne, lequel n'a pas été touché depuis un mois, où sont les modifications jamais poussées. Ces informations sont éparpillées entre le terminal, git, l'hébergeur et sa mémoire. Le dashboard les rassemble et les met à jour tout seul.

## Pour qui
- D'abord son auteur, qui l'utilise pour ses propres projets.
- Plus largement, un développeur qui a de nombreux projets locaux sur macOS, Linux ou Windows (le README est écrit pour être suivi par quelqu'un d'autre).

## Ce que fait l'application
- **Cartes de projets** trouvées automatiquement dans les dossiers indiqués, grâce à un petit fichier `project.yaml` par projet (nom, stade, commande de lancement, port, adresse en ligne, prochaines étapes).
- **Lancer et arrêter** un projet en un clic, avec ses logs ; détection d'un projet lancé ailleurs (port testé toutes les 2 secondes).
- **Ouvrir** la version locale, la version en ligne, l'éditeur de code, ou Claude Code dans le dossier du projet.
- **État git** : branche, dernier commit, fichiers modifiés, lien vers le dépôt.
- **Sauvegarde** : signale les projets sans git, sans dépôt distant, avec des commits non poussés ou des modifications anciennes non commitées.
- **En ligne et déploiements** : vérifie l'adresse en ligne chaque minute et affiche le dernier déploiement en production sur Netlify ou Vercel.
- **Statistiques** : projets actifs, dormants, à sauvegarder, à vérifier ; activité sur 12 semaines ; langages et stacks détectés ; vue tableau triable.
- **Aperçus** : capture d'écran de chaque projet, faite avec le Chrome installé.
- **Catégories** devinées ou choisies, et vue groupée par catégorie.
- **Notes de reprise** (« où j'en étais »), gardées dans le projet.
- **Page « Docs »** : les fichiers Markdown du projet rangés par type, avec schémas Mermaid et export PDF.
- **Palette ⌘K** pour trouver et ouvrir un projet au clavier ; démarrage automatique à l'ouverture de session.

## Comment ça marche
Un serveur Node.js (18 ou plus), sans aucune dépendance à installer, lit la configuration, parcourt les dossiers à la recherche des `project.yaml` et interroge git, les ports, les sites en ligne et les API des hébergeurs. Il sert une page web en JavaScript natif (sans outil de construction) qui affiche les cartes. Il n'écoute que sur la machine (`127.0.0.1`) et n'exécute que les commandes écrites dans les `project.yaml`. Les jetons Netlify et Vercel restent sur le serveur local.

```mermaid
flowchart LR
  U["Navigateur (page du dashboard)"] --> S["Serveur local Node.js"]
  S --> CFG["Configuration et project.yaml"]
  S --> GIT["Git des projets"]
  S --> PROC["Projets lancés (ports, logs)"]
  S --> WEB["Sites en ligne"]
  S --> HOST["API Netlify et Vercel"]
  S --> CHROME["Chrome (aperçus et PDF)"]
  S --> DOCS["Fichiers Markdown des projets"]
```

## Où en est le projet
- Stade : **MVP**, version 0.4.0. L'outil est utilisé au quotidien (il tourne sur `http://localhost:4321/`).
- L'historique git commence le 6 novembre 2026 (version 0.4.0 déjà avancée, puis modules, déploiements Netlify et Vercel, catégories, bouton Claude Code, page Docs). Un mois de travail en plus est livré le 7 décembre 2026 : fiches projet et recherche dans la page Docs, formulaire d'écriture du `project.yaml`, auto-contrôle avec page de panne et redémarrage, groupes et « Tout arrêter », notification système, notes de reprise et « À reprendre », guide de sauvegarde, projets non suivis, ciel de constellations, thème clair ou sombre, modèles de docs (`templates/`).
- Des tests automatiques existent (`npm test`, 16 fichiers de tests, 55 tests au 7 décembre 2026).
- Certaines fonctions sont limitées à un système : « Arrêter » sur macOS et Linux, bouton Claude Code sur macOS ; les aperçus demandent Node 22.

## Prochaines étapes
- Refonte de l'interface : vues Aujourd'hui, Tous les projets, fiche projet et Docs (maquette validée le 07/12/2026).
- Compléter les `project.yaml` des projets suivis, dont beaucoup ont encore des champs « à vérifier » ou « à remplir ».
