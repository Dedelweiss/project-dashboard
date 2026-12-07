# Brief : harmoniser les docs d'un projet

Modèles : `~/Documents/Perso/Projects/project-dashboard/templates/` (README.template.md, PRESENTATION.template.md, DOC.template.md). Lisez-les d'abord. Exemple de PRESENTATION déjà conforme : `~/Documents/Perso/Projects/project-dashboard/PRESENTATION.md`.

Pour chaque projet confié :

1. **Comprendre le projet réel** : lire `project.yaml`, `package.json` (ou équivalent), l'arborescence, les scripts, les fichiers de config (`.env.example`…), `git log --oneline | head`, et les docs existantes. CLAUDE.md / AGENTS.md peuvent servir de source mais ne se modifient pas.
2. **README.md** : le (ré)écrire au plan exact de README.template.md (mêmes sections ##, même ordre, tableau « En bref »). Remplacer tout README par défaut (Next.js, Expo, Create React App…) ou vide. Si un README existant contient du contenu utile, **ne rien perdre** : le ranger en ### sous la bonne section (guide d'utilisation détaillé → Utilisation ; règles de sécurité → Configuration ou Architecture, etc.). Si le contenu détaillé dépasse ~250 lignes, déplacez le guide dans `docs/guide.md` (en-tête DOC) et faites un lien.
3. **PRESENTATION.md** : s'il existe, vérifier qu'il suit le modèle (ajouter `maj:` au front matter, une ligne « > » sous le titre, stade identique au `project.yaml`) ; corriger seulement les écarts. S'il manque, l'écrire au modèle.
4. **Autres docs** (`docs/**/*.md`, `SPEC.md`, `README_*.md`, `DESIGN_*.md`, `REPRISE.md`…) : ajouter l'en-tête de DOC.template.md (front matter `type:` + `maj:`, `# Titre` explicite, ligne `> résumé`). Ne pas réécrire le corps, sauf titres de niveaux incohérents. Ne pas toucher à : CLAUDE.md, AGENTS.md, CONTRIBUTING.md, CHANGELOG.md, LICENSE.md, REVUE.md (généré), NOTICE.md, `.reprise.md`, ni aux fichiers sous node_modules, build, vendor, etc.
5. **`maj:`** = 2026-11-20 pour un fichier réécrit ou créé ; pour un fichier où vous n'ajoutez que l'en-tête, la date du dernier commit qui l'a modifié (`git log -1 --format=%cs -- <fichier>`), ou sa date de modification si le fichier n'est pas suivi par git.

Règles de rédaction :
- Français, **« vous » ou impersonnel**, ton professionnel, phrases courtes. Noms de commandes, fichiers et code tels quels.
- **N'inventez rien** : chaque commande, port, variable, URL doit venir du code ou de la config. Ce qui n'est pas vérifiable se marque « (à vérifier) ». Aucune valeur secrète (clé, mot de passe, jeton) dans les docs : seulement le nom de la variable.
- Les liens de la section « Documentation » pointent vers des fichiers qui existent.

Git (seulement si le dossier est un dépôt git) :
- Avant toute modification, notez `git status --porcelain`. Un fichier .md **déjà modifié** avant votre passage (statut ` M`) : vous pouvez l'harmoniser mais ne le commitez pas ; signalez-le.
- À la fin : `git add <vos fichiers .md>` puis `git commit -m "Docs: harmonise README, PRESENTATION and document headers" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- <vos fichiers .md>` (la forme `-- <chemins>` ne commite que ces fichiers ; ne touchez à rien d'autre de l'index). Restez sur la branche courante, ne poussez pas.

Rapport final (court) : par projet, fichiers créés / modifiés, hash du commit (ou « pas de commit » et pourquoi), et la liste des « (à vérifier) » laissés, qui sont des questions pour l'auteur.
