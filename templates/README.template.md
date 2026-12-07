---
type: Technique
maj: AAAA-MM-JJ
---
# <Nom du projet>

> <Une phrase : ce que c'est et ce que ça fait.>

<!-- Le « comment » : installer, lancer, utiliser, comprendre le code, déployer.
     Le « pourquoi » est dans PRESENTATION.md : ne pas le répéter, y renvoyer.
     Les sections restent toutes, dans cet ordre. Une section sans objet dit pourquoi en une ligne
     (ex. « Pas de déploiement : appli locale uniquement. »). Les détails vont en ### sous la bonne section.
     Ton : « vous » ou impersonnel (« Lancez… »). Un fait non vérifié se marque « (à vérifier) ». -->

## En bref

| | |
|---|---|
| **Stade** | <idée · prototype · mvp · en ligne · en pause · archivé> |
| **Stack** | <langages, frameworks, base de données> |
| **Plateformes** | <web, iOS, Android, macOS…> |
| **En ligne** | <URL, ou « — »> |
| **Présentation** | [PRESENTATION.md](PRESENTATION.md) |

## Démarrer

### Prérequis
- <Outil et version minimale.>

### Installation
```bash
<commandes>
```

### Lancer
```bash
<commande>   # puis ouvrir http://localhost:<port>
```

## Utilisation
<Le parcours principal en quelques étapes. Les écrans ou fonctions détaillés en ###.>

## Architecture
<Organisation en un paragraphe, puis l'arborescence utile (pas tout le dépôt).>

```
<dossier>/   <rôle>
```

## Configuration
| Variable / fichier | Rôle | Obligatoire |
|---|---|---|
| `<NOM>` | <rôle> | <oui/non> |

## Tests et qualité
```bash
<commande de test>
```
<Ce qui est couvert, ou « Pas de tests automatiques pour l'instant. »>

## Déploiement
<Hébergeur, commande ou déclenchement, URL de production.>

## Documentation
| Document | Contenu |
|---|---|
| [PRESENTATION.md](PRESENTATION.md) | Le projet en une page : problème, public, fonctions, état. |
| [<chemin>](<chemin>) | <contenu> |
