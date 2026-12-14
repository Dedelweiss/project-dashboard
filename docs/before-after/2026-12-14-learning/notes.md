# Page Formations : le registre

Passe du 14/12/2026, direction « A, le registre », avec la récompense « diplôme » de la direction C.

## Avant
- Le bilan était une phrase de fractions, avec un « 0/0 microcredentials » faux (l'IBM était classé `course`).
- La page faisait 4 142 px de haut sur ordinateur et 6 980 px au téléphone : les 71 étapes étaient toutes dépliées.
- La « Prochaine étape » était la première du fichier, perdue dans sa carte, sans bouton pour ouvrir le cours.
- Les certifications, les badges et les cours avaient la même carte. Une crête de 96 px par carte ne disait rien à 0 %.
- « Obtenu » occupait le haut de la page pour dire « Rien encore ». Il fallait environ 71 Tab pour traverser les cases.

## Ce qui a changé
- **Bilan** : les étapes faites et les certifications et badges obtenus, en chiffres. La date de la dernière avancée. Une barre unique où chaque formation occupe une longueur égale à son nombre d'étapes.
- **Ensuite** : la formation sur laquelle tu as travaillé le plus récemment, son étape, « Ouvrir le cours » et « Marquer comme fait ». C'est le seul accent orange de la page. Quand toutes les étapes sont faites, le bloc propose « J'ai la certification » ou « J'ai le badge ».
- **Registre** : les formations sont rangées par catégorie (champ `category` de `learning.json`). Chaque ligne donne une marque, le titre, le type et l'organisme, une case par étape, le compte, le prochain pas et « Ouvrir ». Les étapes se déplient sous la ligne, et l'état déplié est gardé.
- **Trois formes** : carré plein pour une certification passée en examen, carré creux pour un badge de fin de cours, point pour un cours sans badge.
- **Clavier** : `j`/`k` pour changer de ligne, `Entrée` pour déplier, `x` pour cocher l'étape suivante (avec « Annuler » dans le bandeau), `o` pour ouvrir le cours.
- **Récompense** : le diplôme se compose seul à l'écran, en un peu moins d'une seconde. On voit le type, le titre en grand, un filet orange qui se trace, l'organisme et le code, la date longue et le lien Credly. En fermant, la page descend jusqu'au diplôme, rangé dans « Obtenu ». Sans animation si `prefers-reduced-motion`.
- **Obtenu** : en bas de page, en petits diplômes du plus récent au plus ancien, avec un cadre double pour une certification, en pointillés pour un badge, simple pour un cours. Caché tant qu'il est vide.
- **Données** : l'IBM passe de `course` à `badge`, et chaque formation reçoit `category: "IA"`. L'API n'a pas changé.

## Mesures
- Hauteur : 4 142 → 1 198 px à 1440 ; 6 980 → 1 836 px à 390.
- Pas de défilement horizontal à 390, 760, 1150 et 1440. Stylelint-scales sans écart, 87 tests passent.
- `reward-desktop.jpeg` : la récompense d'une certification (données de test, pas les vraies).

## Reste
- Ajouter les formations des autres catégories (freelance, Asie, vidéo) quand Lucas les aura choisies.
- L'en-tête de navigation prend trois lignes au téléphone (commun à toutes les pages, voir la passe du 09/12).
