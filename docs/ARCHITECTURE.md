# Architecture de GesCo Bar

Ce document explique comment le logiciel est construit, pour qu'un développeur qui arrive sur le projet sache où chercher et comment les morceaux s'emboîtent. Pour installer, tester et livrer, voir [CONTRIBUER.md](CONTRIBUER.md). Pour la base de données, voir [base-de-donnees.md](base-de-donnees.md).

## Vue d'ensemble

```
 Téléphones, tablettes, PC                         Supabase (projet tkiuepleshsvptranoik, région Paris)
 ┌───────────────────────────┐   RPC (PostgREST)   ┌──────────────────────────────────────────────┐
 │ Application GesCo (PWA)   │ ──────────────────▶ │ Postgres                                     │
 │  dist/web/app/index.html  │ ◀── temps réel ──── │  public.*      tables (lecture via RLS)       │
 │  service worker sw.js     │                     │  public.gb_*   fonctions = API métier         │
 ├───────────────────────────┤   fonctions edge    │  gb_private.*  contrôles, secrets, tâches     │
 │ Console éditeur BISMO     │ ──────────────────▶ │  pg_cron, pg_net (appels sortants)            │
 │  dist/web/console.html    │                     ├──────────────────────────────────────────────┤
 └───────────────────────────┘                     │ Edge functions (Deno)                         │
                                                   │  gesco-admin     connexion PIN, inscription,  │
 Cloudflare Pages (gescobar-cm.pages.dev)          │                  Notch Pay, assistant IA      │
  publie dist/web depuis GitHub (branche main)     │  gesco-push      notifications Web Push       │
                                                   │  gesco-factures  reçus PDF + e-mail           │
                                                   │  gesco-rapport   bilan de la semaine (IA)     │
                                                   │  gesco-bons      bon de livraison en photo    │
                                                   │  gesco-groupe    plusieurs établissements     │
                                                   │  gesco-whatsapp  agent WhatsApp de GesCo      │
                                                   │  gesco-ia        état de l'IA (toutes les 6 h)│
                                                   ├──────────────────────────────────────────────┤
                                                   │ Storage : produits (public), kyc, preuves,    │
                                                   │           factures (privés)                   │
                                                   └──────────────────────────────────────────────┘
 Services extérieurs : Notch Pay (Mobile Money), Anthropic (assistant), Gmail SMTP ou Resend (e-mails).
```

Principe directeur : **le serveur décide, l'écran affiche.** Toute écriture passe par une fonction SQL `public.gb_*` qui vérifie le bar, le rôle, la formule et les règles métier. Les tables ne sont jamais modifiées directement par l'application ; elle les lit seulement, filtrées par les règles RLS.

## Dossiers

| Dossier | Contenu |
|---|---|
| `app/src/app/` | Sources de l'application : `index.html` (squelette), `css/`, `js/`, `static/` (manifeste et service worker de l'application, copiés dans `/app/`) |
| `app/src/site/` | Page de présentation publique servie à la racine (`/`) : texte lisible par Google, données structurées (logiciel, prix, questions), liens vers `/app/`. `__SITE__` est remplacé par `SITE_URL` de `app/build.py`, qui produit aussi `robots.txt` et `sitemap.xml` |
| `app/src/console/` | Sources de la console éditeur (même organisation) |
| `app/src/logo.b64` | Logo BISMO en base64, inséré au montage |
| `app/public/` | Fichiers copiés tels quels : service worker, manifestes, icônes, pages légales, bibliothèques PDF, photos des produits |
| `app/build.py` | Montage : produit `dist/` à partir des sources |
| `dist/` | Pages générées, **versionnées** (Cloudflare publie `dist/web`) ; ne jamais les modifier à la main |
| `supabase/migrations/` | Historique des changements de la base, numérotés, appliqués dans l'ordre |
| `supabase/schema.sql` | Instantané lisible du schéma actuel (texte exact de chaque fonction) |
| `supabase/functions/` | Fonctions edge Deno (TypeScript) |
| `tests/` | Tests d'interface (Playwright), tests serveur (SQL), contrôle ESLint, surveillance du site |
| `tools/` | Outils de développement (index SQL, instantané du schéma) |
| `docs/` | Documentation |
| `.github/workflows/` | CI : tests, surveillance, sauvegarde chiffrée, maintien du projet Supabase |

