# Dashboard projets

Signature : outil

Design et règles d'interface : voir `docs/design.md`.

Après une modification de `src/`, redémarrer le serveur : `launchctl kickstart -k gui/$(id -u)/local.project-dashboard` (le front, lui, se recharge seul).
Avant/après des passes de design : `docs/before-after/<date>-<sujet>/`.
Nouvelle page HTML : l'ajouter à la liste blanche `STATIC` de `src/http.js`, sinon elle répond 404.
