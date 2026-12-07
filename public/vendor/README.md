# Bibliothèques embarquées

Copiées telles quelles (sans les commentaires `sourceMappingURL`), pour que la page Docs et l'export PDF marchent hors ligne. Pour mettre à jour : retélécharger la version voulue à la même adresse, puis relancer `npm test` et vérifier la page Docs.

| Fichier | Version | Source | Licence | SHA-256 du fichier embarqué |
|---|---|---|---|---|
| `marked.js` | marked 15.0.12 | https://cdn.jsdelivr.net/npm/marked@15.0.12/lib/marked.esm.js | MIT | f1aa922d9e1afcd6115b41e03a7c3443c5720440cd87028f340061ef294ec225 |
| `purify.js` | DOMPurify 3.2.6 | https://cdn.jsdelivr.net/npm/dompurify@3.2.6/dist/purify.es.mjs | Apache-2.0 ou MPL-2.0 | d63cc45ba20f540a9b911583fa8ff5565ba888f21d5259d4f4b6830750fd4790 |
| `mermaid.js` | Mermaid 11.6.0 | https://cdn.jsdelivr.net/npm/mermaid@11.6.0/dist/mermaid.min.js | MIT | 3a93016a73dc82ba890d919f9bbb176f3da9d98341650c0b517f2595cc68fef8 |

## Polices (`fonts/`)

Sous-ensemble latin, téléchargé depuis Google Fonts le 7 décembre 2026. Licence SIL Open Font License 1.1 pour les trois familles.

| Fichier | Famille | Usage | SHA-256 |
|---|---|---|---|
| `fonts/geist.woff2` | Geist 400 à 600 (Vercel) | texte | 9b6f5ff45b278c744b5f379a2c4ecbaf858a842b8eaf82ac8d21b699ca16c608 |
| `fonts/geist-mono.woff2` | Geist Mono 400 à 500 (Vercel) | chiffres, dates, chemins | 5f3d6ad60f29d6cb708414ec6887163d63bf197377ef5417d2483ff31ace6c3b |
| `fonts/instrument-serif.woff2` | Instrument Serif | titres | 60c06664b5a95c7de6cc3e00d1f9034d78bd1e40b564016b241674449a067d4d |
| `fonts/instrument-serif-italic.woff2` | Instrument Serif italique | mot en italique des titres | 6ee678c33f388dd7ba59700ebea635deb98821baafd817b09891f7927177f702 |
