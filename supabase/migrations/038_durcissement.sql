-- 038 · Durcissement (audit du 5 décembre 2026, conseils de sécurité et de performance Supabase)
-- Aucun changement de comportement pour les utilisateurs : on retire des droits inutiles et on ajoute des index.

-- 1. Fonctions pures sans search_path fixé (alerte « function_search_path_mutable »)
alter function gb_private.plan_price(text) set search_path = '';
alter function gb_private.tier_of(text) set search_path = '';
alter function gb_private.opt_tier(text) set search_path = '';
alter function gb_private.fcfa(integer) set search_path = '';

-- 2. Fonctions de la console éditeur créées en 036 : elles vérifient déjà need_admin(), mais le rôle anonyme
--    (visiteur non connecté) n'a aucune raison de pouvoir les appeler.
revoke execute on function public.gb_pf_invoices(uuid) from public, anon;
revoke execute on function public.gb_pf_invoice_resend(uuid, text) from public, anon;
revoke execute on function public.gb_pf_invoice_make(uuid) from public, anon;
-- gb_log_error reste ouverte au rôle anonyme : elle reçoit les erreurs d'écran avant connexion (taille bornée).

-- 3. Tables : le rôle anonyme ne passe par aucune politique RLS ; on retire aussi les droits de table hérités,
--    pour que l'accès reste fermé même si une politique trop large était ajoutée un jour par erreur.
revoke all on all tables in schema public from anon;

-- 4. Pour l'avenir : une nouvelle fonction ou table du schéma public n'est plus ouverte au rôle anonyme par défaut.
--    (Le rôle « authenticated » garde les droits par défaut ; chaque fonction vérifie elle-même le rôle de l'appelant.)
alter default privileges for role postgres in schema public revoke execute on functions from public, anon;
alter default privileges for role postgres in schema public revoke all on tables from anon;
alter default privileges for role postgres in schema public revoke all on sequences from anon;

-- 5. Index des clés étrangères sans index (alerte « unindexed_foreign_keys ») : suppressions et jointures plus rapides
create index if not exists cash_handovers_bar_id_idx on public.cash_handovers (bar_id);
create index if not exists cash_handovers_from_staff_idx on public.cash_handovers (from_staff);
create index if not exists cash_handovers_to_staff_idx on public.cash_handovers (to_staff);
create index if not exists client_errors_bar_id_idx on public.client_errors (bar_id);
create index if not exists client_errors_staff_id_idx on public.client_errors (staff_id);
create index if not exists credit_clients_created_by_idx on public.credit_clients (created_by);
create index if not exists credit_moves_created_by_idx on public.credit_moves (created_by);
create index if not exists credit_moves_day_id_idx on public.credit_moves (day_id);
create index if not exists credit_moves_ticket_id_idx on public.credit_moves (ticket_id);
create index if not exists door_entries_created_by_idx on public.door_entries (created_by);
create index if not exists door_entries_day_id_idx on public.door_entries (day_id);
create index if not exists door_entries_remittance_id_idx on public.door_entries (remittance_id);
create index if not exists feedback_staff_id_idx on public.feedback (staff_id);
create index if not exists kept_bottles_closed_by_idx on public.kept_bottles (closed_by);
create index if not exists kept_bottles_created_by_idx on public.kept_bottles (created_by);
create index if not exists kept_bottles_product_id_idx on public.kept_bottles (product_id);
create index if not exists kitchen_orders_cook_id_idx on public.kitchen_orders (cook_id);
create index if not exists kitchen_orders_product_id_idx on public.kitchen_orders (product_id);
create index if not exists kitchen_orders_waitress_id_idx on public.kitchen_orders (waitress_id);
create index if not exists packaging_moves_bar_id_idx on public.packaging_moves (bar_id);
create index if not exists packaging_moves_created_by_idx on public.packaging_moves (created_by);
create index if not exists packaging_moves_po_id_idx on public.packaging_moves (po_id);
create index if not exists products_packaging_id_idx on public.products (packaging_id);
create index if not exists push_subscriptions_bar_id_idx on public.push_subscriptions (bar_id);
create index if not exists recipes_bar_id_idx on public.recipes (bar_id);
create index if not exists recipes_ingredient_id_idx on public.recipes (ingredient_id);
create index if not exists reservations_created_by_idx on public.reservations (created_by);
create index if not exists reservations_ticket_id_idx on public.reservations (ticket_id);
create index if not exists tickets_credit_client_idx on public.tickets (credit_client);

-- Volontairement laissé tel quel (documenté dans docs/base-de-donnees.md) :
-- - tables avec RLS sans politique (staff_pins, client_errors, packaging_moves, push_subscriptions) : accès
--   uniquement par fonctions SECURITY DEFINER, c'est le but ;
-- - fonctions SECURITY DEFINER appelables par « authenticated » : c'est l'API de l'application, chaque fonction
--   contrôle le bar et le rôle de l'appelant (gb_private.ctx(), need_manager(), need_pdg(), need_admin()…) ;
-- - extension pg_net dans le schéma public : la déplacer casserait les appels existants (net.http_post).
