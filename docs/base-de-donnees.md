# Base de données

Postgres hébergé par Supabase, projet `tkiuepleshsvptranoik` (région Paris). Trois sources de vérité, du plus fiable au plus historique :

1. **La base elle-même** : `select pg_get_functiondef('public.gb_xxx'::regproc);`
2. **`supabase/schema.sql`** : instantané lisible de tout le schéma (tables, contraintes, index, RLS, fonctions, déclencheurs, tâches planifiées). À régénérer après chaque migration avec `tools/instantane_schema.sql`.
3. **`supabase/migrations/`** : l'historique. Attention, les migrations 004 et 005 ont été appliquées directement dans Supabase et n'en contiennent qu'un résumé, et certaines migrations (035, 035b, 036, 036b) retouchent une fonction existante « par injection » (le bloc `DO` relit le texte de la fonction et le modifie). [index-sql.md](index-sql.md) indique pour chaque fonction la migration qui la crée et la dernière qui la change.

## Schémas

| Schéma | Exposé par l'API | Contenu |
|---|---|---|
| `public` | oui (PostgREST, Realtime) | tables métier (lecture filtrée par RLS) et fonctions `gb_*` (écriture) |
| `gb_private` | non | contrôles d'accès, secrets, compteurs, files, fonctions des déclencheurs et des tâches |
| `storage` | oui (API Storage) | compartiments `produits` (public), `kyc`, `preuves`, `factures` (privés) |

## Tables principales

