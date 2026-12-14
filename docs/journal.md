---
type: Suivi
maj: 2026-12-14
---
# Journal

> Les nouveautés du dashboard, la plus récente en haut. Il les affiche lui-même dans son Journal et dans « Quoi de neuf ».

## 2026-12-14 Page « Formations »

Une nouvelle page, `/learning.html`, suit vos cours et certifications : un registre par catégorie, une ligne par formation, étapes dépliables. Le bloc « Ensuite » (seul en orange) reprend la formation travaillée le plus récemment ; au clavier, `x` coche l'étape suivante et `o` ouvre le cours. Une formation obtenue rejoint la liste « Obtenu », présentée en diplômes. Les données sont dans `learning.json` (modèle `learning.example.json`), lu aussi par Jarvis.

## 2026-12-09 Page « Avant / après »

Une nouvelle page, `/before-after.html`, est accessible par le lien « Avant / après » de l'en-tête. Elle réunit les captures des passes de design rangées dans `docs/before-after/<date>-<sujet>/` de chaque projet : bureau puis téléphone, comparées par un curseur (souris ou flèches du clavier, collé en haut au défilement) ou côte à côte. Le choix est gardé d'une visite à l'autre, et les notes de la passe se déplient sous les images.

## 2026-12-09 Passe Impeccable : Aujourd'hui, palette et téléphone

Sur « Aujourd'hui », « Activité des 12 dernières semaines » reste en tête et compacte : les crêtes des projets lancés sont orange, celles des sites en ligne claires avec un petit cercle après le nom, et le résumé à droite suit la souris (au téléphone, le graphique passe sous « Reprendre là où j'en étais ») ; le premier projet à reprendre est affiché d'office et la touche `c` lance « Reprendre avec Claude », le seul bouton plein de l'écran. L'orange ne signale plus que ce qui tourne ; les problèmes de sauvegarde passent en rouge avec un losange. Dans la palette ⌘K, Entrée ouvre seulement ; ⌥↵ lance Claude, ⌃↵ le projet, ⇧↵ la version en ligne, ⌘↵ la note. Docs et Journal ont le même bouton de thème et les touches `a` et `t` que la page principale, et le tableau « Tous les projets » devient une ligne empilée par projet sous 720 px. Comparaison en images dans `docs/before-after/2026-12-09-impeccable/`.

## 2026-12-08 Tri au clavier et « Quoi de neuf » regroupé

Dans le tableau « Tous les projets », chaque en-tête triable est un bouton : Entrée ou Espace trie la colonne, une deuxième pression inverse l'ordre, et le focus reste dessus malgré le rafraîchissement automatique. Sur « Aujourd'hui », « Quoi de neuf » affiche une ligne par projet et par jour (titre du billet du jour, sinon résumé des commits, suivi de « (et N autres) »). Les tuiles « Actifs cette semaine » et « Dormants » comptent désormais d'après le dernier vrai travail, comme « À reprendre ».

## 2026-12-08 « À reprendre » ignore les passes de doc

Dans « Aujourd'hui », le bloc « À reprendre » date un projet par son dernier vrai travail, plus par son dernier commit. Les commits dont le message commence par `Docs:` et les modifications non commitées de fichiers `.md`, de `project.yaml` ou de `docs/` ne comptent plus, car une passe de doc touche tous les projets d'un coup. Le tri du tableau, les crêtes et la colonne « Dernier commit » restent inchangés. Même règle que la skill `/pickup`.

## 2026-12-08 Guide de sauvegarde : copier d'un clic, lancer dans Terminal

Dans le guide de sauvegarde, un clic sur le texte de la commande la copie ; le bouton « Copier la commande » a disparu. Un nouveau bouton « Lancer dans Terminal » apparaît pour les seuls cas sans décision : commits non poussés (`git push --all -u origin`) et absence de dépôt distant (`gh repo create <dossier> --private --source . --push`). Les commits passent toujours par « Ouvrir dans Claude ».

Le tableau « Tous les projets » ne déborde plus à droite, et le contour orange des lignes et des cartes « Aujourd'hui » n'apparaît plus qu'au clavier.

## 2026-12-08 Un journal des nouveautés

Le dashboard a maintenant une page **Journal** (dans l'en-tête, à côté de Docs) : jour par jour, ce qui a bougé dans chaque projet, avec les commits, les docs créées ou mises à jour, les changements de stade et les nouveaux projets, lus dans git.

Quand un projet a un fichier `docs/journal.md`, ses billets passent en tête de leur journée : c'est là qu'on explique un changement en français, pour quelqu'un qui n'a pas lu les commits. L'agent `doc-projet` en écrit un à chaque évolution visible.

Sur « Aujourd'hui », le bloc **Quoi de neuf** reprend les cinq dernières nouveautés, et le nombre à côté de « Journal » compte ce qui est arrivé depuis la dernière lecture.

## 2026-12-08 Les langages projet par projet

Dans « Tous les projets », sous Statistiques, chaque langage se déplie pour montrer les projets qui l'utilisent, avec sa part dans chacun et son nombre de lignes.
