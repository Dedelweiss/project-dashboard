---
type: Technique
maj: 2026-12-09
---
# Installer le dashboard chez soi

> Pour installer le dashboard sur son propre ordinateur (Windows, macOS ou Linux) et y voir ses projets. Les étapes sont communes ; un encadré par système indique seulement ce qui change.

Compter 15 minutes. Le dashboard tourne uniquement sur votre ordinateur (http://localhost:4321) : rien n'est envoyé sur internet, et aucune autre machine du réseau ne peut l'ouvrir.

## 1. Installer Node.js et Git

Il faut **Node.js 18 ou plus récent** (le dashboard n'a aucune autre dépendance, pas de `npm install`) et **Git** (pour l'état des dépôts et les dates de travail).

**Windows** : ouvrir PowerShell et taper :
```powershell
winget install OpenJS.NodeJS.LTS
winget install Git.Git
```
Fermer puis rouvrir PowerShell pour que `node` et `git` soient reconnus. Sans `winget` : installeurs sur https://nodejs.org (version LTS) et https://git-scm.com.

**macOS** : avec Homebrew, `brew install node git` ; sinon l'installeur de https://nodejs.org (Git est proposé au premier `git` tapé dans le Terminal).

**Linux** : `sudo apt install nodejs npm git` (Debian, Ubuntu) ou l'équivalent de votre distribution ; vérifier que `node --version` donne 18 ou plus.

Vérifier :
```bash
node --version   # v18 ou plus
git --version
```

## 2. Récupérer le code

Avec un fork sur GitHub (vous suivrez ensuite les mises à jour) :
```bash
git clone https://github.com/<votre-compte>/project-dashboard.git
cd project-dashboard
```
Avec une archive `.zip` : la décompresser où vous voulez, puis ouvrir un terminal dans le dossier.

## 3. Lancer une première fois

```bash
npm start
```
Le terminal affiche l'adresse ; ouvrir http://localhost:4321. Au premier lancement, le fichier `dashboard.config.json` est créé à partir de l'exemple : la page est vide tant qu'il n'indique pas vos dossiers. Laisser le terminal ouvert (le fermer arrête le dashboard ; `Ctrl+C` aussi).

**Windows** : si le pare-feu pose une question, vous pouvez refuser : le dashboard n'écoute que sur votre machine.

## 4. Indiquer où sont vos projets

Ouvrir `dashboard.config.json` dans un éditeur et changer `roots` : la liste des dossiers qui contiennent vos projets. Le dashboard regarde dedans sur `scanDepth` niveaux (2 par défaut).

**Windows** : `~` désigne votre dossier utilisateur (`C:\Users\<vous>`). Un chemin complet s'écrit avec des barres obliques, ou des antislashs doublés :
```json
{
  "port": 4321,
  "roots": ["~/Projets", "D:/code"],
  "scanDepth": 2,
  "editorScheme": "vscode",
  "projects": []
}
```

**macOS et Linux** :
```json
{
  "roots": ["~/Projets", "~/Documents/code"]
}
```

`editorScheme` choisit l'éditeur ouvert par le bouton « Éditeur » : `vscode`, `cursor`, `vscodium`… Le fichier est relu à chaque rafraîchissement : pas besoin de relancer.

Les autres réglages (groupes de projets lancés ensemble, jetons Netlify et Vercel, aperçus) sont décrits dans le [guide](guide.md).

## 5. Décrire un projet (facultatif mais utile)

Un projet apparaît dès qu'il est dans un des dossiers de `roots`. Pour avoir son stade, ses prochaines étapes et le bouton « Lancer », copier `project.example.yaml` à la racine du projet sous le nom `project.yaml` et le remplir. Seul `name` est utile au départ ; ajouter ensuite `start` (la commande qui lance le projet, par exemple `npm run dev`) et `port`.

## 6. Le lancer tout seul au démarrage (facultatif)

**macOS et Linux** :
```bash
npm run agent:install     # agent launchd (macOS) ou service systemd utilisateur (Linux)
npm run agent:status
npm run agent:uninstall   # pour revenir en arrière
```
Sur macOS, si la page indique qu'un dossier est inaccessible : `System Settings → Privacy & Security → Files and Folders` (ou `Full Disk Access`) et autoriser `node`.

**Windows** : pas de commande intégrée. Créer dans le dossier du dashboard un fichier `start-dashboard.cmd` contenant :
```bat
@echo off
cd /d "%~dp0"
start "Dashboard" /min cmd /c npm start
```
Puis `Win + R`, taper `shell:startup`, et y placer un raccourci vers ce fichier (clic droit sur le fichier, `Afficher plus d'options → Créer un raccourci`, puis déplacer le raccourci). Le dashboard démarre réduit dans la barre des tâches à chaque ouverture de session.

## 7. Récupérer les mises à jour

Avec un fork : bouton `Sync fork` sur la page GitHub de votre fork, puis dans le dossier :
```bash
git pull
```
Relancer le dashboard ensuite (`Ctrl+C` puis `npm start`, ou redémarrer la session si le démarrage est automatique). Votre `dashboard.config.json` n'est pas versionné : une mise à jour ne le touche pas.

## Ce qui marche selon le système

| Fonction | Windows | macOS | Linux |
|---|---|---|---|
| Liste des projets, état git, stats, docs, journal, avant/après | oui | oui | oui |
| Lancer et arrêter un projet depuis le dashboard | oui | oui | oui |
| Aperçus des sites (captures) | oui, avec Chrome ou Edge | oui | oui, avec Chrome ou Chromium |
| Arrêter un projet lancé ailleurs (hors dashboard) | non | oui | oui, si `lsof` est installé |
| « Reprendre avec Claude » et guide de sauvegarde dans un terminal | non (macOS seulement) | oui | non |
| Notifications système | non | oui | non |
| Démarrage automatique intégré | non (raccourci, étape 6) | oui | oui |

Si Chrome est installé à un endroit inhabituel, indiquer son chemin dans `chromePath` de la config.

## En cas de souci

- **La page est vide** : `roots` ne pointe pas vers le bon dossier, ou les projets sont plus profonds que `scanDepth`.
- **« Le port 4321 est déjà utilisé »** : le dashboard tourne sans doute déjà (ouvrir http://localhost:4321) ; sinon un autre programme occupe ce port, changer `port` dans la config.
- **`node` n'est pas reconnu** (Windows) : fermer et rouvrir PowerShell après l'installation.
- **Un projet ne se lance pas** : ouvrir ses `Logs` depuis sa ligne ; la commande `start` de son `project.yaml` doit marcher telle quelle dans un terminal ouvert dans son dossier.