## Front-end

### Une page, sans framework

L'application est une seule page HTML avec du JavaScript « vanilla » (aucune dépendance de build, aucun framework). C'est un choix assumé : rien à compiler, démarrage rapide sur les téléphones d'entrée de gamme, et le même code tourne en ligne et en démo hors réseau.

Les sources sont découpées en modules, mais **tous les modules partagent la même portée globale** : `app/build.py` les met bout à bout, dans l'ordre des lignes `<!--#include …-->` de `app/src/app/index.html`. Conséquences :

- l'ordre des fichiers compte pour les `const` utilisés au chargement (une fonction peut appeler une fonction définie plus loin, mais une constante doit exister avant d'être lue au démarrage) ;
- deux modules ne doivent pas déclarer le même nom (ESLint le signale : `no-redeclare`) ;
- le préfixe numérique du fichier donne l'ordre : `00` outils, `10-11` moteurs, `20` état, `30` actions, `40-67` écrans par domaine, `90` rendu et démarrage.

### Les quatre objets centraux

| Objet | Rôle | Où |
|---|---|---|
| `B` | Le « moteur » : `B.rpc(nom, args)`, `B.load()`, `B.pinLogin()`, téléversements… Deux implémentations au même contrat : `LiveBackend()` (Supabase) et `DemoBackend()` (données locales, mêmes règles que le serveur). Choisi au démarrage selon `GESCO_CONFIG.mode`. | `js/10-moteur-demo.js`, `js/11-moteur-en-ligne.js`, `js/20-etat.js` |
| `S` | Les **données** du bar chargées depuis le serveur (`S.bar`, `S.me`, `S.staff`, `S.tickets`, `S.products`…). Remplacé à chaque `refresh()`. | `js/20-etat.js` |
| `V` | L'**état d'écran** : écran courant, onglet, fenêtre ouverte (`V.modal`), champs de saisie (`V.f`), messages. Jamais envoyé au serveur. | `js/20-etat.js` |
| `A` | Les **actions** : `A.nom = d => …`. Un élément `data-a="nom"` déclenche `A.nom(dataset)` au clic (délégation d'événements dans `js/90-rendu-et-demarrage.js`). | `js/30-actions.js`, `js/65-actions-gestion.js` et modules par domaine |

### Cycle d'une action

```
clic sur [data-a="ticketSend"] ──▶ A.ticketSend(dataset)
   └─ run(async () => { await B.rpc("gb_ticket_send", {...}); await refresh(); toast("…") })
         ├─ run() : verrou anti double-clic (V.busy), message d'erreur lisible, remontée des erreurs inattendues
         ├─ B.rpc : appel Supabase (ou moteur démo) ; le serveur refuse si la règle n'est pas respectée
         └─ refresh() : recharge S puis render()
render() : reconstruit tout le HTML de #app à partir de S et V (vApp() → onglet → composants) ; garde le focus et le curseur
```

`render()` reconstruit l'écran entier à chaque fois (les fonctions `v*`, `c*`, `p*`, `k*` renvoient des chaînes HTML). C'est simple et suffisamment rapide ; toute donnée affichée passe par `esc()` pour éviter l'injection de HTML.

Conventions de nommage des fonctions d'écran : `vXxx()` vue ou fenêtre, `cXxx()` carte de la caisse / gestion, `pXxx()` espace PDG, `kXxx()` cuisine, `wXxx()` serveuse.

### Temps réel, hors ligne, mises à jour

- **Temps réel** : abonnement Supabase Realtime sur les tables du bar + filet de sécurité toutes les 25 s (`refreshSoon`).
- **Hors ligne** : les gestes de service (`QUEUE` dans `js/20-etat.js`) sont appliqués tout de suite à l'écran (`applyLocal`), gardés dans `localStorage` (`gesco-outbox`), puis envoyés dans l'ordre au retour du réseau. Serveuse : créer un ticket, quantités, envoi, encaissement, suppression, servi. Caisse : ventes au comptoir, versements, monnaie remise, refus d'annulation, entrées à la porte. Cuisine : étapes des bons, sort des plats annulés. Les identifiants sont créés sur l'appareil (UUID) et chaque fonction serveur concernée accepte d'être rejouée sans doublon (migration 039). Restent en ligne : bons de reliquat, Mobile Money, réglages. Limite : sans internet, les appareils ne se parlent pas ; ils se mettent à jour au retour du réseau.
- **Service worker** (`app/public/sw.js`) : garde l'enveloppe de l'application pour démarrer sans réseau ; les données passent toujours par le réseau. Changer le nom `CACHE` (`gesco-shell-vNN`) à chaque livraison déclenche la mise à jour automatique des téléphones.
- **Garde au démarrage** (`js/garde-demarrage.js`) : script indépendant du reste ; si l'application ne s'affiche pas en 25 s ou plante au lancement, il prévient BISMO et propose « Réparer » (vide le cache, garde les données).
- **Remontée d'erreurs** : `reportErr()` envoie les erreurs inattendues (pas les refus métier) à `gb_log_error`, visibles dans la console éditeur.

### Formules (Snack-Bar, Snack-Restaurant, Lounge)

Le serveur applique les limites (`gb_private.need_tier`, `opt_tier`, `check_staff_limit`). L'écran les reflète seulement : `tier()` donne le niveau du bar (1, 2, 3 ; 9 = bêta ou essai, tout ouvert), `gateS()` masque la cuisine et le paiement par numéro hors formule, `lockCard()` affiche « incluse à partir de… ». **Une limite ajoutée seulement à l'écran n'est pas une limite** : elle doit d'abord exister côté serveur.

### Moteur démo

`DemoBackend()` simule le serveur dans le navigateur (données dans `localStorage`, clé `gesco-demo-vNN`). Il sert à la démo publique (`dist/demo.html`, `?demo`) et aux tests d'interface. Chaque nouvelle fonction serveur utilisée par l'écran doit avoir son équivalent dans l'objet `R` du moteur démo, avec les mêmes refus (messages identiques). Les mises en page partagées (reçus PDF : `supabase/functions/gesco-factures/render.js`) sont insérées par `build.py` à la place du repère `/*FACTURE_RENDER*/`.

## Back-end

### Base de données

- `public` : tables métier (bars, staff, tickets, ticket_items, products, stock_moves…), toutes avec RLS. Les règles de lecture s'appuient sur `gb_private.bar()`, `me()`, `is_manager()`, `is_pdg()`, etc.
- `public.gb_*` : l'API. Fonctions `security definer`, `search_path = ''`, noms complets (`public.tickets`), contrôle explicite en tête (`gb_private.ctx()` puis `need_manager()` / `need_pdg()` / `need_caisse()` / `need_tier()` / `need_opt()`).
- `public.gb_pf_*` : console éditeur, réservées à l'administrateur de la plateforme (`need_admin()`).
- `public.gb_admin_*` : appelées uniquement par les fonctions edge avec la clé de service (droits retirés à `anon` et `authenticated`).
- `gb_private` : schéma non exposé par l'API. Contrôles, secrets (clés Notch Pay des bars, clés VAPID, secret `hook_secret`), files d'alertes, compteurs de numérotation, fonctions des déclencheurs et des tâches planifiées.

Détails, tables et liste complète des fonctions : [base-de-donnees.md](base-de-donnees.md) et [index-sql.md](index-sql.md).

### Fonctions edge (Deno)

| Fonction | Appelée par | Rôle |
|---|---|---|
| `gesco-admin` | l'application et la console | inscription d'un bar, connexion par PIN (crée une session Supabase), ajout du personnel, paiements Notch Pay (abonnements et tickets), assistant IA (Claude, base de connaissances `kb.ts`) |
| `gesco-push` | la base (pg_net, en-tête `x-hook`) | envoi des notifications Web Push aux appareils d'un employé ou de l'éditeur |
| `gesco-factures` | la base (pg_net, `x-hook`) + reprise toutes les 10 min | reçu PDF (pdf-lib, `render.js`), stockage privé, envoi par e-mail |
| `gesco-rapport` | la base (pg_net, `x-hook`) : lundi matin, à la demande du PDG, reprise toutes les 15 min | commentaire du bilan de la semaine par Claude, vérifié chiffre par chiffre (`bilan.js`), notification et copie par e-mail |

| `gesco-bons` | l'application (caisse ou PDG connectés, jeton de la personne) | lecture d'un bon de livraison photographié : droits et produits par `gb_bl_start`, photo gardée (compartiment privé `bons`), Claude recopie le bon, `lecture.js` convertit et signale les doutes ; rien n'entre dans le stock avant `gb_bl_apply` |

| `gesco-groupe` | l'application (PDG connecté) | plusieurs établissements : `switch` (session du compte PDG d'un autre bar du groupe, même méthode que la connexion par PIN), `add` (nouveau bar, compte PDG sans e-mail réelle), `link` (bar existant, preuve par le PIN de son PDG) |
| `gesco-whatsapp` | Meta (webhook signé `WA_APP_SECRET`) et la base (`x-hook` : `flush`, `modeles`, `etat`) | agent WhatsApp sur le numéro de BISMO Agency (coexistence avec l'application WhatsApp Business) : liaison « GESCO 123456 », réponses au PDG/directeur relié à partir de `gb_admin_wa_snapshot` (chiffres contrôlés par `agent.js`), aide aux bars avec la base de connaissances `gesco-admin/kb.ts`, prospects signalés ; envoi des modèles (`gesco_bilan`, `gesco_alerte`, `gesco_abonnement`) depuis `wa_outbox`. Réponse manuelle de BISMO depuis le téléphone (`smb_message_echoes`) = agent en pause 12 h. Éteint tant que `platform_config.wa_on` est faux |
| `gesco-ia` | la base (`x-hook`, tâche `gesco-ia-etat` toutes les 6 h, ou bouton « Vérifier » de la console via `gb_pf_ai_check`) | pose une question d'un mot au modèle le moins cher (`IA_CHECK_MODEL`, par défaut `claude-haiku-5-5`) et classe la réponse : `ok`, `credit` (crédit épuisé), `cle` (clé refusée), `absente`, `surcharge`, `erreur` ; enregistre dans `gb_private.ai_health` via `gb_admin_ai_health`, qui alerte l'éditeur quand l'IA tombe ou repart |

Code partagé entre fonctions : `supabase/functions/_shared/` (`mail.ts` : envoi par Resend si un domaine est vérifié, sinon Gmail SMTP). Deux fichiers sont aussi partagés avec l'application, insérés par `build.py` : `gesco-factures/render.js` (repère `/*FACTURE_RENDER*/`) `gesco-rapport/bilan.js` (repère `/*BILAN_JS*/`) et `gesco-bons/lecture.js` (repère `/*BON_JS*/`, testé sans IA par `tests/lecture.mjs`).

Les secrets (clé de service, clés Notch Pay, Anthropic, Resend, mot de passe d'application Gmail) sont dans **Supabase → Edge Functions → Secrets**, jamais dans le dépôt.

### Flux importants

**Ticket** : brouillon → envoyé (stock déduit, bons cuisine créés) → encaissé par la serveuse → payé (versement validé par la caisse, ou Mobile Money confirmé). Payé = clos.

**Abonnement et reçu** : paiement validé (Notch Pay automatique ou transfert validé dans la console) → déclencheur différé `subscriptions_invoice` → `gb_private.invoice_create()` (numéro sans trou, période, données figées) → `invoice_kick()` appelle `gesco-factures` par pg_net → PDF dans `factures/<bar>/<numéro>.pdf` → e-mail au PDG (+ adresse de facturation) → notification « reçu disponible ». En cas d'échec : reprise par la tâche `gesco-factures-reprise`.

**Bilan de la semaine** : lundi 6 h 15 (tâche `gesco-bilan-lundi`) ou bouton du PDG (`gb_report_request`) → `gb_private.week_stats()` calcule tous les chiffres (ventes, jours, produits, stock à commander avec le même calcul que l'écran Stock, serveuses, caisse, dépenses, cuisine, ardoise, alertes) → `gesco-rapport` demande un commentaire JSON à Claude → **tout chiffre cité qui n'existe pas dans les données fait rejeter le commentaire** (un second essai, puis texte automatique `resumeCalcule`) → notification au PDG et aux directeurs, copie par e-mail. Formules Snack-Restaurant et Lounge.

**Plusieurs établissements** : la règle « un compte = un bar » ne change pas (toutes les règles d'accès en dépendent). Un patron a un compte PDG par bar ; `bar_groups` et `bars.group_id` les relient. `gb_group_overview()` donne les chiffres clés de chaque bar du groupe (`gb_private.bar_summary`, avec la vigilance sur 14 jours) ; « Ouvrir » appelle `gesco-groupe` → `gb_admin_group_target` vérifie que l'appelant est PDG d'un bar du même groupe → nouvelle session pour le PDG du bar visé → l'application recharge. Un bar créé depuis le groupe a un compte PDG `…@staff.gescobar.app` (jamais utilisé pour le courrier : `gb_private.real_mail`) et `opts.billing_email` = l'adresse du patron.

**Contrôle** (PDG, directeur) : `gb_vigilance(jours)` → `gb_private.vigilance()` compte des faits par serveuse (versements incomplets, commandes jamais envoyées, versements tardifs, corrections et annulations après envoi) et liste les anomalies du bar (clôtures avec manque, tickets encaissés supprimés, inventaires avec manque, journées anormalement basses) → l'application calcule le score de 0 à 100 et les conseils avec `app/src/regles/vigilance.js` (repère `/*VIGILANCE_JS*/`, testé sans navigateur par `tests/vigilance.mjs`). Un indicateur, jamais une preuve : les textes ne traitent personne de voleur.

**Bon de livraison en photo** : la caisse photographie le bon → l'appareil réduit la photo (1 600 px, JPEG) → `gesco-bons` → l'IA **recopie** seulement (désignation, quantité, unité, prix) ; le code (`lecture.js`) convertit les casiers en bouteilles, le prix par casier en prix par bouteille, relie au produit et signale les doutes → la caisse vérifie à l'écran → `gb_bl_apply` (même calcul que `gb_appro`), une seule fois par bon. Pour un bon de commande, la photo remplit seulement le formulaire de réception (`gb_po_receive` inchangé) puis `gb_bl_link_po` joint la photo.

**Notifications** : déclencheurs SQL (`gb_private.push_*`) → `gb_private.push()` → pg_net → `gesco-push` → Web Push. Jamais à la personne qui a fait l'action.

**Rappel de versement** : tâche `gesco-rappel-versement` toutes les 5 min → serveuse (20 min), caisse (45 min), direction (90 min).

## Livraison et exploitation

- Envoi sur `main` → **Cloudflare Pages** publie `dist/web` (environ une minute).
- CI GitHub (`tests.yml`) : `dist/` à jour, ESLint, 29 scénarios d'interface, tests serveur sur la vraie base dans une transaction annulée.
- `surveillance.yml` : vérifie la nouvelle version en ligne, puis toutes les 2 h (application, console, fonctions, base) ; alerte dans la console éditeur.
- `sauvegarde.yml` : copie complète chiffrée chaque nuit, restaurée dans une base vide pour la vérifier.
- Fonctions edge et migrations : déployées sur Supabase (outil Supabase ou CLI), **puis** versionnées dans le dépôt dans le même envoi.

Détails pratiques : [exploitation.md](exploitation.md).
