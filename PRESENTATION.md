---
type: Présentation
maj: 2026-12-14
---
# Dashboard projets

> Un tableau de bord local qui réunit tous les projets d'un développeur sur une seule page, pour les lancer, les suivre et savoir où en est chacun.

## Le problème
Quand on mène beaucoup de projets personnels en parallèle, on perd vite le fil : quel projet tourne sur quel port, lequel est en ligne, lequel n'a pas été touché depuis un mois, où sont les modifications jamais poussées. Ces informations sont éparpillées entre le terminal, git, l'hébergeur et sa mémoire. Le dashboard les rassemble et les met à jour tout seul.

## Pour qui
- D'abord son auteur, qui l'utilise pour ses propres projets.
- Plus largement, un développeur qui a de nombreux projets locaux sur macOS, Linux ou Windows (le README est écrit pour être suivi par quelqu'un d'autre).

## Ce que fait l'application
- **Une liste de projets** trouvés automatiquement dans les dossiers indiqués, grâce à un petit fichier `project.yaml` par projet (nom, stade, commande de lancement, port, adresse en ligne, prochaines étapes), présentée en deux vues : « Aujourd'hui » et « Tous les projets ».
- **Lancer et arrêter** un projet en un clic, avec ses logs ; détection d'un projet lancé ailleurs (port testé toutes les 2 secondes).
- **Ouvrir** la version locale, la version en ligne, l'éditeur de code, ou Claude Code dans le dossier du projet.
- **État git** : branche, dernier commit, fichiers modifiés, lien vers le dépôt.
- **Sauvegarde** : signale les projets sans git, sans dépôt distant, avec des commits non poussés ou des modifications anciennes non commitées.
- **En ligne et déploiements** : vérifie l'adresse en ligne chaque minute et affiche le dernier déploiement en production sur Netlify ou Vercel.
- **Aujourd'hui** : la date, « Reprendre là où j'en étais » (Claude, ouvrir, lancer, note), l'activité des 12 dernières semaines (une crête par projet), les autres projets par stade et ce qu'il faut mettre à l'abri.
- **Tous les projets** : un tableau triable (stade, 12 semaines, dernier commit, non sauvegardé, suite prévue, actions), avec les statistiques (activité, langages dépliables par projet, stacks) repliées dessous.
- **Aperçus** : capture d'écran de chaque projet, faite avec le Chrome installé, visible dans la fenêtre d'aperçu.
- **Catégories** devinées ou choisies, et tableau groupé par catégorie.
- **Notes de reprise** (« où j'en étais »), gardées dans le projet.
- **Page « Docs »** : les projets en lignes par catégorie, leur fiche et leurs fichiers Markdown rangés par type, avec schémas Mermaid et export PDF.
- **Journal** : une page qui raconte, jour par jour, ce qui a bougé dans chaque projet (commits, docs, changements de stade, nouveaux projets) d'après git, avec les billets écrits à la main en tête ; le bloc « Quoi de neuf » d'« Aujourd'hui » en montre les cinq dernières, à raison d'une ligne par projet et par jour.
- **Avant / après** : une page qui compare les captures des passes de design de chaque projet (dossier `docs/before-after/`), par curseur ou côte à côte, avec les notes de la passe.
- **Formations** : une page qui suit les cours et certifications (registre par catégorie, étapes à cocher, bloc « Ensuite » pour la formation travaillée le plus récemment, liste « Obtenu » en diplômes) ; données dans `learning.json`, lues aussi par Jarvis.
- **Palette ⌘K** et raccourcis clavier (`a`, `t`, `/`, `j`, `k`) pour parcourir les projets ; démarrage automatique à l'ouverture de session.

## Comment ça marche
Un serveur Node.js (18 ou plus), sans aucune dépendance à installer, lit la configuration, parcourt les dossiers à la recherche des `project.yaml` et interroge git, les ports, les sites en ligne et les API des hébergeurs. Il sert une page web en JavaScript natif (sans outil de construction) qui affiche les deux vues. Il n'écoute que sur la machine (`127.0.0.1`) et n'exécute que les commandes écrites dans les `project.yaml`. Les jetons Netlify et Vercel restent sur le serveur local.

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
- L'historique git commence le 6 novembre 2026 (version 0.4.0 déjà avancée, puis modules, déploiements Netlify et Vercel, catégories, bouton Claude Code, page Docs). Un mois de travail en plus est livré le 7 décembre 2026 : fiches projet et recherche dans la page Docs, formulaire d'écriture du `project.yaml`, auto-contrôle avec page de panne et redémarrage, groupes et « Tout arrêter », notification système, notes de reprise et « À reprendre », guide de sauvegarde, projets non suivis, thème clair ou sombre, modèles de docs (`templates/`).
- Refonte de l'interface livrée (7 décembre 2026) : deux vues avec un en-tête commun, tableau à la place des cartes, fiche projet avec barre d'actions, page Docs en lignes, un seul accent orange, polices Instrument Serif, Geist et Geist Mono embarquées. La vue cartes, les aperçus sur les cartes, le ciel de constellations (clé `constellation`) et les animations d'arrivée sont supprimés.
- Des tests automatiques existent (`npm test`, 87 tests au 14 décembre 2026).
- Certaines fonctions sont limitées à un système : « Arrêter » sur macOS et Linux, bouton Claude Code sur macOS ; les aperçus demandent Node 22.
- Amélioration du 8 décembre 2026 : la vue d'ensemble et le tableau ne sont redessinés que si leur contenu change, et le focus clavier reste sur le même projet (avant, l'actualisation toutes les 2 secondes le faisait perdre). Correctifs au téléphone : plus de défilement horizontal de la page, lignes du panneau Langages plus grandes au doigt, espacement de la vue d'ensemble.
- « À reprendre » classe désormais les projets par leur dernier vrai travail (8 décembre 2026) : les commits `Docs:` et les modifications de docs ne comptent plus. Le dépôt est sauvegardé sur GitHub (dépôt privé `Dedelweiss/project-dashboard`).
- Finitions du 8 décembre 2026 : le tableau « Tous les projets » se trie au clavier (bouton dans chaque en-tête, Entrée ou Espace) ; les tuiles « Actifs cette semaine » et « Dormants » datent un projet par son dernier vrai travail, comme « À reprendre ».
- Journal livré le 8 décembre 2026 : page Journal (60 jours, filtre par projet, « Billets seulement », marque « nouveau » depuis la dernière visite), bloc « Quoi de neuf » sur « Aujourd'hui » et compteur dans l'en-tête.
- Passe Impeccable du 9 décembre 2026 (critique 27/40, 26 constats traités) : crêtes compactes en tête (orange = tourne, cercle = en ligne, résumé au survol), un seul bouton plein, palette ⌘K où Entrée ouvre seulement, lien d'évitement, vue enregistrée appliquée avant l'affichage, Docs et Journal alignés sur l'en-tête principal, tableau empilé au téléphone. Avant/après dans `docs/before-after/`. 74 tests.

- Page « Avant / après » livrée le 9 décembre 2026 : comparaison par curseur (souris ou clavier) ou côte à côte, bureau puis téléphone, notes dépliables ; lien dans la navigation des quatre pages.

- Page « Formations » livrée le 14 décembre 2026 (carré plein = certification, carré creux = badge, point = cours sans badge ; l'orange ne marque que « Ensuite ») ; ses commits ne sont pas encore poussés. Avant/après dans `docs/before-after/2026-12-14-learning/`.

## Prochaines étapes
- Ajouter les formations freelance, Asie et vidéo dans `learning.json`.
- Pousser les commits sur GitHub.
- Finir les six pages standard des projets suivis (modèles dans `templates/`).
- Compléter les `project.yaml` des projets suivis, dont beaucoup ont encore des champs « à vérifier » ou « à remplir ».
