# Guide du développeur

Tout ce qu'il faut pour travailler sur GesCo Bar : installer, modifier, tester, livrer. Lire d'abord [ARCHITECTURE.md](ARCHITECTURE.md).

## Installer

Prérequis : Python 3.10+, Node.js 20+, Git. Aucun autre outil n'est nécessaire pour l'application.

```bash
git clone https://github.com/biyongsimon/gesco-bar.git
cd gesco-bar
npm ci                                   # ESLint, TypeScript (analyse), Playwright, aux versions figées
npx playwright install chromium          # navigateur des tests d'interface
npm run check                            # montage + contrôle du code + 29 scénarios d'interface
```

Ouvrir la démo : `dist/demo.html` dans un navigateur (données locales, aucune connexion). Code du bar `DEMO` ; PIN : serveuses Aline 1111, Brigitte 2222, Carine 3333 ; caisse Mireille 0000 ; cuisinier Paul 4444 ; directeur Hervé 5555 ; PDG Marcel 9999.

Pour voir la version en ligne sur sa machine, servir `dist/web/` en HTTP (par exemple `python3 -m http.server -d dist/web 8080`) ; elle se branche sur la vraie base Supabase. Ajouter `?demo` à l'adresse pour basculer sur les données de démonstration.

## Commandes

| Commande | Effet |
|---|---|
| `npm run build` | `python3 app/build.py` : assemble les sources dans `dist/` |
| `npm run lint` | ESLint sur le JavaScript assemblé (application, console) et les fonctions edge |
| `npm test` | `node tests/ui.cjs` : 29 scénarios Playwright sur `dist/demo.html` (chaque rôle, téléphone 360 px et ordinateur 1280 px) ; captures des échecs dans `tests/echecs/` |
| `npm run docs` | régénère `docs/index-sql.md` à partir des migrations |
| `npm run check` | build + lint + tests (à lancer avant chaque envoi) |

## Où modifier quoi

| Je veux… | Fichier(s) |
|---|---|
| changer un écran | `app/src/app/js/4x-…` à `6x-…` (un fichier par domaine : cuisine, lounge, ardoise, planning, abonnement…) |
| ajouter un bouton qui agit | l'élément HTML avec `data-a="monAction"` + `A.monAction = d => run(async () => { … })` dans le module du domaine |
| changer un style | `app/src/app/css/*.css` (variables de couleur et thèmes dans `01-base.css`) |
| changer une règle métier | une nouvelle migration SQL (`supabase/migrations/`) **et** le moteur démo (`app/src/app/js/10-moteur-demo.js`) |
| changer la console éditeur | `app/src/console/` |
| changer les pages légales, icônes, service worker | `app/public/` |
| changer la mise en page des reçus PDF | `supabase/functions/gesco-factures/render.js` (servi au serveur et à l'application) |
| changer l'assistant IA | `supabase/functions/gesco-admin/kb.ts` (base de connaissances), action `assist` dans `index.ts` |
| changer le bilan de la semaine | chiffres : `gb_private.week_stats` (SQL) ; consigne de l'IA : `gesco-rapport/index.ts` ; texte automatique et contrôle des chiffres : `gesco-rapport/bilan.js` ; écran : `app/src/app/js/68-bilan.js` |
| changer la vue Établissements | chiffres : `gb_private.bar_summary` (migration 043) ; droits et passage d'un bar à l'autre : `gb_admin_group_target`, `gb_private.group_attach`, fonction `gesco-groupe` ; écran : `app/src/app/js/71-groupe.js` |
| changer le score de vigilance (Contrôle) | faits comptés : `gb_private.vigilance` (migration 042) ; points, seuils, textes et conseils : `app/src/regles/vigilance.js` (+ `tests/vigilance.mjs`, et la démo dans `10-moteur-demo.js`) ; écran : `app/src/app/js/70-controle.js` |
| changer le bon de livraison en photo | consigne de l'IA : `gesco-bons/index.ts` ; conversions et doutes : `gesco-bons/lecture.js` (+ `tests/lecture.mjs`) ; écran : `app/src/app/js/69-bons.js` ; validation : `gb_bl_apply` (migration 041) |
| changer l'agent WhatsApp | consigne, routage, quotas : `gesco-whatsapp/index.ts` ; mise en forme, repli sans IA, modèles Meta : `gesco-whatsapp/agent.js` (+ `tests/whatsapp.mjs`) ; chiffres donnés à l'agent : `gb_admin_wa_snapshot`, envois planifiés : `gb_private.wa_morning` / `wa_subscription` (migration 044) ; carte « Relier mon WhatsApp » : `app/src/app/js/72-whatsapp.js` |
| changer l'envoi des e-mails | `supabase/functions/_shared/mail.ts` (déployé avec chaque fonction qui l'importe : la redéployer après une modification) |

Ajouter un nouveau module JavaScript : créer le fichier dans `app/src/app/js/` avec le bon préfixe numérique, puis l'ajouter à la liste `<!--#include …-->` de `app/src/app/index.html`. `build.py` refuse un fichier inclus introuvable.