| Domaine | Tables |
|---|---|
| Établissement | `bars` (formule, dates, options `opts` en JSON, identité légale), `staff` (personnel, rôle, `head` = cheffe de salle), `gb_private.staff_pins` (PIN hachés) |
| Service | `service_days` (journée de service, coupure à 6 h), `tickets`, `ticket_items`, `remittances` (versements), `vouchers` (bons de reliquat), `cash_handovers` (relève de caisse), `momo_requests` |
| Stock | `products`, `stock_moves`, `holdings` (bouteilles chez les serveuses), `purchase_orders`, `packagings` et `packaging_moves` (emballages consignés) |
| Cuisine | `kitchen_orders` (bons), `recipes` (ingrédients par plat) |
| Équipe | `shifts` (planning), `attendance` (présences), `leave_requests` (permissions), `staff_salaries`, `payroll` |
| Argent | `expenses` (dépenses, courses du marché ; `advance_id` relie un achat à l'argent du marché), `market_advances` (argent du marché remis par la caissière au cuisinier, monnaie rendue, écart), `credit_clients` et `credit_moves` (ardoise) |
| Lounge | `reservations`, `door_entries` (entrées), `kept_bottles` (bouteilles gardées) |
| Abonnement | `subscriptions`, `invoices` (reçus et factures, gardés 10 ans) |
| Approvisionnement | `delivery_scans` (bons de livraison photographiés : `result` = lecture, `items` = ce qui a été ajouté au stock ; photo dans le compartiment privé `bons`) |
| Groupes | `bar_groups` (établissements d'un même patron ; `bars.group_id`) — lus seulement par `gb_group_overview`, aucune lecture directe |
| WhatsApp | `wa_links` (numéro relié à un PDG ou directeur, alertes oui/non), `wa_link_codes` (codes de liaison, 30 min), `wa_contacts` (pause de l'agent, prospect), `wa_messages` (reçus, envoyés, réponses manuelles ; 90 jours), `wa_outbox` (modèles à envoyer, sans doublon ; 30 jours) — aucune lecture directe, seulement par les fonctions |
| Pilotage | `weekly_reports` (bilan de la semaine : `stats` = chiffres calculés par la base, `summary` = commentaire) |
| Plateforme | `platform_config` (une ligne : numéros de réception, contact, `seller` = identité de l'éditeur sur les reçus), `platform_log`, `support_threads` / `support_messages` (assistance), `feedback` (avis), `client_errors`, `push_subscriptions` |
| Journal | `audit_log` (toute correction après envoi, suppression, versement, réglage) |

Liste exhaustive : [index-sql.md](index-sql.md#tables-47).

## Règles d'accès

### Lecture : RLS

Chaque table de `public` a la RLS activée (vérifié par `tests/serveur.sql`). Les politiques s'appuient sur des fonctions de `gb_private` évaluées pour l'utilisateur connecté :

- `gb_private.bar()` : bar de l'utilisateur ; toute ligne doit avoir `bar_id = gb_private.bar()` ;
- `gb_private.me()` (employé connecté), `my_role()`, `is_manager()` (directeur ou PDG), `is_pdg()`, `is_caisse()`, `is_head()` (cheffe de salle), `is_platform_admin()` ;
- exemple : une serveuse ne lit que ses propres tickets, sauf la cheffe de salle qui voit toute la salle.

Quatre tables ont la RLS sans aucune politique (`staff_pins`, `client_errors`, `packaging_moves`, `push_subscriptions`) : elles ne sont accessibles **que** par des fonctions `security definer`. C'est voulu.

### Écriture : fonctions `gb_*`

Les tables sont en lecture seule pour l'application. Toute écriture passe par une fonction. Modèle à suivre :

```sql
create or replace function public.gb_exemple(p_id uuid, p_valeur int)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c record;
begin
  select * into c from gb_private.ctx();              -- employé (c.sid), bar (c.bid), rôle (c.srole) ; refuse si non connecté ou bar bloqué
  perform gb_private.need_manager(c.srole);           -- ou need_pdg(), need_caisse(), ou contrôle du rôle à la main
  perform gb_private.need_tier(c.bid, 2, 'Cette fonction');   -- si la fonction dépend de la formule
  if p_valeur is null or p_valeur < 0 then raise exception 'Montant invalide.'; end if;   -- message lisible, affiché tel quel
  update public.xxx set ... where id = p_id and bar_id = c.bid;   -- toujours filtrer par bar_id
  if not found then raise exception 'Élément introuvable.'; end if;
  insert into public.audit_log(...) values (...);     -- si le geste doit laisser une trace
  return ...;
end $$;
revoke all on function public.gb_exemple(uuid, int) from public, anon;   -- appelable seulement par un utilisateur connecté
```

Règles :

- `security definer` + `set search_path = ''` + noms complets (`public.tickets`, `gb_private.me()`) ;
- le premier geste est le contrôle d'identité et de rôle (`gb_private.ctx()`) ; les limites d'équipe passent par `gb_private.check_staff_limit()` ; ne jamais faire confiance à un `bar_id` venu de l'écran ;
- les messages d'erreur sont en français, courts, compréhensibles par l'utilisateur final (ils s'affichent dans l'application) ;
- même message dans le moteur démo (`app/src/app/js/10-moteur-demo.js`) ;
- depuis la migration 038, une nouvelle fonction du schéma `public` n'est plus ouverte au rôle `anon` par défaut, mais l'est au rôle `authenticated` : mettez quand même le `revoke … from public, anon` explicite ;
- une fonction appelée uniquement par une fonction edge : `revoke all … from public, anon, authenticated` (la clé de service garde l'accès).

### Rôle anonyme

Le visiteur non connecté (`anon`) n'a accès à aucune table et à aucune fonction, sauf `gb_log_error` (erreurs d'écran avant connexion). La connexion par PIN passe par la fonction edge `gesco-admin`, qui crée une vraie session Supabase.

## Déclencheurs et tâches planifiées

| Nom | Quand | Rôle |
|---|---|---|
| `subscriptions_invoice` (différé) | paiement validé | crée le reçu (`gb_private.invoice_create`) |
| `bars_keep_prev_until` | changement de `plan_until` | garde l'ancienne date de fin pour la période du reçu |
| `bars_tier_guard` | changement de formule | coupe la cuisine en passant à Snack-Bar |
| `push_tickets`, `push_kitchen`, `push_leave`, `push_handover`, `push_dayclose` | ticket, bon cuisine, permission, relève, clôture | notifications Web Push |
| `po_empties_out` | bon de commande reçu | retire les vides rendus |
| `gesco-rappel-versement` (pg_cron, 5 min) | | rappels de versement des espèces |
| `gesco-factures-reprise` (pg_cron, 10 min) | | reprise des reçus non générés ou non envoyés |
| `gesco-bilan-lundi` (pg_cron, lundi 5 h 15 UTC) | | bilan de la semaine écoulée pour chaque bar actif (formule Snack-Restaurant ou Lounge) |
| `gesco-bilan-reprise` (pg_cron, 15 min) | | relance des bilans restés sans commentaire (3 essais) |
| `gesco-bons-menage` (pg_cron, 3 h 40 UTC) | | lectures de bons restées « en cours » plus d'une heure → échec |
| `gesco-ia-etat` (pg_cron, toutes les 6 h à la 23e minute) | | état de l'IA (crédit Anthropic, clé) vérifié par `gesco-ia`, alerte de l'éditeur si ça change |
| `gesco-wa-alertes` (pg_cron, 6 h 40 UTC) | | alertes WhatsApp du matin (ruptures, serveuse à vérifier, anomalie grave) aux PDG/directeurs reliés |
| `gesco-wa-abonnement` (pg_cron, 8 h 10 UTC) | | rappel WhatsApp de fin d'abonnement |
| `gesco-wa-reprise` (pg_cron, 20 min) | | relance des messages WhatsApp en attente |
| `gesco-wa-menage` (pg_cron, 3 h 50 UTC) | | efface codes expirés, messages de plus de 90 jours, file d'envoi de plus de 30 jours |

## Fuseau horaire et journée de service

Heure de Douala (UTC+1, sans heure d'été). Une vente faite entre minuit et 6 h compte sur la journée de la veille (`service_days`).

## Ajouter une migration

1. Nouveau fichier `supabase/migrations/0NN_nom_court.sql`, numéro suivant, commentaire de tête qui dit l'objet (il apparaît dans [index-sql.md](index-sql.md)).
2. Écrire des fonctions complètes (`create or replace function …` avec le texte entier), plutôt que des injections : c'est plus lisible pour la suite.
3. L'appliquer sur Supabase (outil MCP `apply_migration`, ou CLI `supabase db push`), en vérifiant d'abord sur une transaction annulée si elle touche des données.
4. Régénérer `supabase/schema.sql` (`tools/instantane_schema.sql`) et `docs/index-sql.md` (`npm run docs`).
5. Ajouter les vérifications dans `tests/serveur.sql`, et l'équivalent dans le moteur démo si l'écran l'utilise.
6. Relancer les conseillers Supabase (sécurité et performance) : aucune nouvelle alerte « WARN ».

## Points connus, laissés volontairement

- Conseiller « fonction SECURITY DEFINER appelable par authenticated » (116 avertissements) : c'est l'API de l'application ; chaque fonction contrôle elle-même le bar et le rôle.
- Extension `pg_net` installée dans `public` : la déplacer casserait les appels existants ; sans risque car ses fonctions ne sont pas exposées à `anon`.
- Protection des mots de passe compromis (Auth) : option du forfait payant de Supabase, à activer au passage en offre Pro (elle ne concerne que la connexion par e-mail de la console et des PDG).
