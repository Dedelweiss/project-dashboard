# Passation

## Objectif
Dashboard local de tous les projets perso (http://localhost:4321/) : lancer, suivre, documenter, sauvegarder. Va avec la skill globale `/pickup`. Chantier en cours : passe de design Impeccable (09/12), puis une vue « Avant / après » qui regroupe les captures de tous les sites.

## État actuel
- `main` à `8d7351e` (poussé). **Passe Impeccable faite mais NON commitée** : 30 fichiers modifiés, plus `public/js/page-header.js` et `docs/before-after/`. 74 tests passent, stylelint-scales sans écart, détecteur sans alerte en dehors des polices de la signature et du faux positif `#zoom-img`.
- Critique « avant » : 27/40, 26 constats, tous traités. Rapport : `.impeccable/critique/2026-12-09T12-15-38Z__public-index-html.md`.
- Seconde critique (agent neuf) : 27/40. `doc-projet` passé (README, PRESENTATION, docs/), relu et corrigé.
- Captures : `docs/before-after/2026-12-09-impeccable/{before,after}/{desktop-full,phone-full}.jpeg` (thème clair, 1440 et 390), avec `notes.md` (notes, changements, ce qui reste).
- Serveur redémarré avec `launchctl kickstart -k gui/$(id -u)/local.project-dashboard` (nécessaire après une modification de `src/`).

## Fichiers clés
- Démarrage avant affichage : `public/js/boot.js` (thème et vue, remplace `theme-boot.js`), `render.js` (`applyView`).
- « Aujourd'hui » : `index.html` (`#ridges` en premier ; ordre téléphone dans `today.css`), `ridges.js` (`initRidges`, flèches), `pickup.js`, `today.css`.
- Palette : `palette.js` (↵ ouvre, ⌥↵ Claude, ⌃↵ lancer, ⇧↵ en ligne, ⌘↵ note). Raccourcis : `shortcuts.js` (`c`). Docs/Journal : `page-header.js`.
- Couleurs : `styles.css` (accent clair `#c8420d`, `--st-serious` rouge), `controls.css` (survol en `:where`, losange des problèmes).
- Avant/après d'un site : règle dans `~/.claude/rules/best-practices.md` (« Garder les avant/après »). Freelance : `freelance-site/docs/before-after/2026-12-08-impeccable/` (non commité).

## Derniers changements
- 09/12 : crêtes en haut, compactes (14 px souris, 24 px doigt), orange = tourne, texte + cercle = en ligne, résumé à droite au survol (clic = épingler, défaut = premier à reprendre). Au téléphone sous « Reprendre » (`display: contents` + `order`). Page avant/après publiée : https://claude.ai/artifact/4hTZxP2PLiZWUnxCmi9fAQ (sources dans `docs/before-after/2026-12-09-impeccable/page/`). Un seul bouton plein. Étapes dépliables. « Arrêter » avec annulation dans le toast. Lien d'évitement. Tableau empilé sous 720 px, cibles de 44 px au doigt. Libellés clairs. Passe de docs regroupée dans « Quoi de neuf ». Commentaire YAML retiré du stade (`src/journal.js`). En-tête commun sur Docs et Journal.

## Tentatives ratées et pistes écartées
- Retirer l'orange des crêtes et les agrandir (24 px) au bureau : Lucas préfère la version compacte et colorée. Le dashboard est pour lui seul : beau, informatif, utile avant tout.
- `:not([aria-pressed])` dans la règle `button:hover` : la spécificité écrasait `.primary:hover` (texte illisible). Corrigé par `:where()`, vu grâce à `impeccable detect`.
- `docsOnly` testait `kind === 'git'` : les éléments du journal ont `kind: 'entry'`.
- Une navigation Playwright qui ne change que le hash ne recharge pas la page : faire `location.reload()`.
- Rappels d'avant : les routes qui agissent (backup) se testent avec un id inconnu ou sans en-tête ; pas de Haiku pour `doc-projet`.

## Prochaines étapes
1. Seconde critique faite : 27/40 encore, constats différents, listés dans `docs/before-after/2026-12-09-impeccable/notes.md` (« Ce qui reste » : dates faussées par les commits `Docs:`, touche `c` sans confirmation, rouge trop proche de l'accent en clair). `doc-projet` passé. Commiter avec l'accord de Lucas, puis traiter ce qui reste s'il le veut.
2. Commiter les captures du site freelance dans ce projet-là (avec accord).
3. Coder la vue « Avant / après » du dashboard (chantier séparé) : lire `docs/before-after/*/` de chaque projet, comparaison par curseur.
4. Ensuite : finir les six pages standard des projets suivis.
