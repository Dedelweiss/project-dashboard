# Passation

## Objectif
Dashboard local de tous les projets perso (http://localhost:4321/) : lancer, suivre, documenter. Dernière évolution : voir dans quels projets chaque langage est utilisé.

## État actuel
- Panneau « Langages » (Tous les projets → Statistiques) : chaque langage affiche son nombre de projets et se déplie en liste (projet, part du langage dans le projet, lignes). « Autre » nomme les petits langages par projet. L'ouverture survit au rafraîchissement auto.
- Vérifié dans Chrome en bureau, thème sombre. 58 tests passent.
- Playwright MCP installé en global (version figée 0.0.86, sans fenêtre, `--snapshot-mode none`) ; chargé seulement à partir de la prochaine session.

## Fichiers clés
- `public/js/lang-usage.js` : regroupement par langage (`languageUsage`), légende dépliable, mémoire des langages ouverts.
- `public/js/overview.js` : vue d'ensemble, appelle `languageLegend`.
- `public/overview.css` : styles `.lang-legend`, `.lang-projects`.
- `test/lang-usage.test.js`.
- Hors projet : `~/.claude/rules/best-practices.md` (leçons par sujet, chargé chaque session), `~/.claude/CLAUDE.md`.

## Derniers changements
- Fonctionnalité langages par projet (purement front : `/api/stats` donnait déjà les lignes par langage et par projet).
- `~/.claude` : règle de nommage élargie (tout en anglais sauf le texte lu), fichier `best-practices.md`, outils Playwright `browser_run_code_unsafe` et `browser_file_upload` interdits.
- `~/.zshrc` ligne 128 : export de `ANTHROPIC_API_KEY` mis en commentaire (Jarvis a ses propres clés dans ses `.env` et les secrets Supabase).

## Tentatives ratées et pistes écartées
- `innerText` vide sur les listes : elles étaient dans le `<details class="stats-fold">` fermé ; utiliser `textContent` ou ouvrir le pli.
- Colonnes désalignées : `.legend li` est en flex, le `<details>` rétrécissait ; `li` passé en `display: block`.
- Agent `ux` laissé sur `capture.py` (moins coûteux que Playwright pour des captures sans clic).

## Prochaines étapes
1. Fait le 08/12 (non commité) : panneau des langages vérifié (clair, 390 px, clavier). Corrigés : focus perdu à chaque re-rendu dans la vue d'ensemble et le tableau (`public/js/paint.js`), débordement horizontal au téléphone (`.tablewrap` positionné), lignes des langages trop petites au doigt, blocs de la vue d'ensemble collés (`#overview` en grille, 12 px). Reste : tableau qui déborde entre 1100 et ~1400 px ; en-têtes de tri du tableau inaccessibles au clavier (`th` sans bouton) ; redémarrer le serveur (lancé le 20/11 : 404 sur `vendor/fonts/*.woff2` et `favicon.svg`). Puis agent `doc-projet` et commit.
2. Décision en attente : reformuler la règle de facturation du `CLAUDE.md` global (pas de surcoût team ; clé API perso prépayée permise pour mes applis, dans leur `.env`).
3. Option : filtrer le tableau par langage (comme les stacks, `state.stackFilter` dans `public/js/filters.js`).
4. Option : restructuration à part pour passer en anglais les noms encore en français (agents `doc-projet`, `utilisateur` ; docs `cahier-des-charges.md`, `feuille-de-route.md`), avec modèles, hook `docs_gate` et `/revue`.
5. Option : mettre `~/.claude` sous git.