## Ajouter une fonctionnalité, de bout en bout

Exemple : « la caisse peut marquer un produit en rupture ».

1. **Serveur** : migration `0NN_rupture_produit.sql` avec la colonne et la fonction `public.gb_product_out(p_id uuid, p_out boolean)` selon le modèle de [base-de-donnees.md](base-de-donnees.md#écriture--fonctions-gb_). L'appliquer sur Supabase.
2. **Tests serveur** : dans `tests/serveur.sql`, vérifier le cas normal et les refus (une serveuse ne peut pas, un autre bar ne peut pas).
3. **Moteur démo** : ajouter `gb_product_out` dans l'objet `R` de `DemoBackend()` avec les mêmes contrôles et les mêmes messages.
4. **Écran** : le bouton (`data-a="prodOut"`), l'action `A.prodOut`, l'affichage (pastille « Rupture »).
5. **Test d'interface** : un scénario dans `tests/ui.cjs` (connexion avec le bon rôle, clic, vérification).
6. **Documentation** : une entrée dans `CHANGELOG.md` ; si l'assistant doit pouvoir l'expliquer, une ligne dans `kb.ts`.
7. `npm run check`, puis envoi (voir « Livrer »).

## Conventions

- **Langue** : interface, messages d'erreur, commentaires et documentation en français. Les noms techniques (variables, fonctions, tables) restent courts, en anglais ou en abrégé, comme le code existant.
- **Messages** : écrits pour un serveur ou un patron de snack, pas pour un informaticien. « Montant invalide. » plutôt que « constraint violation ».
- **Sécurité** : toute donnée affichée passe par `esc()` ; jamais de règle de sécurité seulement à l'écran ; aucune clé secrète dans le dépôt (il est public). La clé `sb_publishable_…` de `build.py` est publique par nature.
- **Argent** : montants entiers en FCFA (colonnes `integer`), formatés par `F()` à l'écran et `gb_private.fcfa()` en SQL.
- **Dates** : journée de service = date de Douala décalée de 6 h (`today()` à l'écran, `service_days` en base).
- **Hors ligne** : un nouveau geste de service qui doit marcher sans réseau s'ajoute à `QUEUE` et à `applyLocal()` (`js/20-etat.js`).
- **Pas de nouvelle dépendance** sans raison forte. Une bibliothèque du navigateur se charge depuis `app/public/lib/` (pour le hors-ligne), avec un repli CDN à version figée.
- **Style de code** : celui des fichiers voisins (fonctions courtes, chaînes de gabarit pour le HTML). ESLint ne contrôle que les vraies erreurs (variable inconnue, doublon, code mort), pas la mise en forme.

## Livrer

1. `npm run check` sans erreur.
2. Si l'enveloppe de l'application change (n'importe quel fichier de `app/`), augmenter le numéro de `CACHE` dans `app/public/sw.js` (`gesco-shell-vNN`), puis `npm run build` : les téléphones se mettent à jour tout seuls.
3. Migrations et fonctions edge : les déployer sur Supabase **avant** d'envoyer l'écran qui s'en sert. Puis régénérer `supabase/schema.sql` et `docs/index-sql.md`.
4. `CHANGELOG.md` : une entrée courte (ce qui change pour l'utilisateur, migrations, fonctions).
5. Commit sur `main` (message en français, première ligne = ce qui change), envoi : Cloudflare Pages publie `dist/web` ; le CI rejoue tout ; la surveillance vérifie la version en ligne.
6. Démo publique (page Claude) : republier `dist/demo.html` si l'écran a changé.

Le CI échoue si `dist/` ne correspond pas aux sources : toujours envoyer `dist/` reconstruit avec les sources.

## Secrets

Jamais dans le dépôt, jamais dans un message. Ils vivent dans :

| Où | Secrets |
|---|---|
| Supabase → Edge Functions → Secrets | `ANTHROPIC_API_KEY` (assistant et bilan), `ASSIST_MODEL`, `RAPPORT_MODEL` et `BON_MODEL` (facultatifs), `NOTCHPAY_SUB_KEY`, `RESEND_API_KEY`, `INVOICE_FROM`, `GMAIL_APP_PASSWORD`, `GMAIL_USER`, agent WhatsApp : `WA_TOKEN`, `WA_PHONE_ID`, `WA_WABA_ID`, `WA_APP_SECRET`, `WA_VERIFY_TOKEN`, `WA_MODEL` et `WA_API_VERSION` (facultatifs) (+ clés Supabase fournies automatiquement) |
| GitHub → Settings → Secrets → Actions | `SUPABASE_DB_URL` (tests serveur, sauvegarde, surveillance), `BACKUP_PASSPHRASE` (chiffrement des sauvegardes) |
| Base, schéma `gb_private` (non exposé) | clés Notch Pay des bars, clés VAPID, `hook_secret` des appels internes |
