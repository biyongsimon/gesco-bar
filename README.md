# GesCo Bar

Logiciel de gestion par abonnement pour les bars, snacks, restaurants et lounges du Cameroun : tickets par serveuse, caisse, Mobile Money, stock, cuisine, équipe, paie, comptabilité et clôture de journée. Édité par BISMO AGENCY (Yaoundé).

- Application : https://gescobar-cm.pages.dev · Console éditeur : https://gescobar-cm.pages.dev/console
- Démo hors ligne : `dist/demo.html` (code `DEMO`, PIN caisse `0000`, PDG `9999`)
- Version : 4.39 (bêta) · historique dans [CHANGELOG.md](CHANGELOG.md)

## Démarrer

```bash
npm ci && npx playwright install chromium
npm run check        # assemble dist/, contrôle le code (ESLint), lance les 29 scénarios d'interface
```

Prérequis : Python 3.10+, Node.js 20+. Aucune variable d'environnement : l'adresse Supabase et la clé publique sont dans `app/build.py`.

## Documentation

| Document | Pour |
|---|---|
| [docs/fonctionnement.md](docs/fonctionnement.md) | ce que fait le logiciel : formules, rôles, règles métier |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | comment il est construit : front-end, back-end, flux, dossiers |
| [docs/CONTRIBUER.md](docs/CONTRIBUER.md) | installer, modifier, tester, livrer ; conventions ; secrets |
| [docs/base-de-donnees.md](docs/base-de-donnees.md) | schéma, règles d'accès, modèle de fonction SQL, ajouter une migration |
| [docs/index-sql.md](docs/index-sql.md) | index généré de toutes les tables et fonctions SQL |
| [docs/exploitation.md](docs/exploitation.md) | hébergement, tâches automatiques, sauvegardes, incidents |

## Dépôt

```
app/src/app/            application (servie sous /app/) : index.html (squelette), css/, js/ (un module par domaine), static/
app/src/site/           page de présentation publique (racine du site)
app/src/console/        console éditeur BISMO
app/public/             fichiers statiques : service worker, manifestes, icônes, pages légales, bibliothèques, photos
app/build.py            assemble dist/ (ne jamais modifier dist/ à la main)
dist/                   pages générées, publiées par Cloudflare Pages (dist/web)
supabase/migrations/    historique de la base (001 → 038)
supabase/schema.sql     instantané complet du schéma actuel
supabase/functions/     fonctions edge : gesco-admin, gesco-push, gesco-factures
tests/                  ui.cjs (Playwright), serveur.sql (règles de la base), lint.mjs (ESLint), surveillance.cjs
tools/                  index SQL, instantané du schéma
docs/                   documentation
```

## Sécurité en bref

Le serveur décide : chaque écriture passe par une fonction SQL qui vérifie le bar, le rôle et la formule ; chaque table est protégée par RLS ; le visiteur non connecté n'a accès à rien. Le dépôt est public : aucune clé secrète n'y entre (elles sont dans les secrets Supabase et GitHub). Détails dans [docs/CONTRIBUER.md](docs/CONTRIBUER.md#secrets).

Licence : propriétaire, © BISMO AGENCY. Tous droits réservés.
