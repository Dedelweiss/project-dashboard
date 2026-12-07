# Brief : les 6 pages standard d'un projet

Chaque projet a exactement ces 6 pages, à ces chemins, au plan de leur modèle (dossier `~/Documents/Perso/Projects/project-dashboard/templates/`) :

| # | Page | Chemin | Modèle |
|---|---|---|---|
| 1 | Présentation | `PRESENTATION.md` | PRESENTATION.template.md (existe déjà, ne pas réécrire) |
| 2 | Guide technique | `README.md` | README.template.md (existe déjà, ne pas réécrire) |
| 3 | Cahier des charges | `docs/cahier-des-charges.md` | cahier-des-charges.template.md |
| 4 | Design | `docs/design.md` | design.template.md |
| 5 | Feuille de route | `docs/feuille-de-route.md` | feuille-de-route.template.md |
| 6 | Marketing | `docs/marketing.md` | marketing.template.md |

Votre travail : les pages 3 à 6, plus la section « Documentation » du README mise à jour avec les liens vers ces pages.

## Rédiger une page
1. Lire le modèle, puis le projet réel : code, `project.yaml`, PRESENTATION.md, README.md, autres docs, `git log` (dates des jalons et des décisions).
2. Écrire la page avec **toutes les sections ## du modèle, dans l'ordre, avec les mêmes titres**. Retirer le commentaire `<!-- -->` du modèle. Front matter `type:` du modèle et `maj: 2026-11-20`. `# Titre` exactement comme le modèle (« Cahier des charges », « Design », « Feuille de route », « Marketing »). Une ligne `> résumé` propre au projet.
3. Le Cahier des charges décrit le produit tel qu'il est et tel qu'il est prévu (rétro-documentation à partir du code : état « fait » pour ce qui existe). Le Design se relève dans le CSS, le thème, les composants (vraies couleurs, vraies polices). La Feuille de route reprend les dates du `git log` ; « Prochaines étapes » = `next` du `project.yaml` (complétés si besoin par la PRESENTATION).
4. Une section sans contenu vérifiable : une ligne qui le dit (« Aucune règle métier particulière. », « Pas de maquette. »). **N'inventez rien** ; ce qui est supposé se marque « (à vérifier) ». Aucune valeur secrète.

## Page sans objet
Si une page n'a vraiment pas de sens (typiquement le Marketing d'un projet privé entre amis ou d'un exercice d'apprentissage), écrivez seulement :
```
---
type: <type du modèle>
maj: 2026-11-20
statut: sans objet
---
# <Titre du modèle>

> Sans objet : <raison en une phrase>.
```
À utiliser avec parcimonie : un projet qui vise un public (même gratuit) a un Marketing.

## Fichier déjà présent au même chemin
- S'il traite bien le sujet de la page : le restructurer au plan du modèle **sans rien perdre** (contenu en plus rangé en ### sous la bonne section, ou dans une section finale « ## Annexes »).
- S'il traite d'autre chose (ex. un `docs/design.md` qui parle de choix de librairies) : le renommer avec `git mv` vers un nom explicite, mettre à jour les liens qui pointent vers lui, puis écrire la page.
- Une autre doc du projet couvre déjà le sujet en détail (ex. `DESIGN_DIRECTION.md`, `docs/roadmap.md`) : la page standard en fait la synthèse au plan du modèle et renvoie vers elle (« Détail : [DESIGN_DIRECTION.md](../DESIGN_DIRECTION.md) »). Ne pas déplacer ni réécrire ce document.

Liens : depuis `docs/`, les fichiers racine se lient en `../README.md`.

## Rédaction
Français, « vous » ou impersonnel, ton professionnel, phrases courtes ; tableaux pour les listes à plusieurs attributs. Longueur proportionnée au projet : un petit projet archivé tient en quelques lignes par section.

## Git
Seulement si le dossier est un dépôt git. Notez `git status --porcelain` avant. Ne commitez pas un fichier .md qui était déjà modifié avant votre passage (le signaler). À la fin :
`git add <vos fichiers>` puis `git commit -m "Docs: standard pages (specification, design, roadmap, marketing)" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- <vos fichiers et renommages>`. Branche courante, pas de push. Pas d'appel `claude -p` ni d'API IA.

## Rapport final (court)
Par projet : pages créées / restructurées / sans objet (avec la raison), renommages, hash du commit, et les « (à vérifier) » laissés.
