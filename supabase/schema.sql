-- ══════════════════════════════════════════════════════════════════════════════
-- GesCo Bar · instantané du schéma (généré par tools/instantane_schema.sql, ne pas modifier à la main)
-- Référence de lecture. Pour changer la base : nouvelle migration dans supabase/migrations/.
-- ══════════════════════════════════════════════════════════════════════════════


-- ── Schémas ──
create schema if not exists gb_private;

create sequence if not exists public.feedback_id_seq;
create sequence if not exists public.platform_log_id_seq;
create sequence if not exists public.support_messages_id_seq;

-- ── Tables ──

create table gb_private.admin_alerts (
  id bigint generated always as identity not null,
  at timestamp with time zone default now() not null,
  title text
);

create table gb_private.admin_push (
  endpoint text not null,
  user_id uuid not null,
  p256dh text not null,
  auth text not null,
  ua text,
  created_at timestamp with time zone default now() not null,
  last_ok timestamp with time zone
);

create table gb_private.ai_health (
  id integer default 1 not null,
  status text default 'inconnu'::text not null,
  detail text,
  checked_at timestamp with time zone,
  changed_at timestamp with time zone,
  last_ok_at timestamp with time zone
);

create table gb_private.assist_usage (
  key text not null,
  day date default CURRENT_DATE not null,
  n integer default 0 not null
);

create table gb_private.invoice_counters (
  serie text not null,
  last integer default 0 not null
);

create table gb_private.pay_keys (
  bar_id uuid not null,
  provider text default 'notchpay'::text not null,
  public_key text not null,
  updated_at timestamp with time zone default now() not null
);

create table gb_private.platform_admins (
  user_id uuid not null,
  email text,
  created_at timestamp with time zone default now() not null
);

create table gb_private.platform_setup (
  id integer default 1 not null,
  code_hash text not null,
  used_at timestamp with time zone
);

create table gb_private.push_config (
  id integer default 1 not null,
  vapid_public text,
  vapid_private text,
  hook_secret text default encode(gen_random_bytes(24), 'hex'::text) not null
);

create table gb_private.remit_alerts (
  staff_id uuid not null,
  oldest timestamp with time zone not null,
  level integer not null,
  sent_at timestamp with time zone default now() not null
);

create table gb_private.staff_pins (
  staff_id uuid not null,
  pin_hash text not null,
  failed_attempts integer default 0 not null,
  locked_until timestamp with time zone
);

create table public.attendance (
  id uuid default gen_random_uuid() not null,
  bar_id uuid not null,
  staff_id uuid not null,
  day date not null,
  status text not null,
  arrived_at timestamp with time zone,
  left_at timestamp with time zone,
  late_minutes integer default 0 not null,
  note text,
  recorded_by uuid,
  updated_at timestamp with time zone default now() not null
);

create table public.audit_log (
  id bigint generated always as identity not null,
  bar_id uuid not null,
  staff_id uuid,
  action text not null,
  details jsonb default '{}'::jsonb not null,
  created_at timestamp with time zone default now() not null
);

create table public.bar_groups (
  id uuid default gen_random_uuid() not null,
  name text not null,
  owner_user uuid,
  created_at timestamp with time zone default now() not null
);
comment on table public.bar_groups is 'Groupe d''établissements d''un même patron (vue d''ensemble et passage d''un bar à l''autre).';

create table public.bars (
  id uuid default gen_random_uuid() not null,
  name text not null,
  code text not null,
  city text,
  owner_user uuid,
  cash_cap integer default 20000 not null,
  low_stock integer default 12 not null,
  next_ticket integer default 1 not null,
  next_voucher integer default 1 not null,
  plan text default 'beta'::text not null,
  created_at timestamp with time zone default now() not null,
  legal_name text,
  niu text,
  id_doc_path text,
  kyc_status text default 'non_renseigne'::text not null,
  om_code text,
  mtn_code text,
  om_ussd text default '#150*47*{code}*{montant}#'::text not null,
  mtn_ussd text default '*126*4*{code}*{montant}#'::text not null,
  push_enabled boolean default false not null,
  plan_until date,
  plan_trial_until timestamp with time zone,
  trial_plan text,
  suspended boolean default false not null,
  admin_note text,
  kitchen_on boolean default false not null,
  next_bon integer default 1 not null,
  plan_cfg jsonb,
  sub_test_price integer,
  suspend_reason text,
  suspended_at timestamp with time zone,
  opts jsonb default '{}'::jsonb not null,
  logo_path text,
  group_id uuid
);

create table public.cash_handovers (
  id uuid default gen_random_uuid() not null,
  bar_id uuid not null,
  day_id uuid not null,
  from_staff uuid not null,
  to_staff uuid,
  period_start timestamp with time zone not null,
  counted integer not null,
  expected integer not null,
  diff integer not null,
  summary jsonb,
  note text,
  created_at timestamp with time zone default now() not null,
  confirmed_at timestamp with time zone
);

create table public.client_errors (
  id bigint generated always as identity not null,
  sig text not null,
  source text not null,
  message text not null,
  stack text,
  url text,
  tab text,
  role text,
  version text,
  ua text,
  bar_id uuid,
  staff_id uuid,
  count integer default 1 not null,
  first_at timestamp with time zone default now() not null,
  last_at timestamp with time zone default now() not null,
  resolved_at timestamp with time zone
);

create table public.credit_clients (
  id uuid default gen_random_uuid() not null,
  bar_id uuid not null,
  name text not null,
  phone text,
  credit_limit integer default 20000 not null,
  active boolean default true not null,
  note text,
  created_by uuid,
  created_at timestamp with time zone default now() not null
);

create table public.credit_moves (
  id uuid default gen_random_uuid() not null,
  bar_id uuid not null,
  client_id uuid not null,
  ticket_id uuid,
  kind text not null,
  amount integer not null,
  method text,
  day_id uuid,
  created_by uuid,
  created_at timestamp with time zone default now() not null,
  note text
);

create table public.delivery_scans (
  id uuid default gen_random_uuid() not null,
  bar_id uuid not null,
  created_by uuid,
  created_at timestamp with time zone default now() not null,
  status text default 'en_cours'::text not null,
  photo text,
  result jsonb,
  supplier text,
  doc_ref text,
  items jsonb,
  total integer,
  po_id uuid,
  applied_at timestamp with time zone,
  applied_by uuid,
  model text,
  error text
);
comment on table public.delivery_scans is 'Bons de livraison photographiés : lecture par l''IA (result), puis ce qui a été réellement ajouté au stock (items).';

create table public.door_entries (
  id uuid default gen_random_uuid() not null,
  bar_id uuid not null,
  day_id uuid,
  label text not null,
  qty integer not null,
  unit_price integer not null,
  total integer not null,
  method text not null,
  remittance_id uuid,
  created_by uuid,
  created_at timestamp with time zone default now() not null
);

create table public.expenses (
  id uuid default gen_random_uuid() not null,
  bar_id uuid not null,
  day date not null,
  category text not null,
  label text,
  amount integer not null,
  method text default 'cash'::text not null,
  created_by uuid,
  created_at timestamp with time zone default now() not null,
  advance_id uuid
);

create table public.feedback (
  id bigint default nextval('feedback_id_seq'::regclass) not null,
  bar_id uuid not null,
  staff_id uuid,
  role text,
  rating integer not null,
  topics text[] default '{}'::text[] not null,
  message text,
  created_at timestamp with time zone default now() not null,
  admin_seen_at timestamp with time zone
);

create table public.holdings (
  bar_id uuid not null,
  waitress_id uuid not null,
  product_id uuid not null,
  qty integer default 0 not null
);

create table public.invoices (
  id uuid default gen_random_uuid() not null,
  bar_id uuid,
  subscription_id uuid,
  number text not null,
  issued_at timestamp with time zone default now() not null,
  plan text not null,
  plan_label text not null,
  months integer not null,
  amount integer not null,
  unit_price integer not null,
  period_from date,
  period_to date,
  client jsonb not null,
  payer jsonb not null,
  seller jsonb not null,
  is_test boolean default false not null,
  pdf_path text,
  email_to text[] default '{}'::text[] not null,
  email_status text default 'en_attente'::text not null,
  email_at timestamp with time zone,
  email_error text,
  attempts integer default 0 not null,
  locked_at timestamp with time zone,
  title text default 'Reçu de paiement'::text not null
);

create table public.kept_bottles (
  id uuid default gen_random_uuid() not null,
  bar_id uuid not null,
  client text not null,
  phone text,
  product_id uuid not null,
  level text default '1/2'::text not null,
  tag text,
  note text,
  status text default 'gardee'::text not null,
  created_by uuid,
  created_at timestamp with time zone default now() not null,
  closed_by uuid,
  closed_at timestamp with time zone
);

create table public.kitchen_orders (
  id uuid default gen_random_uuid() not null,
  bar_id uuid not null,
  ticket_id uuid not null,
  product_id uuid not null,
  waitress_id uuid not null,
  label text,
  ticket_no integer,
  bon integer not null,
  qty integer not null,
  status text default 'attente'::text not null,
  created_at timestamp with time zone default now() not null,
  started_at timestamp with time zone,
  ready_at timestamp with time zone,
  served_at timestamp with time zone,
  cook_id uuid,
  note text,
  decided_at timestamp with time zone,
  decided_by uuid
);

create table public.leave_requests (
  id uuid default gen_random_uuid() not null,
  bar_id uuid not null,
  staff_id uuid not null,
  day_from date not null,
  day_to date not null,
  reason text not null,
  status text default 'en_attente'::text not null,
  decided_by uuid,
  decided_at timestamp with time zone,
  created_at timestamp with time zone default now() not null
);

create table public.market_advances (
  id uuid default gen_random_uuid() not null,
  bar_id uuid not null,
  cook_id uuid not null,
  amount integer not null,
  returned integer,
  status text default 'ouverte'::text not null,
  created_by uuid,
  created_at timestamp with time zone default now() not null,
  closed_by uuid,
  closed_at timestamp with time zone
);
comment on table public.market_advances is 'Argent du marché remis par la caissière au cuisinier (sort du tiroir), puis soldé avec la monnaie rendue.';

create table public.momo_requests (
  id uuid default gen_random_uuid() not null,
  bar_id uuid not null,
  ticket_id uuid not null,
  staff_id uuid not null,
  phone text,
  operator text not null,
  amount integer not null,
  provider_ref text,
  status text default 'en_cours'::text not null,
  message text,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  pay_url text
);

create table public.packaging_moves (
  id uuid default gen_random_uuid() not null,
  bar_id uuid not null,
  packaging_id uuid not null,
  kind text not null,
  qty integer not null,
  theo integer,
  po_id uuid,
  note text,
  created_by uuid,
  created_at timestamp with time zone default now() not null
);

create table public.packagings (
  id uuid default gen_random_uuid() not null,
  bar_id uuid not null,
  name text not null,
  deposit integer default 0 not null,
  per_crate integer default 12 not null,
  active boolean default true not null,
  created_at timestamp with time zone default now() not null
);

create table public.payroll (
  id uuid default gen_random_uuid() not null,
  bar_id uuid not null,
  staff_id uuid not null,
  month text not null,
  base integer not null,
  bonus integer default 0 not null,
  deduction integer default 0 not null,
  net integer not null,
  method text default 'cash'::text not null,
  note text,
  expense_id uuid,
  paid_by uuid,
  paid_at timestamp with time zone default now() not null
);

create table public.platform_config (
  id integer default 1 not null,
  om_code text,
  mtn_code text,
  phone text,
  whatsapp text,
  holder_name text,
  om_number text,
  mtn_number text,
  om_tpl text,
  mtn_tpl text,
  trial_days integer,
  sub_push boolean default false not null,
  seller jsonb default jsonb_build_object('nom', 'Biyong Biyong Simon Steve', 'statut', 'Entrepreneur individuel', 'enseigne', 'BISMO AGENCY', 'niu', 'P019718058368X', 'rccm', 'En cours d''immatriculation', 'adresse', 'Ngousso, Yaoundé, Cameroun', 'email', 'biyongsimonsteve@gmail.com', 'telephone', '+237 691 46 81 75', 'telephone2', '+237 673 38 39 51', 'site', 'gescobar-cm.pages.dev', 'titre', 'Reçu de paiement', 'prefixe', 'R') not null,
  wa_on boolean default false not null
);

create table public.platform_log (
  id bigint default nextval('platform_log_id_seq'::regclass) not null,
  admin_id uuid,
  action text not null,
  bar_id uuid,
  data jsonb,
  created_at timestamp with time zone default now() not null
);

create table public.products (
  id uuid default gen_random_uuid() not null,
  bar_id uuid not null,
  name text not null,
  category text default 'Bières'::text not null,
  price integer not null,
  stock integer default 0 not null,
  active boolean default true not null,
  sort integer default 0 not null,
  created_at timestamp with time zone default now() not null,
  unit text default 'bouteille'::text not null,
  parent_id uuid,
  doses integer,
  low_at integer,
  cost integer default 0 not null,
  image text,
  reorder_min integer,
  pack integer,
  packaging_id uuid,
  night_price integer
);

create table public.purchase_orders (
  id uuid default gen_random_uuid() not null,
  bar_id uuid not null,
  number integer not null,
  supplier text,
  supplier_phone text,
  status text default 'envoye'::text not null,
  items jsonb default '[]'::jsonb not null,
  total integer default 0 not null,
  created_by uuid,
  created_at timestamp with time zone default now() not null,
  received_at timestamp with time zone,
  received_by uuid,
  empties jsonb default '[]'::jsonb not null
);

create table public.push_subscriptions (
  id uuid default gen_random_uuid() not null,
  bar_id uuid not null,
  staff_id uuid not null,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  ua text,
  created_at timestamp with time zone default now() not null,
  last_ok timestamp with time zone
);

create table public.recipes (
  bar_id uuid not null,
  dish_id uuid not null,
  ingredient_id uuid not null,
  qty numeric not null
);

create table public.remittances (
  id uuid default gen_random_uuid() not null,
  bar_id uuid not null,
  day_id uuid not null,
  waitress_id uuid not null,
  expected integer not null,
  received integer not null,
  diff integer generated always as ((received - expected)) stored,
  ticket_count integer not null,
  created_by uuid,
  created_at timestamp with time zone default now() not null
);

create table public.reservations (
  id uuid default gen_random_uuid() not null,
  bar_id uuid not null,
  day date not null,
  hour text,
  name text not null,
  phone text,
  people integer,
  table_label text,
  min_spend integer default 0 not null,
  status text default 'prevue'::text not null,
  ticket_id uuid,
  note text,
  created_by uuid,
  created_at timestamp with time zone default now() not null
);

create table public.service_days (
  id uuid default gen_random_uuid() not null,
  bar_id uuid not null,
  business_date date not null,
  status text default 'open'::text not null,
  opened_at timestamp with time zone default now() not null,
  opened_by uuid,
  closed_at timestamp with time zone,
  closed_by uuid,
  counted_cash integer,
  expected_cash integer,
  summary jsonb
);

create table public.shifts (
  id uuid default gen_random_uuid() not null,
  bar_id uuid not null,
  staff_id uuid not null,
  day date not null,
  kind text default 'travail'::text not null,
  start_time time without time zone,
  end_time time without time zone,
  note text,
  updated_by uuid,
  updated_at timestamp with time zone default now() not null
);

create table public.staff (
  id uuid default gen_random_uuid() not null,
  bar_id uuid not null,
  user_id uuid,
  name text not null,
  role text not null,
  active boolean default true not null,
  created_at timestamp with time zone default now() not null,
  phone text,
  head boolean default false not null
);

create table public.staff_salaries (
  staff_id uuid not null,
  bar_id uuid not null,
  salary integer default 0 not null,
  updated_at timestamp with time zone default now() not null
);

create table public.stock_moves (
  id uuid default gen_random_uuid() not null,
  bar_id uuid not null,
  product_id uuid not null,
  waitress_id uuid,
  qty integer not null,
  kind text not null,
  created_by uuid,
  created_at timestamp with time zone default now() not null,
  unit_cost integer
);

create table public.subscriptions (
  id uuid default gen_random_uuid() not null,
  bar_id uuid not null,
  plan text not null,
  months integer not null,
  amount integer not null,
  method text not null,
  reference text not null,
  status text default 'en_attente'::text not null,
  requested_by uuid,
  created_at timestamp with time zone default now() not null,
  decided_at timestamp with time zone,
  proof_path text,
  pay_ref text,
  admin_note text,
  decided_by uuid,
  channel text default 'transfert'::text not null,
  provider_ref text,
  payer_phone text,
  is_test boolean default false not null
);

create table public.support_messages (
  id bigint default nextval('support_messages_id_seq'::regclass) not null,
  thread_id uuid not null,
  sender text not null,
  body text not null,
  created_at timestamp with time zone default now() not null,
  files text[]
);

create table public.support_threads (
  id uuid default gen_random_uuid() not null,
  bar_id uuid,
  staff_id uuid,
  anon_hash text,
  contact text,
  status text default 'ia'::text not null,
  urgence text,
  summary text,
  created_at timestamp with time zone default now() not null,
  last_msg_at timestamp with time zone default now() not null,
  admin_seen_at timestamp with time zone,
  kind text default 'aide'::text not null
);

create table public.ticket_items (
  ticket_id uuid not null,
  product_id uuid not null,
  bar_id uuid not null,
  qty integer not null,
  unit_price integer not null
);

create table public.tickets (
  id uuid default gen_random_uuid() not null,
  bar_id uuid not null,
  day_id uuid not null,
  number integer not null,
  waitress_id uuid not null,
  client_label text not null,
  status text default 'draft'::text not null,
  pay_method text,
  total integer default 0 not null,
  received integer,
  change_due integer default 0 not null,
  change_status text default 'none'::text not null,
  corrections integer default 0 not null,
  cancel_requested boolean default false not null,
  voucher_id uuid,
  created_at timestamp with time zone default now() not null,
  sent_at timestamp with time zone,
  cashed_at timestamp with time zone,
  paid_at timestamp with time zone,
  updated_at timestamp with time zone default now() not null,
  served_at timestamp with time zone,
  credit_client uuid
);

create table public.vouchers (
  id uuid default gen_random_uuid() not null,
  bar_id uuid not null,
  number text not null,
  code text not null,
  amount integer not null,
  client_label text not null,
  waitress_id uuid,
  ticket_id uuid,
  status text default 'active'::text not null,
  issued_by uuid,
  issued_at timestamp with time zone default now() not null,
  used_by uuid,
  used_at timestamp with time zone
);

create table public.wa_contacts (
  phone text not null,
  name text,
  last_in_at timestamp with time zone,
  paused_until timestamp with time zone,
  lead jsonb,
  lead_at timestamp with time zone,
  created_at timestamp with time zone default now() not null
);
comment on table public.wa_contacts is 'Personnes qui ont écrit au WhatsApp de GesCo : pause de l''agent quand BISMO Agency répond, prospects.';

create table public.wa_link_codes (
  code text not null,
  staff_id uuid not null,
  expires_at timestamp with time zone not null
);

create table public.wa_links (
  phone text not null,
  staff_id uuid not null,
  bar_id uuid not null,
  notify boolean default true not null,
  linked_at timestamp with time zone default now() not null
);
comment on table public.wa_links is 'WhatsApp de la direction relié à GesCo (bilan, alertes, questions sur le bar).';

create table public.wa_messages (
  id bigint generated always as identity not null,
  phone text not null,
  direction text not null,
  kind text default 'text'::text not null,
  body text,
  wa_id text,
  bar_id uuid,
  created_at timestamp with time zone default now() not null
);
comment on table public.wa_messages is 'Messages WhatsApp reçus et envoyés par l''agent (gardés 90 jours).';

create table public.wa_outbox (
  id uuid default gen_random_uuid() not null,
  phone text not null,
  template text not null,
  params jsonb default '[]'::jsonb not null,
  bar_id uuid,
  dedup text,
  status text default 'en_attente'::text not null,
  attempts integer default 0 not null,
  error text,
  created_at timestamp with time zone default now() not null,
  sent_at timestamp with time zone
);
comment on table public.wa_outbox is 'Messages WhatsApp à envoyer à l''initiative de GesCo (modèles approuvés par Meta).';

create table public.weekly_reports (
  id uuid default gen_random_uuid() not null,
  bar_id uuid not null,
  week_start date not null,
  week_end date not null,
  stats jsonb not null,
  summary jsonb,
  source text,
  model text,
  status text default 'en_attente'::text not null,
  error text,
  attempts integer default 0 not null,
  locked_at timestamp with time zone,
  requested_by uuid,
  created_at timestamp with time zone default now() not null,
  ready_at timestamp with time zone
);
comment on table public.weekly_reports is 'Bilans de la semaine du PDG : chiffres exacts (stats) + commentaire de l''IA (summary).';

-- ── Clés primaires, contraintes d'unicité et de contrôle ──
alter table gb_private.admin_alerts add constraint admin_alerts_pkey PRIMARY KEY (id);
alter table gb_private.admin_push add constraint admin_push_pkey PRIMARY KEY (endpoint);
alter table gb_private.ai_health add constraint ai_health_id_check CHECK ((id = 1));
alter table gb_private.ai_health add constraint ai_health_pkey PRIMARY KEY (id);
alter table gb_private.ai_health add constraint ai_health_status_check CHECK ((status = ANY (ARRAY['inconnu'::text, 'ok'::text, 'credit'::text, 'cle'::text, 'absente'::text, 'surcharge'::text, 'erreur'::text])));
alter table gb_private.assist_usage add constraint assist_usage_pkey PRIMARY KEY (key, day);
alter table gb_private.invoice_counters add constraint invoice_counters_pkey PRIMARY KEY (serie);
alter table gb_private.pay_keys add constraint pay_keys_pkey PRIMARY KEY (bar_id);
alter table gb_private.platform_admins add constraint platform_admins_pkey PRIMARY KEY (user_id);
alter table gb_private.platform_setup add constraint platform_setup_id_check CHECK ((id = 1));
alter table gb_private.platform_setup add constraint platform_setup_pkey PRIMARY KEY (id);
alter table gb_private.push_config add constraint push_config_id_check CHECK ((id = 1));
alter table gb_private.push_config add constraint push_config_pkey PRIMARY KEY (id);
alter table gb_private.remit_alerts add constraint remit_alerts_pkey PRIMARY KEY (staff_id);
alter table gb_private.staff_pins add constraint staff_pins_pkey PRIMARY KEY (staff_id);
alter table public.attendance add constraint attendance_pkey PRIMARY KEY (id);
alter table public.attendance add constraint attendance_staff_id_day_key UNIQUE (staff_id, day);
alter table public.attendance add constraint attendance_status_check CHECK ((status = ANY (ARRAY['present'::text, 'retard'::text, 'absent'::text, 'permission'::text, 'repos'::text])));
alter table public.audit_log add constraint audit_log_pkey PRIMARY KEY (id);
alter table public.bar_groups add constraint bar_groups_name_check CHECK (((length(TRIM(BOTH FROM name)) >= 1) AND (length(TRIM(BOTH FROM name)) <= 60)));
alter table public.bar_groups add constraint bar_groups_pkey PRIMARY KEY (id);
alter table public.bars add constraint bars_cash_cap_check CHECK ((cash_cap >= 0));
alter table public.bars add constraint bars_code_key UNIQUE (code);
alter table public.bars add constraint bars_kyc_status_check CHECK ((kyc_status = ANY (ARRAY['non_renseigne'::text, 'a_verifier'::text, 'verifie'::text, 'refuse'::text])));
alter table public.bars add constraint bars_legal_name_check CHECK (((legal_name IS NULL) OR ((length(TRIM(BOTH FROM legal_name)) >= 2) AND (length(TRIM(BOTH FROM legal_name)) <= 120))));
alter table public.bars add constraint bars_low_stock_check CHECK ((low_stock >= 0));
alter table public.bars add constraint bars_mtn_code_check CHECK (((mtn_code IS NULL) OR (mtn_code ~ '^[0-9]{4,12}$'::text)));
alter table public.bars add constraint bars_name_check CHECK (((length(TRIM(BOTH FROM name)) >= 2) AND (length(TRIM(BOTH FROM name)) <= 80)));
alter table public.bars add constraint bars_niu_check CHECK (((niu IS NULL) OR (niu ~ '^[PM][0-9]{12}[A-Z]$'::text)));
alter table public.bars add constraint bars_om_code_check CHECK (((om_code IS NULL) OR (om_code ~ '^[0-9]{4,12}$'::text)));
alter table public.bars add constraint bars_pkey PRIMARY KEY (id);
alter table public.bars add constraint bars_sub_test_price_check CHECK (((sub_test_price IS NULL) OR ((sub_test_price >= 100) AND (sub_test_price <= 5000))));
alter table public.bars add constraint bars_suspend_reason_check CHECK (((suspend_reason IS NULL) OR (length(suspend_reason) <= 500)));
alter table public.cash_handovers add constraint cash_handovers_pkey PRIMARY KEY (id);
alter table public.client_errors add constraint client_errors_pkey PRIMARY KEY (id);
alter table public.client_errors add constraint client_errors_source_check CHECK ((source = ANY (ARRAY['app'::text, 'console'::text, 'surveillance'::text])));
alter table public.credit_clients add constraint credit_clients_credit_limit_check CHECK (((credit_limit >= 0) AND (credit_limit <= 10000000)));
alter table public.credit_clients add constraint credit_clients_name_check CHECK (((length(TRIM(BOTH FROM name)) >= 2) AND (length(TRIM(BOTH FROM name)) <= 60)));
alter table public.credit_clients add constraint credit_clients_note_check CHECK (((note IS NULL) OR (length(note) <= 200)));
alter table public.credit_clients add constraint credit_clients_phone_check CHECK (((phone IS NULL) OR (length(phone) <= 30)));
alter table public.credit_clients add constraint credit_clients_pkey PRIMARY KEY (id);
alter table public.credit_moves add constraint credit_moves_amount_check CHECK ((amount > 0));
alter table public.credit_moves add constraint credit_moves_kind_check CHECK ((kind = ANY (ARRAY['dette'::text, 'remboursement'::text])));
alter table public.credit_moves add constraint credit_moves_method_check CHECK (((method IS NULL) OR (method = ANY (ARRAY['cash'::text, 'momo'::text]))));
alter table public.credit_moves add constraint credit_moves_note_check CHECK (((note IS NULL) OR (length(note) <= 200)));
alter table public.credit_moves add constraint credit_moves_pkey PRIMARY KEY (id);
alter table public.delivery_scans add constraint delivery_scans_pkey PRIMARY KEY (id);
alter table public.delivery_scans add constraint delivery_scans_status_check CHECK ((status = ANY (ARRAY['en_cours'::text, 'lu'::text, 'echec'::text, 'applique'::text])));
alter table public.door_entries add constraint door_entries_label_check CHECK (((length(label) >= 1) AND (length(label) <= 40)));
alter table public.door_entries add constraint door_entries_method_check CHECK ((method = ANY (ARRAY['cash'::text, 'momo'::text])));
alter table public.door_entries add constraint door_entries_pkey PRIMARY KEY (id);
alter table public.door_entries add constraint door_entries_qty_check CHECK (((qty >= 1) AND (qty <= 500)));
alter table public.door_entries add constraint door_entries_unit_price_check CHECK (((unit_price >= 0) AND (unit_price <= 1000000)));
alter table public.expenses add constraint expenses_amount_check CHECK ((amount > 0));
alter table public.expenses add constraint expenses_method_check CHECK ((method = ANY (ARRAY['cash'::text, 'momo'::text, 'banque'::text, 'tiroir'::text, 'avance'::text])));
alter table public.expenses add constraint expenses_pkey PRIMARY KEY (id);
alter table public.feedback add constraint feedback_message_check CHECK (((message IS NULL) OR (length(message) <= 2000)));
alter table public.feedback add constraint feedback_pkey PRIMARY KEY (id);
alter table public.feedback add constraint feedback_rating_check CHECK (((rating >= 1) AND (rating <= 5)));
alter table public.holdings add constraint holdings_pkey PRIMARY KEY (waitress_id, product_id);
alter table public.invoices add constraint invoices_email_status_check CHECK ((email_status = ANY (ARRAY['en_attente'::text, 'envoi'::text, 'envoye'::text, 'sans_cle'::text, 'sans_adresse'::text, 'echec'::text])));
alter table public.invoices add constraint invoices_number_key UNIQUE (number);
alter table public.invoices add constraint invoices_pkey PRIMARY KEY (id);
alter table public.invoices add constraint invoices_subscription_id_key UNIQUE (subscription_id);
alter table public.kept_bottles add constraint kept_bottles_client_check CHECK (((length(TRIM(BOTH FROM client)) >= 2) AND (length(TRIM(BOTH FROM client)) <= 60)));
alter table public.kept_bottles add constraint kept_bottles_level_check CHECK ((level = ANY (ARRAY['3/4'::text, '1/2'::text, '1/4'::text, 'fond'::text])));
alter table public.kept_bottles add constraint kept_bottles_note_check CHECK (((note IS NULL) OR (length(note) <= 200)));
alter table public.kept_bottles add constraint kept_bottles_phone_check CHECK (((phone IS NULL) OR (length(phone) <= 30)));
alter table public.kept_bottles add constraint kept_bottles_pkey PRIMARY KEY (id);
alter table public.kept_bottles add constraint kept_bottles_status_check CHECK ((status = ANY (ARRAY['gardee'::text, 'rendue'::text, 'retiree'::text])));
alter table public.kept_bottles add constraint kept_bottles_tag_check CHECK (((tag IS NULL) OR (length(tag) <= 20)));
alter table public.kitchen_orders add constraint kitchen_orders_pkey PRIMARY KEY (id);
alter table public.kitchen_orders add constraint kitchen_orders_qty_check CHECK ((qty > 0));
alter table public.kitchen_orders add constraint kitchen_orders_status_check CHECK ((status = ANY (ARRAY['attente'::text, 'prep'::text, 'pret'::text, 'servi'::text, 'annule'::text, 'a_decider'::text, 'revente'::text, 'reutilise'::text, 'personnel'::text, 'perte'::text])));
alter table public.leave_requests add constraint leave_requests_check CHECK ((day_to >= day_from));
alter table public.leave_requests add constraint leave_requests_pkey PRIMARY KEY (id);
alter table public.leave_requests add constraint leave_requests_status_check CHECK ((status = ANY (ARRAY['en_attente'::text, 'acceptee'::text, 'refusee'::text])));
alter table public.market_advances add constraint market_advances_amount_check CHECK (((amount > 0) AND (amount <= 5000000)));
alter table public.market_advances add constraint market_advances_pkey PRIMARY KEY (id);
alter table public.market_advances add constraint market_advances_returned_check CHECK ((returned >= 0));
alter table public.market_advances add constraint market_advances_status_check CHECK ((status = ANY (ARRAY['ouverte'::text, 'soldee'::text])));
alter table public.momo_requests add constraint momo_requests_operator_check CHECK ((operator = ANY (ARRAY['orange'::text, 'mtn'::text, 'lien'::text])));
alter table public.momo_requests add constraint momo_requests_pkey PRIMARY KEY (id);
alter table public.momo_requests add constraint momo_requests_status_check CHECK ((status = ANY (ARRAY['en_cours'::text, 'reussi'::text, 'echoue'::text])));
alter table public.packaging_moves add constraint packaging_moves_kind_check CHECK ((kind = ANY (ARRAY['comptage'::text, 'retour'::text, 'casse'::text])));
alter table public.packaging_moves add constraint packaging_moves_note_check CHECK (((note IS NULL) OR (length(note) <= 200)));
alter table public.packaging_moves add constraint packaging_moves_pkey PRIMARY KEY (id);
alter table public.packaging_moves add constraint packaging_moves_qty_check CHECK (((qty >= 0) AND (qty <= 100000)));
alter table public.packagings add constraint packagings_deposit_check CHECK (((deposit >= 0) AND (deposit <= 100000)));
alter table public.packagings add constraint packagings_name_check CHECK (((length(TRIM(BOTH FROM name)) >= 2) AND (length(TRIM(BOTH FROM name)) <= 60)));
alter table public.packagings add constraint packagings_per_crate_check CHECK (((per_crate >= 1) AND (per_crate <= 48)));
alter table public.packagings add constraint packagings_pkey PRIMARY KEY (id);
alter table public.payroll add constraint payroll_method_check CHECK ((method = ANY (ARRAY['cash'::text, 'momo'::text, 'banque'::text])));
alter table public.payroll add constraint payroll_month_check CHECK ((month ~ '^[0-9]{4}-[0-9]{2}$'::text));
alter table public.payroll add constraint payroll_net_check CHECK ((net >= 0));
alter table public.payroll add constraint payroll_pkey PRIMARY KEY (id);
alter table public.payroll add constraint payroll_staff_id_month_key UNIQUE (staff_id, month);
alter table public.platform_config add constraint platform_config_id_check CHECK ((id = 1));
alter table public.platform_config add constraint platform_config_pkey PRIMARY KEY (id);
alter table public.platform_config add constraint platform_config_trial_days_check CHECK (((trial_days IS NULL) OR ((trial_days >= 1) AND (trial_days <= 90))));
alter table public.platform_log add constraint platform_log_pkey PRIMARY KEY (id);
alter table public.products add constraint products_bar_id_name_key UNIQUE (bar_id, name);
alter table public.products add constraint products_cost_check CHECK ((cost >= 0));
alter table public.products add constraint products_doses_check CHECK (((doses IS NULL) OR ((doses >= 2) AND (doses <= 200))));
alter table public.products add constraint products_low_at_check CHECK (((low_at IS NULL) OR (low_at >= 0)));
alter table public.products add constraint products_name_check CHECK (((length(TRIM(BOTH FROM name)) >= 1) AND (length(TRIM(BOTH FROM name)) <= 60)));
alter table public.products add constraint products_night_price_check CHECK (((night_price IS NULL) OR ((night_price >= 0) AND (night_price <= 10000000))));
alter table public.products add constraint products_pkey PRIMARY KEY (id);
alter table public.products add constraint products_price_check CHECK ((price >= 0));
alter table public.purchase_orders add constraint purchase_orders_pkey PRIMARY KEY (id);
alter table public.purchase_orders add constraint purchase_orders_status_check CHECK ((status = ANY (ARRAY['envoye'::text, 'recu'::text, 'annule'::text])));
alter table public.push_subscriptions add constraint push_subscriptions_endpoint_key UNIQUE (endpoint);
alter table public.push_subscriptions add constraint push_subscriptions_pkey PRIMARY KEY (id);
alter table public.recipes add constraint recipes_pkey PRIMARY KEY (dish_id, ingredient_id);
alter table public.recipes add constraint recipes_qty_check CHECK (((qty > (0)::numeric) AND (qty <= (100000)::numeric)));
alter table public.remittances add constraint remittances_pkey PRIMARY KEY (id);
alter table public.reservations add constraint reservations_hour_check CHECK (((hour IS NULL) OR (hour ~ '^\d{2}:\d{2}$'::text)));
alter table public.reservations add constraint reservations_min_spend_check CHECK (((min_spend >= 0) AND (min_spend <= 100000000)));
alter table public.reservations add constraint reservations_name_check CHECK (((length(TRIM(BOTH FROM name)) >= 2) AND (length(TRIM(BOTH FROM name)) <= 60)));
alter table public.reservations add constraint reservations_note_check CHECK (((note IS NULL) OR (length(note) <= 200)));
alter table public.reservations add constraint reservations_people_check CHECK (((people IS NULL) OR ((people >= 1) AND (people <= 200))));
alter table public.reservations add constraint reservations_phone_check CHECK (((phone IS NULL) OR (length(phone) <= 30)));
alter table public.reservations add constraint reservations_pkey PRIMARY KEY (id);
alter table public.reservations add constraint reservations_status_check CHECK ((status = ANY (ARRAY['prevue'::text, 'arrivee'::text, 'terminee'::text, 'annulee'::text, 'absente'::text])));
alter table public.reservations add constraint reservations_table_label_check CHECK (((table_label IS NULL) OR (length(table_label) <= 40)));
alter table public.service_days add constraint service_days_pkey PRIMARY KEY (id);
alter table public.service_days add constraint service_days_status_check CHECK ((status = ANY (ARRAY['open'::text, 'closed'::text])));
alter table public.shifts add constraint shifts_check CHECK (((kind = 'repos'::text) OR ((start_time IS NOT NULL) AND (end_time IS NOT NULL))));
alter table public.shifts add constraint shifts_kind_check CHECK ((kind = ANY (ARRAY['travail'::text, 'repos'::text])));
alter table public.shifts add constraint shifts_pkey PRIMARY KEY (id);
alter table public.shifts add constraint shifts_staff_id_day_key UNIQUE (staff_id, day);
alter table public.staff_salaries add constraint staff_salaries_pkey PRIMARY KEY (staff_id);
alter table public.staff_salaries add constraint staff_salaries_salary_check CHECK ((salary >= 0));
alter table public.staff add constraint staff_bar_id_name_key UNIQUE (bar_id, name);
alter table public.staff add constraint staff_name_check CHECK (((length(TRIM(BOTH FROM name)) >= 1) AND (length(TRIM(BOTH FROM name)) <= 40)));
alter table public.staff add constraint staff_pkey PRIMARY KEY (id);
alter table public.staff add constraint staff_role_check CHECK ((role = ANY (ARRAY['pdg'::text, 'directeur'::text, 'caisse'::text, 'serveuse'::text, 'cuisine'::text])));
alter table public.staff add constraint staff_user_id_key UNIQUE (user_id);
alter table public.stock_moves add constraint stock_moves_kind_check CHECK ((kind = ANY (ARRAY['appro'::text, 'dotation'::text, 'reprise'::text, 'ajustement'::text, 'ouverture'::text, 'vente_comptoir'::text, 'inventaire'::text, 'cuisine'::text, 'cuisine_retour'::text])));
alter table public.stock_moves add constraint stock_moves_pkey PRIMARY KEY (id);
alter table public.stock_moves add constraint stock_moves_unit_cost_check CHECK (((unit_cost IS NULL) OR (unit_cost >= 0)));
alter table public.subscriptions add constraint subscriptions_channel_check CHECK ((channel = ANY (ARRAY['transfert'::text, 'notchpay'::text])));
alter table public.subscriptions add constraint subscriptions_invoice TRIGGER DEFERRABLE INITIALLY DEFERRED;
alter table public.subscriptions add constraint subscriptions_method_check CHECK ((method = ANY (ARRAY['orange'::text, 'mtn'::text])));
alter table public.subscriptions add constraint subscriptions_months_check CHECK ((months = ANY (ARRAY[1, 3, 6, 12])));
alter table public.subscriptions add constraint subscriptions_pkey PRIMARY KEY (id);
alter table public.subscriptions add constraint subscriptions_plan_check CHECK ((plan = ANY (ARRAY['bar'::text, 'resto'::text, 'lounge'::text, 'simple'::text, 'premium'::text, 'gold'::text])));
alter table public.subscriptions add constraint subscriptions_status_check CHECK ((status = ANY (ARRAY['en_attente'::text, 'validee'::text, 'refusee'::text, 'echouee'::text])));
alter table public.support_messages add constraint support_messages_body_check CHECK (((length(body) >= 1) AND (length(body) <= 4000)));
alter table public.support_messages add constraint support_messages_pkey PRIMARY KEY (id);
alter table public.support_messages add constraint support_messages_sender_check CHECK ((sender = ANY (ARRAY['client'::text, 'ia'::text, 'bismo'::text])));
alter table public.support_threads add constraint support_threads_kind_check CHECK ((kind = ANY (ARRAY['aide'::text, 'reactivation'::text])));
alter table public.support_threads add constraint support_threads_pkey PRIMARY KEY (id);
alter table public.support_threads add constraint support_threads_status_check CHECK ((status = ANY (ARRAY['ia'::text, 'transmis'::text, 'resolu'::text])));
alter table public.ticket_items add constraint ticket_items_pkey PRIMARY KEY (ticket_id, product_id);
alter table public.ticket_items add constraint ticket_items_qty_check CHECK ((qty > 0));
alter table public.tickets add constraint tickets_change_status_check CHECK ((change_status = ANY (ARRAY['none'::text, 'pending'::text, 'given'::text, 'voucher'::text])));
alter table public.tickets add constraint tickets_pay_method_check CHECK ((pay_method = ANY (ARRAY['cash'::text, 'momo'::text, 'credit'::text])));
alter table public.tickets add constraint tickets_pkey PRIMARY KEY (id);
alter table public.tickets add constraint tickets_status_check CHECK ((status = ANY (ARRAY['draft'::text, 'sent'::text, 'cashed'::text, 'paid'::text, 'cancelled'::text])));
alter table public.vouchers add constraint vouchers_amount_check CHECK ((amount > 0));
alter table public.vouchers add constraint vouchers_bar_id_number_key UNIQUE (bar_id, number);
alter table public.vouchers add constraint vouchers_code_key UNIQUE (code);
alter table public.vouchers add constraint vouchers_pkey PRIMARY KEY (id);
alter table public.vouchers add constraint vouchers_status_check CHECK ((status = ANY (ARRAY['active'::text, 'used'::text, 'void'::text])));
alter table public.wa_contacts add constraint wa_contacts_pkey PRIMARY KEY (phone);
alter table public.wa_link_codes add constraint wa_link_codes_pkey PRIMARY KEY (code);
alter table public.wa_links add constraint wa_links_phone_check CHECK ((phone ~ '^[0-9]{8,15}$'::text));
alter table public.wa_links add constraint wa_links_pkey PRIMARY KEY (phone);
alter table public.wa_links add constraint wa_links_staff_id_key UNIQUE (staff_id);
alter table public.wa_messages add constraint wa_messages_direction_check CHECK ((direction = ANY (ARRAY['in'::text, 'out'::text, 'echo'::text])));
alter table public.wa_messages add constraint wa_messages_pkey PRIMARY KEY (id);
alter table public.wa_messages add constraint wa_messages_wa_id_key UNIQUE (wa_id);
alter table public.wa_outbox add constraint wa_outbox_dedup_key UNIQUE (dedup);
alter table public.wa_outbox add constraint wa_outbox_pkey PRIMARY KEY (id);
alter table public.wa_outbox add constraint wa_outbox_status_check CHECK ((status = ANY (ARRAY['en_attente'::text, 'envoye'::text, 'echec'::text])));
alter table public.weekly_reports add constraint weekly_reports_bar_id_week_start_key UNIQUE (bar_id, week_start);
alter table public.weekly_reports add constraint weekly_reports_pkey PRIMARY KEY (id);
alter table public.weekly_reports add constraint weekly_reports_status_check CHECK ((status = ANY (ARRAY['en_attente'::text, 'pret'::text, 'echec'::text])));

-- ── Clés étrangères ──
alter table gb_private.pay_keys add constraint pay_keys_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table gb_private.platform_admins add constraint platform_admins_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table gb_private.remit_alerts add constraint remit_alerts_staff_id_fkey FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE;
alter table gb_private.staff_pins add constraint staff_pins_staff_id_fkey FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE;
alter table public.attendance add constraint attendance_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.attendance add constraint attendance_recorded_by_fkey FOREIGN KEY (recorded_by) REFERENCES staff(id);
alter table public.attendance add constraint attendance_staff_id_fkey FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE;
alter table public.audit_log add constraint audit_log_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.audit_log add constraint audit_log_staff_id_fkey FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE SET NULL;
alter table public.bar_groups add constraint bar_groups_owner_user_fkey FOREIGN KEY (owner_user) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table public.bars add constraint bars_group_id_fkey FOREIGN KEY (group_id) REFERENCES bar_groups(id) ON DELETE SET NULL;
alter table public.bars add constraint bars_owner_user_fkey FOREIGN KEY (owner_user) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table public.cash_handovers add constraint cash_handovers_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.cash_handovers add constraint cash_handovers_day_id_fkey FOREIGN KEY (day_id) REFERENCES service_days(id) ON DELETE CASCADE;
alter table public.cash_handovers add constraint cash_handovers_from_staff_fkey FOREIGN KEY (from_staff) REFERENCES staff(id);
alter table public.cash_handovers add constraint cash_handovers_to_staff_fkey FOREIGN KEY (to_staff) REFERENCES staff(id);
alter table public.client_errors add constraint client_errors_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE SET NULL;
alter table public.client_errors add constraint client_errors_staff_id_fkey FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE SET NULL;
alter table public.credit_clients add constraint credit_clients_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.credit_clients add constraint credit_clients_created_by_fkey FOREIGN KEY (created_by) REFERENCES staff(id);
alter table public.credit_moves add constraint credit_moves_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.credit_moves add constraint credit_moves_client_id_fkey FOREIGN KEY (client_id) REFERENCES credit_clients(id) ON DELETE CASCADE;
alter table public.credit_moves add constraint credit_moves_created_by_fkey FOREIGN KEY (created_by) REFERENCES staff(id);
alter table public.credit_moves add constraint credit_moves_day_id_fkey FOREIGN KEY (day_id) REFERENCES service_days(id);
alter table public.credit_moves add constraint credit_moves_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE SET NULL;
alter table public.delivery_scans add constraint delivery_scans_applied_by_fkey FOREIGN KEY (applied_by) REFERENCES staff(id) ON DELETE SET NULL;
alter table public.delivery_scans add constraint delivery_scans_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.delivery_scans add constraint delivery_scans_created_by_fkey FOREIGN KEY (created_by) REFERENCES staff(id) ON DELETE SET NULL;
alter table public.delivery_scans add constraint delivery_scans_po_id_fkey FOREIGN KEY (po_id) REFERENCES purchase_orders(id) ON DELETE SET NULL;
alter table public.door_entries add constraint door_entries_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.door_entries add constraint door_entries_created_by_fkey FOREIGN KEY (created_by) REFERENCES staff(id);
alter table public.door_entries add constraint door_entries_day_id_fkey FOREIGN KEY (day_id) REFERENCES service_days(id);
alter table public.door_entries add constraint door_entries_remittance_id_fkey FOREIGN KEY (remittance_id) REFERENCES remittances(id) ON DELETE SET NULL;
alter table public.expenses add constraint expenses_advance_id_fkey FOREIGN KEY (advance_id) REFERENCES market_advances(id);
alter table public.expenses add constraint expenses_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.expenses add constraint expenses_created_by_fkey FOREIGN KEY (created_by) REFERENCES staff(id);
alter table public.feedback add constraint feedback_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.feedback add constraint feedback_staff_id_fkey FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE SET NULL;
alter table public.holdings add constraint holdings_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.holdings add constraint holdings_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE;
alter table public.holdings add constraint holdings_waitress_id_fkey FOREIGN KEY (waitress_id) REFERENCES staff(id) ON DELETE CASCADE;
alter table public.invoices add constraint invoices_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE SET NULL;
alter table public.invoices add constraint invoices_subscription_id_fkey FOREIGN KEY (subscription_id) REFERENCES subscriptions(id) ON DELETE SET NULL;
alter table public.kept_bottles add constraint kept_bottles_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.kept_bottles add constraint kept_bottles_closed_by_fkey FOREIGN KEY (closed_by) REFERENCES staff(id);
alter table public.kept_bottles add constraint kept_bottles_created_by_fkey FOREIGN KEY (created_by) REFERENCES staff(id);
alter table public.kept_bottles add constraint kept_bottles_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id);
alter table public.kitchen_orders add constraint kitchen_orders_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.kitchen_orders add constraint kitchen_orders_cook_id_fkey FOREIGN KEY (cook_id) REFERENCES staff(id);
alter table public.kitchen_orders add constraint kitchen_orders_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id);
alter table public.kitchen_orders add constraint kitchen_orders_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE;
alter table public.kitchen_orders add constraint kitchen_orders_waitress_id_fkey FOREIGN KEY (waitress_id) REFERENCES staff(id);
alter table public.leave_requests add constraint leave_requests_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.leave_requests add constraint leave_requests_decided_by_fkey FOREIGN KEY (decided_by) REFERENCES staff(id);
alter table public.leave_requests add constraint leave_requests_staff_id_fkey FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE;
alter table public.market_advances add constraint market_advances_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.market_advances add constraint market_advances_closed_by_fkey FOREIGN KEY (closed_by) REFERENCES staff(id);
alter table public.market_advances add constraint market_advances_cook_id_fkey FOREIGN KEY (cook_id) REFERENCES staff(id);
alter table public.market_advances add constraint market_advances_created_by_fkey FOREIGN KEY (created_by) REFERENCES staff(id);
alter table public.momo_requests add constraint momo_requests_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.momo_requests add constraint momo_requests_staff_id_fkey FOREIGN KEY (staff_id) REFERENCES staff(id);
alter table public.momo_requests add constraint momo_requests_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE;
alter table public.packaging_moves add constraint packaging_moves_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.packaging_moves add constraint packaging_moves_created_by_fkey FOREIGN KEY (created_by) REFERENCES staff(id);
alter table public.packaging_moves add constraint packaging_moves_packaging_id_fkey FOREIGN KEY (packaging_id) REFERENCES packagings(id) ON DELETE CASCADE;
alter table public.packaging_moves add constraint packaging_moves_po_id_fkey FOREIGN KEY (po_id) REFERENCES purchase_orders(id) ON DELETE SET NULL;
alter table public.packagings add constraint packagings_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.payroll add constraint payroll_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.payroll add constraint payroll_expense_id_fkey FOREIGN KEY (expense_id) REFERENCES expenses(id) ON DELETE SET NULL;
alter table public.payroll add constraint payroll_paid_by_fkey FOREIGN KEY (paid_by) REFERENCES staff(id);
alter table public.payroll add constraint payroll_staff_id_fkey FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE;
alter table public.products add constraint products_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.products add constraint products_packaging_id_fkey FOREIGN KEY (packaging_id) REFERENCES packagings(id) ON DELETE SET NULL;
alter table public.products add constraint products_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES products(id) ON DELETE SET NULL;
alter table public.purchase_orders add constraint purchase_orders_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.push_subscriptions add constraint push_subscriptions_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.push_subscriptions add constraint push_subscriptions_staff_id_fkey FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE;
alter table public.recipes add constraint recipes_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.recipes add constraint recipes_dish_id_fkey FOREIGN KEY (dish_id) REFERENCES products(id) ON DELETE CASCADE;
alter table public.recipes add constraint recipes_ingredient_id_fkey FOREIGN KEY (ingredient_id) REFERENCES products(id) ON DELETE CASCADE;
alter table public.remittances add constraint remittances_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.remittances add constraint remittances_created_by_fkey FOREIGN KEY (created_by) REFERENCES staff(id);
alter table public.remittances add constraint remittances_day_id_fkey FOREIGN KEY (day_id) REFERENCES service_days(id);
alter table public.remittances add constraint remittances_waitress_id_fkey FOREIGN KEY (waitress_id) REFERENCES staff(id);
alter table public.reservations add constraint reservations_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.reservations add constraint reservations_created_by_fkey FOREIGN KEY (created_by) REFERENCES staff(id);
alter table public.reservations add constraint reservations_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE SET NULL;
alter table public.service_days add constraint service_days_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.service_days add constraint service_days_closed_by_fkey FOREIGN KEY (closed_by) REFERENCES staff(id);
alter table public.service_days add constraint service_days_opened_by_fkey FOREIGN KEY (opened_by) REFERENCES staff(id);
alter table public.shifts add constraint shifts_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.shifts add constraint shifts_staff_id_fkey FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE;
alter table public.shifts add constraint shifts_updated_by_fkey FOREIGN KEY (updated_by) REFERENCES staff(id);
alter table public.staff_salaries add constraint staff_salaries_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.staff_salaries add constraint staff_salaries_staff_id_fkey FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE;
alter table public.staff add constraint staff_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.staff add constraint staff_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table public.stock_moves add constraint stock_moves_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.stock_moves add constraint stock_moves_created_by_fkey FOREIGN KEY (created_by) REFERENCES staff(id);
alter table public.stock_moves add constraint stock_moves_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE;
alter table public.stock_moves add constraint stock_moves_waitress_id_fkey FOREIGN KEY (waitress_id) REFERENCES staff(id);
alter table public.subscriptions add constraint subscriptions_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.subscriptions add constraint subscriptions_requested_by_fkey FOREIGN KEY (requested_by) REFERENCES staff(id);
alter table public.support_messages add constraint support_messages_thread_id_fkey FOREIGN KEY (thread_id) REFERENCES support_threads(id) ON DELETE CASCADE;
alter table public.support_threads add constraint support_threads_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.support_threads add constraint support_threads_staff_id_fkey FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE SET NULL;
alter table public.ticket_items add constraint ticket_items_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.ticket_items add constraint ticket_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id);
alter table public.ticket_items add constraint ticket_items_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE;
alter table public.tickets add constraint tickets_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.tickets add constraint tickets_credit_client_fkey FOREIGN KEY (credit_client) REFERENCES credit_clients(id);
alter table public.tickets add constraint tickets_day_id_fkey FOREIGN KEY (day_id) REFERENCES service_days(id);
alter table public.tickets add constraint tickets_waitress_id_fkey FOREIGN KEY (waitress_id) REFERENCES staff(id);
alter table public.vouchers add constraint vouchers_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.vouchers add constraint vouchers_issued_by_fkey FOREIGN KEY (issued_by) REFERENCES staff(id);
alter table public.vouchers add constraint vouchers_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES tickets(id);
alter table public.vouchers add constraint vouchers_used_by_fkey FOREIGN KEY (used_by) REFERENCES staff(id);
alter table public.vouchers add constraint vouchers_waitress_id_fkey FOREIGN KEY (waitress_id) REFERENCES staff(id);
alter table public.wa_link_codes add constraint wa_link_codes_staff_id_fkey FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE;
alter table public.wa_links add constraint wa_links_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.wa_links add constraint wa_links_staff_id_fkey FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE;
alter table public.wa_messages add constraint wa_messages_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE SET NULL;
alter table public.wa_outbox add constraint wa_outbox_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.weekly_reports add constraint weekly_reports_bar_id_fkey FOREIGN KEY (bar_id) REFERENCES bars(id) ON DELETE CASCADE;
alter table public.weekly_reports add constraint weekly_reports_requested_by_fkey FOREIGN KEY (requested_by) REFERENCES staff(id) ON DELETE SET NULL;

-- ── Index ──
CREATE INDEX attendance_bar_day ON public.attendance USING btree (bar_id, day);
CREATE INDEX attendance_recorded_by ON public.attendance USING btree (recorded_by);
CREATE INDEX audit_log_bar ON public.audit_log USING btree (bar_id, created_at DESC);
CREATE INDEX audit_log_staff ON public.audit_log USING btree (staff_id);
CREATE INDEX bars_group_idx ON public.bars USING btree (group_id);
CREATE INDEX bars_owner ON public.bars USING btree (owner_user);
CREATE INDEX cash_handovers_bar_id_idx ON public.cash_handovers USING btree (bar_id);
CREATE INDEX cash_handovers_day ON public.cash_handovers USING btree (day_id, created_at);
CREATE INDEX cash_handovers_from_staff_idx ON public.cash_handovers USING btree (from_staff);
CREATE INDEX cash_handovers_to_staff_idx ON public.cash_handovers USING btree (to_staff);
CREATE INDEX client_errors_bar_id_idx ON public.client_errors USING btree (bar_id);
CREATE INDEX client_errors_open ON public.client_errors USING btree (last_at DESC) WHERE (resolved_at IS NULL);
CREATE INDEX client_errors_sig ON public.client_errors USING btree (sig, source) WHERE (resolved_at IS NULL);
CREATE INDEX client_errors_staff_id_idx ON public.client_errors USING btree (staff_id);
CREATE INDEX credit_clients_bar ON public.credit_clients USING btree (bar_id);
CREATE INDEX credit_clients_created_by_idx ON public.credit_clients USING btree (created_by);
CREATE INDEX credit_moves_bar ON public.credit_moves USING btree (bar_id, created_at DESC);
CREATE INDEX credit_moves_client ON public.credit_moves USING btree (client_id, created_at DESC);
CREATE INDEX credit_moves_created_by_idx ON public.credit_moves USING btree (created_by);
CREATE INDEX credit_moves_day_id_idx ON public.credit_moves USING btree (day_id);
CREATE INDEX credit_moves_ticket_id_idx ON public.credit_moves USING btree (ticket_id);
CREATE INDEX delivery_scans_bar_idx ON public.delivery_scans USING btree (bar_id, created_at DESC);
CREATE INDEX door_entries_created_by_idx ON public.door_entries USING btree (created_by);
CREATE INDEX door_entries_day ON public.door_entries USING btree (bar_id, day_id);
CREATE INDEX door_entries_day_id_idx ON public.door_entries USING btree (day_id);
CREATE INDEX door_entries_remittance_id_idx ON public.door_entries USING btree (remittance_id);
CREATE INDEX expenses_advance_idx ON public.expenses USING btree (advance_id) WHERE (advance_id IS NOT NULL);
CREATE INDEX expenses_bar_day ON public.expenses USING btree (bar_id, day);
CREATE INDEX expenses_creator ON public.expenses USING btree (created_by);
CREATE INDEX feedback_bar ON public.feedback USING btree (bar_id, created_at DESC);
CREATE INDEX feedback_staff_id_idx ON public.feedback USING btree (staff_id);
CREATE INDEX holdings_bar ON public.holdings USING btree (bar_id);
CREATE INDEX holdings_product ON public.holdings USING btree (product_id);
CREATE INDEX invoices_bar ON public.invoices USING btree (bar_id, issued_at DESC);
CREATE INDEX kept_bottles_bar ON public.kept_bottles USING btree (bar_id, status);
CREATE INDEX kept_bottles_closed_by_idx ON public.kept_bottles USING btree (closed_by);
CREATE INDEX kept_bottles_created_by_idx ON public.kept_bottles USING btree (created_by);
CREATE INDEX kept_bottles_product_id_idx ON public.kept_bottles USING btree (product_id);
CREATE INDEX kitchen_orders_bar ON public.kitchen_orders USING btree (bar_id, created_at DESC);
CREATE INDEX kitchen_orders_cook_id_idx ON public.kitchen_orders USING btree (cook_id);
CREATE INDEX kitchen_orders_product_id_idx ON public.kitchen_orders USING btree (product_id);
CREATE INDEX kitchen_orders_ticket ON public.kitchen_orders USING btree (ticket_id);
CREATE INDEX kitchen_orders_waitress_id_idx ON public.kitchen_orders USING btree (waitress_id);
CREATE INDEX leave_bar_status ON public.leave_requests USING btree (bar_id, status);
CREATE INDEX leave_decided_by ON public.leave_requests USING btree (decided_by);
CREATE INDEX leave_staff ON public.leave_requests USING btree (staff_id);
CREATE INDEX market_advances_bar_idx ON public.market_advances USING btree (bar_id, status, created_at DESC);
CREATE UNIQUE INDEX market_advances_one_open ON public.market_advances USING btree (cook_id) WHERE (status = 'ouverte'::text);
CREATE INDEX momo_requests_bar ON public.momo_requests USING btree (bar_id);
CREATE INDEX momo_requests_staff ON public.momo_requests USING btree (staff_id);
CREATE INDEX momo_requests_ticket ON public.momo_requests USING btree (ticket_id);
CREATE INDEX packaging_moves_bar_id_idx ON public.packaging_moves USING btree (bar_id);
CREATE INDEX packaging_moves_created_by_idx ON public.packaging_moves USING btree (created_by);
CREATE INDEX packaging_moves_pack ON public.packaging_moves USING btree (packaging_id, created_at DESC);
CREATE INDEX packaging_moves_po_id_idx ON public.packaging_moves USING btree (po_id);
CREATE INDEX packagings_bar ON public.packagings USING btree (bar_id);
CREATE INDEX payroll_bar_month ON public.payroll USING btree (bar_id, month);
CREATE INDEX payroll_expense ON public.payroll USING btree (expense_id);
CREATE INDEX payroll_paid_by ON public.payroll USING btree (paid_by);
CREATE INDEX products_packaging_id_idx ON public.products USING btree (packaging_id);
CREATE INDEX products_parent ON public.products USING btree (parent_id);
CREATE INDEX purchase_orders_bar ON public.purchase_orders USING btree (bar_id, created_at DESC);
CREATE INDEX push_sub_staff ON public.push_subscriptions USING btree (staff_id);
CREATE INDEX push_subscriptions_bar_id_idx ON public.push_subscriptions USING btree (bar_id);
CREATE INDEX recipes_bar_id_idx ON public.recipes USING btree (bar_id);
CREATE INDEX recipes_ingredient_id_idx ON public.recipes USING btree (ingredient_id);
CREATE INDEX remittances_bar_day ON public.remittances USING btree (bar_id, day_id);
CREATE INDEX remittances_creator ON public.remittances USING btree (created_by);
CREATE INDEX remittances_day ON public.remittances USING btree (day_id);
CREATE INDEX remittances_waitress ON public.remittances USING btree (waitress_id);
CREATE INDEX reservations_bar_day ON public.reservations USING btree (bar_id, day);
CREATE INDEX reservations_created_by_idx ON public.reservations USING btree (created_by);
CREATE INDEX reservations_ticket_id_idx ON public.reservations USING btree (ticket_id);
CREATE INDEX service_days_bar_date ON public.service_days USING btree (bar_id, business_date);
CREATE INDEX service_days_closed_by ON public.service_days USING btree (closed_by);
CREATE UNIQUE INDEX service_days_one_open ON public.service_days USING btree (bar_id) WHERE (status = 'open'::text);
CREATE INDEX service_days_opened_by ON public.service_days USING btree (opened_by);
CREATE INDEX shifts_bar_day ON public.shifts USING btree (bar_id, day);
CREATE INDEX shifts_updated_by ON public.shifts USING btree (updated_by);
CREATE INDEX staff_salaries_bar ON public.staff_salaries USING btree (bar_id);
CREATE UNIQUE INDEX staff_one_pdg ON public.staff USING btree (bar_id) WHERE ((role = 'pdg'::text) AND active);
CREATE INDEX stock_moves_bar ON public.stock_moves USING btree (bar_id, created_at DESC);
CREATE INDEX stock_moves_creator ON public.stock_moves USING btree (created_by);
CREATE INDEX stock_moves_product ON public.stock_moves USING btree (product_id);
CREATE INDEX stock_moves_waitress ON public.stock_moves USING btree (waitress_id);
CREATE INDEX subscriptions_bar ON public.subscriptions USING btree (bar_id);
CREATE INDEX subscriptions_requested_by ON public.subscriptions USING btree (requested_by);
CREATE INDEX support_messages_thread ON public.support_messages USING btree (thread_id, id);
CREATE INDEX support_threads_bar ON public.support_threads USING btree (bar_id);
CREATE INDEX support_threads_staff ON public.support_threads USING btree (staff_id);
CREATE INDEX ticket_items_bar ON public.ticket_items USING btree (bar_id);
CREATE INDEX ticket_items_product ON public.ticket_items USING btree (product_id);
CREATE INDEX tickets_bar_day ON public.tickets USING btree (bar_id, day_id);
CREATE INDEX tickets_bar_status ON public.tickets USING btree (bar_id, status);
CREATE INDEX tickets_credit_client_idx ON public.tickets USING btree (credit_client);
CREATE INDEX tickets_day ON public.tickets USING btree (day_id);
CREATE INDEX tickets_waitress_status ON public.tickets USING btree (waitress_id, status);
CREATE INDEX vouchers_bar_status ON public.vouchers USING btree (bar_id, status);
CREATE INDEX vouchers_issued_by ON public.vouchers USING btree (issued_by);
CREATE INDEX vouchers_ticket ON public.vouchers USING btree (ticket_id);
CREATE INDEX vouchers_used_by ON public.vouchers USING btree (used_by);
CREATE INDEX vouchers_waitress ON public.vouchers USING btree (waitress_id);
CREATE INDEX wa_messages_phone_idx ON public.wa_messages USING btree (phone, id DESC);
CREATE INDEX weekly_reports_requested_by_idx ON public.weekly_reports USING btree (requested_by);

-- ── Règles d'accès par ligne (RLS) ──
alter table gb_private.staff_pins enable row level security;
alter table public.attendance enable row level security;
alter table public.audit_log enable row level security;
alter table public.bar_groups enable row level security;
alter table public.bars enable row level security;
alter table public.cash_handovers enable row level security;
alter table public.client_errors enable row level security;
alter table public.credit_clients enable row level security;
alter table public.credit_moves enable row level security;
alter table public.delivery_scans enable row level security;
alter table public.door_entries enable row level security;
alter table public.expenses enable row level security;
alter table public.feedback enable row level security;
alter table public.holdings enable row level security;
alter table public.invoices enable row level security;
alter table public.kept_bottles enable row level security;
alter table public.kitchen_orders enable row level security;
alter table public.leave_requests enable row level security;
alter table public.market_advances enable row level security;
alter table public.momo_requests enable row level security;
alter table public.packaging_moves enable row level security;
alter table public.packagings enable row level security;
alter table public.payroll enable row level security;
alter table public.platform_config enable row level security;
alter table public.platform_log enable row level security;
alter table public.products enable row level security;
alter table public.purchase_orders enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.recipes enable row level security;
alter table public.remittances enable row level security;
alter table public.reservations enable row level security;
alter table public.service_days enable row level security;
alter table public.shifts enable row level security;
alter table public.staff enable row level security;
alter table public.staff_salaries enable row level security;
alter table public.stock_moves enable row level security;
alter table public.subscriptions enable row level security;
alter table public.support_messages enable row level security;
alter table public.support_threads enable row level security;
alter table public.ticket_items enable row level security;
alter table public.tickets enable row level security;
alter table public.vouchers enable row level security;
alter table public.wa_contacts enable row level security;
alter table public.wa_link_codes enable row level security;
alter table public.wa_links enable row level security;
alter table public.wa_messages enable row level security;
alter table public.wa_outbox enable row level security;
alter table public.weekly_reports enable row level security;
create policy attendance_read on public.attendance as permissive for select to authenticated
  using (((bar_id = ( SELECT gb_private.bar() AS bar)) AND (( SELECT gb_private.is_manager() AS is_manager) OR (staff_id = ( SELECT gb_private.me() AS me)))));
create policy audit_read on public.audit_log as permissive for select to authenticated
  using (((bar_id = ( SELECT gb_private.bar() AS bar)) AND ( SELECT gb_private.is_caisse() AS is_caisse)));
create policy bars_read on public.bars as permissive for select to authenticated
  using ((id = ( SELECT gb_private.bar() AS bar)));
create policy handovers_read on public.cash_handovers as permissive for select to authenticated
  using (((bar_id = ( SELECT gb_private.bar() AS bar)) AND ( SELECT gb_private.is_caisse() AS is_caisse)));
create policy credit_clients_read on public.credit_clients as permissive for select to authenticated
  using ((bar_id = ( SELECT gb_private.bar() AS bar)));
create policy credit_moves_read on public.credit_moves as permissive for select to authenticated
  using (((bar_id = ( SELECT gb_private.bar() AS bar)) AND ( SELECT gb_private.is_caisse() AS is_caisse)));
create policy delivery_scans_read on public.delivery_scans as permissive for select to authenticated
  using (((bar_id = ( SELECT gb_private.bar() AS bar)) AND ( SELECT gb_private.is_manager() AS is_manager)));
create policy door_entries_read on public.door_entries as permissive for select to authenticated
  using (((bar_id = ( SELECT gb_private.bar() AS bar)) AND ( SELECT (gb_private.is_caisse() OR gb_private.is_manager()))));
create policy expenses_read on public.expenses as permissive for select to authenticated
  using (((bar_id = ( SELECT gb_private.bar() AS bar)) AND ( SELECT gb_private.is_pdg() AS is_pdg)));
create policy feedback_read on public.feedback as permissive for select to authenticated
  using (((staff_id = ( SELECT gb_private.me() AS me)) OR ( SELECT gb_private.is_platform_admin() AS is_platform_admin)));
create policy holdings_read on public.holdings as permissive for select to authenticated
  using (((bar_id = ( SELECT gb_private.bar() AS bar)) AND (( SELECT gb_private.is_caisse() AS is_caisse) OR (waitress_id = ( SELECT gb_private.me() AS me)))));
create policy invoices_read on public.invoices as permissive for select to authenticated
  using (((bar_id = ( SELECT gb_private.bar() AS bar)) AND ( SELECT gb_private.is_manager() AS is_manager)));
create policy kept_bottles_read on public.kept_bottles as permissive for select to authenticated
  using ((bar_id = ( SELECT gb_private.bar() AS bar)));
create policy ko_read on public.kitchen_orders as permissive for select to authenticated
  using (((bar_id = ( SELECT gb_private.bar() AS bar)) AND (( SELECT gb_private.is_caisse() AS is_caisse) OR (( SELECT gb_private.my_role() AS my_role) = 'cuisine'::text) OR ( SELECT gb_private.is_head() AS is_head) OR (waitress_id = ( SELECT gb_private.me() AS me)))));
create policy leave_read on public.leave_requests as permissive for select to authenticated
  using (((bar_id = ( SELECT gb_private.bar() AS bar)) AND (( SELECT gb_private.is_manager() AS is_manager) OR (staff_id = ( SELECT gb_private.me() AS me)))));
create policy momo_read on public.momo_requests as permissive for select to authenticated
  using (((bar_id = ( SELECT gb_private.bar() AS bar)) AND ((staff_id = ( SELECT gb_private.me() AS me)) OR ( SELECT gb_private.is_caisse() AS is_caisse))));
create policy packagings_read on public.packagings as permissive for select to authenticated
  using ((bar_id = ( SELECT gb_private.bar() AS bar)));
create policy payroll_read on public.payroll as permissive for select to authenticated
  using (((bar_id = ( SELECT gb_private.bar() AS bar)) AND (( SELECT gb_private.is_pdg() AS is_pdg) OR (staff_id = ( SELECT gb_private.me() AS me)))));
create policy platform_read on public.platform_config as permissive for select to authenticated
  using (true);
create policy platform_log_read on public.platform_log as permissive for select to authenticated
  using (( SELECT gb_private.is_platform_admin() AS is_platform_admin));
create policy products_read on public.products as permissive for select to authenticated
  using ((bar_id = ( SELECT gb_private.bar() AS bar)));
create policy po_read on public.purchase_orders as permissive for select to authenticated
  using (((bar_id = ( SELECT gb_private.bar() AS bar)) AND ( SELECT gb_private.is_caisse() AS is_caisse)));
create policy recipes_read on public.recipes as permissive for select to authenticated
  using ((bar_id = ( SELECT gb_private.bar() AS bar)));
create policy remittances_read on public.remittances as permissive for select to authenticated
  using (((bar_id = ( SELECT gb_private.bar() AS bar)) AND (( SELECT gb_private.is_caisse() AS is_caisse) OR (waitress_id = ( SELECT gb_private.me() AS me)))));
create policy reservations_read on public.reservations as permissive for select to authenticated
  using ((bar_id = ( SELECT gb_private.bar() AS bar)));
create policy days_read on public.service_days as permissive for select to authenticated
  using ((bar_id = ( SELECT gb_private.bar() AS bar)));
create policy shifts_read on public.shifts as permissive for select to authenticated
  using ((bar_id = ( SELECT gb_private.bar() AS bar)));
create policy salaries_read on public.staff_salaries as permissive for select to authenticated
  using (((bar_id = ( SELECT gb_private.bar() AS bar)) AND (( SELECT gb_private.is_pdg() AS is_pdg) OR (staff_id = ( SELECT gb_private.me() AS me)))));
create policy staff_read on public.staff as permissive for select to authenticated
  using ((bar_id = ( SELECT gb_private.bar() AS bar)));
create policy moves_read on public.stock_moves as permissive for select to authenticated
  using (((bar_id = ( SELECT gb_private.bar() AS bar)) AND ( SELECT gb_private.is_caisse() AS is_caisse)));
create policy subs_read on public.subscriptions as permissive for select to authenticated
  using (((bar_id = ( SELECT gb_private.bar() AS bar)) AND ( SELECT gb_private.is_manager() AS is_manager)));
create policy sm_read on public.support_messages as permissive for select to authenticated
  using ((EXISTS ( SELECT 1
   FROM support_threads t
  WHERE ((t.id = support_messages.thread_id) AND ((t.staff_id = ( SELECT gb_private.me() AS me)) OR ( SELECT gb_private.is_platform_admin() AS is_platform_admin))))));
create policy st_read on public.support_threads as permissive for select to authenticated
  using (((staff_id = ( SELECT gb_private.me() AS me)) OR ( SELECT gb_private.is_platform_admin() AS is_platform_admin)));
create policy items_read on public.ticket_items as permissive for select to authenticated
  using (((bar_id = ( SELECT gb_private.bar() AS bar)) AND (( SELECT gb_private.is_caisse() AS is_caisse) OR ( SELECT gb_private.is_head() AS is_head) OR (EXISTS ( SELECT 1
   FROM tickets t
  WHERE ((t.id = ticket_items.ticket_id) AND (t.waitress_id = ( SELECT gb_private.me() AS me))))))));
create policy tickets_read on public.tickets as permissive for select to authenticated
  using (((bar_id = ( SELECT gb_private.bar() AS bar)) AND (( SELECT gb_private.is_caisse() AS is_caisse) OR ( SELECT gb_private.is_head() AS is_head) OR (waitress_id = ( SELECT gb_private.me() AS me)))));
create policy vouchers_read on public.vouchers as permissive for select to authenticated
  using (((bar_id = ( SELECT gb_private.bar() AS bar)) AND (( SELECT gb_private.is_caisse() AS is_caisse) OR (waitress_id = ( SELECT gb_private.me() AS me)))));
create policy weekly_reports_read on public.weekly_reports as permissive for select to authenticated
  using (((bar_id = ( SELECT gb_private.bar() AS bar)) AND ( SELECT gb_private.is_manager() AS is_manager)));
create policy bons_read on storage.objects as permissive for select to authenticated
  using (((bucket_id = 'bons'::text) AND ((storage.foldername(name))[1] = (( SELECT gb_private.bar() AS bar))::text) AND ( SELECT gb_private.is_manager() AS is_manager)));
create policy factures_admin_read on storage.objects as permissive for select to authenticated
  using (((bucket_id = 'factures'::text) AND ( SELECT gb_private.is_platform_admin() AS is_platform_admin)));
create policy factures_read on storage.objects as permissive for select to authenticated
  using (((bucket_id = 'factures'::text) AND ((storage.foldername(name))[1] = (( SELECT gb_private.bar() AS bar))::text) AND ( SELECT gb_private.is_manager() AS is_manager)));
create policy kyc_admin_read on storage.objects as permissive for select to authenticated
  using (((bucket_id = 'kyc'::text) AND ( SELECT gb_private.is_platform_admin() AS is_platform_admin)));
create policy kyc_delete on storage.objects as permissive for delete to authenticated
  using (((bucket_id = 'kyc'::text) AND ((storage.foldername(name))[1] = (( SELECT gb_private.bar() AS bar))::text) AND ( SELECT gb_private.is_pdg() AS is_pdg)));
create policy kyc_insert on storage.objects as permissive for insert to authenticated
  with check (((bucket_id = 'kyc'::text) AND ((storage.foldername(name))[1] = (( SELECT gb_private.bar() AS bar))::text) AND ( SELECT gb_private.is_pdg() AS is_pdg)));
create policy kyc_read on storage.objects as permissive for select to authenticated
  using (((bucket_id = 'kyc'::text) AND ((storage.foldername(name))[1] = (( SELECT gb_private.bar() AS bar))::text) AND ( SELECT gb_private.is_pdg() AS is_pdg)));
create policy preuves_admin_delete on storage.objects as permissive for delete to authenticated
  using (((bucket_id = 'preuves'::text) AND ( SELECT gb_private.is_platform_admin() AS is_platform_admin)));
create policy preuves_admin_read on storage.objects as permissive for select to authenticated
  using (((bucket_id = 'preuves'::text) AND ( SELECT gb_private.is_platform_admin() AS is_platform_admin)));
create policy preuves_insert on storage.objects as permissive for insert to authenticated
  with check (((bucket_id = 'preuves'::text) AND ((storage.foldername(name))[1] = (( SELECT gb_private.bar() AS bar))::text) AND ( SELECT gb_private.is_manager() AS is_manager)));
create policy preuves_read on storage.objects as permissive for select to authenticated
  using (((bucket_id = 'preuves'::text) AND ((storage.foldername(name))[1] = (( SELECT gb_private.bar() AS bar))::text) AND ( SELECT gb_private.is_manager() AS is_manager)));
create policy produits_delete on storage.objects as permissive for delete to authenticated
  using (((bucket_id = 'produits'::text) AND ((storage.foldername(name))[1] = (( SELECT gb_private.bar() AS bar))::text) AND ( SELECT gb_private.is_caisse() AS is_caisse)));
create policy produits_insert on storage.objects as permissive for insert to authenticated
  with check (((bucket_id = 'produits'::text) AND ((storage.foldername(name))[1] = (( SELECT gb_private.bar() AS bar))::text) AND ( SELECT gb_private.is_caisse() AS is_caisse)));

-- ── Fonctions ──

-- gb_private.advance_spent(p_id uuid) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.advance_spent(p_id uuid)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(sum(amount), 0)::int from public.expenses where advance_id = p_id $function$
;

-- gb_private.ai_kick() · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.ai_kick()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare sec text;
begin
  select hook_secret into sec from gb_private.push_config where id = 1;
  perform net.http_post(url := 'https://tkiuepleshsvptranoik.supabase.co/functions/v1/gesco-ia',
    body := jsonb_build_object('action', 'check'), headers := jsonb_build_object('Content-Type', 'application/json', 'x-hook', sec), timeout_milliseconds := 20000);
exception when others then null;
end $function$
;

-- gb_private.bar() · exécutable par : authenticated
CREATE OR REPLACE FUNCTION gb_private.bar()
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select s.bar_id from public.staff s where s.user_id = (select auth.uid()) and s.active
$function$
;

-- gb_private.bar_block(p_bar uuid) · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.bar_block(p_bar uuid)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select case
    when b.suspended then 'ACCES_BLOQUE: Ce bar est suspendu par BISMO Agency. Contactez BISMO Agency.'
    when b.plan <> 'beta' and b.plan_until is not null and b.plan_until + 3 < gb_private.biz_date()
         and coalesce(b.plan_trial_until, '-infinity') < now() then
      case when b.plan = 'essai' then 'ACCES_BLOQUE: La période d''essai gratuite est terminée. Le PDG ou le directeur doit choisir une formule (rubrique Abonnement).'
           else 'ACCES_BLOQUE: L''abonnement du bar a expiré. Le PDG ou le directeur doit le renouveler (rubrique Abonnement).' end
  end from public.bars b where b.id = p_bar $function$
;

-- gb_private.bar_health(p_bar uuid) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.bar_health(p_bar uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare b public.bars; since timestamptz; nj int; ja int; cl int; tk int; sv int; sa int; pr int; st boolean; qr boolean; sc int; niv text; tips text[] := array[]::text[];
begin
  select * into b from public.bars where id = p_bar; if not found then return null; end if;
  since := greatest(b.created_at, now() - interval '7 days');
  nj := greatest(1, least(7, ceil(extract(epoch from now() - since) / 86400)::int));
  select count(distinct (t.created_at at time zone 'Africa/Douala')::date), count(*) filter (where t.status in ('cashed', 'paid'))
    into ja, tk from public.tickets t where t.bar_id = p_bar and t.created_at >= since and t.status <> 'draft';
  select count(*) into cl from public.service_days where bar_id = p_bar and closed_at >= since;
  select count(*) into sv from public.staff where bar_id = p_bar and active and role = 'serveuse';
  select count(distinct t.waitress_id) into sa from public.tickets t join public.staff s on s.id = t.waitress_id and s.role = 'serveuse' and s.active
    where t.bar_id = p_bar and t.created_at >= since;
  select count(*) into pr from public.products where bar_id = p_bar and active and parent_id is null;
  st := exists (select 1 from public.stock_moves where bar_id = p_bar and kind in ('appro', 'inventaire') and created_at > now() - interval '30 days');
  qr := b.om_code is not null or b.mtn_code is not null;
  sc := round(30.0 * least(ja, nj) / nj + case when ja > 0 then 25.0 * least(cl, ja) / ja else 0 end + case when sv > 0 then 20.0 * least(sa, sv) / sv else 0 end
    + least(pr, 10) + case when qr then 5 else 0 end + case when st then 10 else 0 end)::int;
  niv := case when now() - b.created_at < interval '2 days' then 'nouveau' when sc >= 70 then 'bon' when sc >= 40 then 'moyen' else 'faible' end;
  if pr < 10 then tips := tips || format('Carte incomplète (%s produit(s)) : aider à saisir toutes les boissons et leurs prix.', pr); end if;
  if sv = 0 then tips := tips || 'Aucune serveuse dans l''équipe : ajouter les serveuses avec leur code PIN.'::text;
  elsif sa < sv then tips := tips || format('%s serveuse(s) sur %s seulement ont pris des commandes : former les autres.', sa, sv); end if;
  if ja = 0 then tips := tips || 'Aucune vente sur la période : appeler le PDG ou passer au bar.'::text;
  elsif ja < nj - 1 then tips := tips || format('Ventes saisies %s jour(s) sur %s : vérifier que la caisse ouvre la journée chaque jour.', ja, nj); end if;
  if ja > 0 and cl < ja then tips := tips || format('%s journée(s) clôturée(s) pour %s jour(s) de vente : montrer la clôture et le comptage à la caissière.', cl, ja); end if;
  if not qr then tips := tips || 'QR de paiement non configuré : renseigner le code marchand Orange ou MTN.'::text; end if;
  if not st then tips := tips || 'Aucun approvisionnement ni inventaire depuis 30 jours : le stock affiché n''est pas fiable.'::text; end if;
  return jsonb_build_object('score', sc, 'niveau', niv, 'jours', nj, 'jours_actifs', ja, 'clotures', cl, 'tickets', tk, 'tickets_jour', case when ja > 0 then round(tk::numeric / ja) else 0 end,
    'serveuses', sv, 'serveuses_actives', sa, 'produits', pr, 'stock_suivi', st, 'qr', qr, 'conseils', to_jsonb(tips));
end $function$
;

-- gb_private.bar_summary(p_bar uuid) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.bar_summary(p_bar uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare b public.bars; td date := gb_private.biz_date(); m0 date; dj public.service_days; r jsonb;
begin
  select * into b from public.bars where id = p_bar; if not found then return null; end if;
  m0 := date_trunc('month', td)::date;
  select * into dj from public.service_days where bar_id = p_bar and business_date = td order by opened_at desc nulls last limit 1;
  select jsonb_build_object('id', b.id, 'nom', b.name, 'ville', b.city, 'code', b.code, 'plan', b.plan, 'plan_until', b.plan_until, 'suspendu', b.suspended,
    'journee', coalesce(dj.status, 'fermee'),
    'aujourdhui', coalesce((select sum(t.total) from public.tickets t where t.day_id = dj.id and t.status in ('cashed', 'paid')), 0),
    'tickets_jour', coalesce((select count(*) from public.tickets t where t.day_id = dj.id and t.status in ('cashed', 'paid')), 0),
    'en_service', coalesce((select count(*) from public.tickets t where t.day_id = dj.id and t.status = 'sent'), 0),
    'chez_serveuses', coalesce((select sum(t.total) from public.tickets t where t.bar_id = p_bar and t.status = 'cashed'), 0),
    'mois', coalesce((select sum(t.total) from public.tickets t join public.service_days d on d.id = t.day_id
                      where d.bar_id = p_bar and d.business_date between m0 and td and t.status in ('cashed', 'paid')), 0),
    'mois_prec', coalesce((select sum(t.total) from public.tickets t join public.service_days d on d.id = t.day_id
                           where d.bar_id = p_bar and d.business_date between (m0 - interval '1 month')::date and (td - interval '1 month')::date and t.status in ('cashed', 'paid')), 0),
    'ruptures', (select count(*) from public.products p where p.bar_id = p_bar and p.active and p.parent_id is null and p.unit <> 'plat'
                   and not gb_private.is_dish(p.id) and p.stock <= 0),
    'equipe', (select count(*) from public.staff s where s.bar_id = p_bar and s.active),
    'vigilance', gb_private.vigilance(p_bar, td - 13, td)) into r;
  return r;
end $function$
;

-- gb_private.bars_keep_prev_until() · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.bars_keep_prev_until()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  -- valeur « n° de transaction|ancienne date » de la dernière modification de la date de fin dans la transaction
  if new.plan_until is distinct from old.plan_until then
    perform set_config('gb.prev_until_' || replace(new.id::text, '-', ''), txid_current()::text || '|' || coalesce(old.plan_until::text, ''), true);
  end if;
  return new;
end $function$
;

-- gb_private.bars_tier_guard() · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.bars_tier_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int;
begin
  t := case when new.plan_trial_until > now() and new.trial_plan is not null then gb_private.tier_of(new.trial_plan) else gb_private.tier_of(new.plan) end;
  if t < 2 then new.kitchen_on := false; end if;
  return new;
end $function$
;

-- gb_private.biz_date() · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.biz_date()
 RETURNS date
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select ((now() at time zone 'Africa/Douala') - interval '6 hours')::date
$function$
;

-- gb_private.bl_cleanup() · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.bl_cleanup()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  update public.delivery_scans set status = 'echec', error = coalesce(error, 'lecture interrompue') where status = 'en_cours' and created_at < now() - interval '1 hour';
end $function$
;

-- gb_private.cancel_ticket(p_ticket uuid, p_staff uuid) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.cancel_ticket(p_ticket uuid, p_staff uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t public.tickets; owner_role text; o record;
begin
  select * into t from public.tickets where id = p_ticket for update;
  select role into owner_role from public.staff where id = t.waitress_id;
  if owner_role = 'caisse' then
    update public.products p set stock = p.stock + i.qty from public.ticket_items i
    where i.ticket_id = p_ticket and p.id = i.product_id and not gb_private.is_dish(i.product_id);
  else
    insert into public.holdings(bar_id, waitress_id, product_id, qty)
      select t.bar_id, t.waitress_id, i.product_id, i.qty from public.ticket_items i where i.ticket_id = p_ticket and not gb_private.is_dish(i.product_id)
    on conflict (waitress_id, product_id) do update set qty = public.holdings.qty + excluded.qty;
  end if;
  for o in select * from public.kitchen_orders where ticket_id = p_ticket and status in ('attente', 'prep', 'pret') loop
    if o.status = 'attente' then
      perform gb_private.kitchen_release(o.id, o.qty, p_staff);
      update public.kitchen_orders set status = 'annule' where id = o.id;
    else
      update public.kitchen_orders set status = 'a_decider', note = 'Table annulée' where id = o.id;
    end if;
  end loop;
  update public.vouchers set status = 'void' where ticket_id = p_ticket and status = 'active';
  update public.tickets set status = 'cancelled', cancel_requested = false, updated_at = now() where id = p_ticket;
  perform gb_private.log(t.bar_id, p_staff, 'ticket_supprime',
    jsonb_build_object('ticket', t.number, 'client', t.client_label, 'total', t.total, 'statut_avant', t.status));
end $function$
;

-- gb_private.check_pin_format(p text) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.check_pin_format(p text)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if p is null or p !~ '^[0-9]{4,6}$' then
    raise exception 'Le PIN doit contenir 4 à 6 chiffres.';
  end if;
end $function$
;

-- gb_private.check_staff_limit(p_bar uuid, p_role text, p_except uuid) · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.check_staff_limit(p_bar uuid, p_role text, p_except uuid DEFAULT NULL::uuid)
 RETURNS void
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t int := coalesce(gb_private.plan_tier(p_bar), 9); n int; lim int; nm text;
begin
  if t >= 3 then return; end if;
  nm := case t when 1 then 'Snack-Bar' else 'Snack-Restaurant' end;
  lim := case p_role when 'serveuse' then case t when 1 then 5 else 10 end when 'caisse' then t when 'cuisine' then case t when 1 then 0 else 2 end
                     when 'directeur' then case t when 1 then 0 else 1 end else null end;
  if lim is null then return; end if;
  select count(*) into n from public.staff where bar_id = p_bar and active and role = p_role and id is distinct from p_except;
  if n >= lim then
    raise exception '%', case when lim = 0 and p_role = 'cuisine' then 'Le module Cuisine est inclus à partir de la formule Snack-Restaurant (rubrique Abonnement).'
      when lim = 0 then 'La formule Snack-Bar ne comprend pas de directeur : passez à Snack-Restaurant.'
      else format('La formule %s comprend %s %s%s : passez à la formule supérieure pour en ajouter.', nm, lim,
        case p_role when 'serveuse' then 'serveuse' when 'caisse' then 'caisse' when 'cuisine' then 'cuisinier' else 'directeur' end, case when lim > 1 then 's' else '' end) end;
  end if;
end $function$
;

-- gb_private.credit_balance(p_client uuid) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.credit_balance(p_client uuid)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(sum(case when kind = 'dette' then amount else -amount end), 0)::int from public.credit_moves where client_id = p_client $function$
;

-- gb_private.ctx(OUT sid uuid, OUT bid uuid, OUT srole text, OUT sname text) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.ctx(OUT sid uuid, OUT bid uuid, OUT srole text, OUT sname text)
 RETURNS record
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare blk text;
begin
  select s.id, s.bar_id, s.role, s.name into sid, bid, srole, sname from public.staff s where s.user_id = auth.uid() and s.active;
  if sid is null then raise exception 'Session invalide ou compte désactivé. Reconnectez-vous.' using errcode = '42501'; end if;
  if coalesce(current_setting('gb.allow_blocked', true), '') <> '1' then
    blk := gb_private.bar_block(bid);
    if blk is not null then raise exception '%', blk using errcode = 'P0001'; end if;
  end if;
end $function$
;

-- gb_private.current_day(p_bar uuid, p_staff uuid) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.current_day(p_bar uuid, p_staff uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare d uuid;
begin
  select id into d from public.service_days where bar_id = p_bar and status = 'open';
  if d is null then
    begin
      insert into public.service_days(bar_id, business_date, opened_by)
      values (p_bar, gb_private.biz_date(), p_staff) returning id into d;
    exception when unique_violation then
      select id into d from public.service_days where bar_id = p_bar and status = 'open';
    end;
  end if;
  return d;
end $function$
;

-- gb_private.fcfa(n integer) · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.fcfa(n integer)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$ select replace(to_char(coalesce(n, 0), 'FM999G999G999'), ',', ' ') || ' FCFA' $function$
;

-- gb_private.group_attach(p_user uuid, p_bar uuid) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.group_attach(p_user uuid, p_bar uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare me record; t public.bars; g uuid; n int;
begin
  select * into me from gb_private.group_caller(p_user) as (sid uuid, sname text, bid uuid, bname text, gid uuid);
  select * into t from public.bars where id = p_bar for update;
  if not found then raise exception 'Établissement introuvable.'; end if;
  if t.id = me.bid then raise exception 'C''est l''établissement où vous êtes déjà.'; end if;
  if t.group_id is not null and t.group_id is distinct from me.gid then raise exception 'Cet établissement fait déjà partie d''un autre groupe.'; end if;
  g := me.gid;
  if g is null then
    insert into public.bar_groups(name, owner_user) values (left('Établissements de ' || me.sname, 60), p_user) returning id into g;
    update public.bars set group_id = g where id = me.bid;
  end if;
  select count(*) into n from public.bars where group_id = g;
  if n >= 10 and t.group_id is null then raise exception 'Un groupe compte au plus 10 établissements. Contactez BISMO Agency.'; end if;
  update public.bars set group_id = g where id = t.id;
  perform gb_private.log(me.bid, me.sid, 'etablissement_relie', jsonb_build_object('etablissement', t.name));
  perform gb_private.log(t.id, null, 'etablissement_relie', jsonb_build_object('etablissement', me.bname));
  return jsonb_build_object('groupe', g, 'bar', t.id, 'nom', t.name);
end $function$
;

-- gb_private.group_caller(p_user uuid) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.group_caller(p_user uuid)
 RETURNS record
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r record;
begin
  select s.id sid, s.name sname, b.id bid, b.name bname, b.group_id gid into r
  from public.staff s join public.bars b on b.id = s.bar_id where s.user_id = p_user and s.active and s.role = 'pdg';
  if r.sid is null then raise exception 'Réservé au PDG.'; end if;
  return r;
end $function$
;

-- gb_private.invoice_create() · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.invoice_create()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.subscriptions; b public.bars; yr int; n int; num text; prev text; pf date; pt date; pdg_name text; pdg_mail text; pay_name text; pay_role text; inv uuid; mails text[]; unit int; dd date;
begin
  begin
  select * into s from public.subscriptions where id = new.id;
  if s.status <> 'validee' or exists (select 1 from public.invoices where subscription_id = s.id) then return null; end if;
  select * into b from public.bars where id = s.bar_id;
  prev := coalesce(current_setting('gb.prev_until_' || replace(b.id::text, '-', ''), true), '');
  prev := case when prev like txid_current()::text || '|%' then split_part(prev, '|', 2) end;
  dd := (coalesce(s.decided_at, now()) at time zone 'Africa/Douala')::date;
  pt := b.plan_until;
  pf := case when prev is not null then greatest(coalesce(nullif(prev, '')::date, dd), dd)
             when pt is not null then (pt - make_interval(months => s.months))::date end;
  if s.is_test then num := 'TEST-' || upper(left(replace(s.id::text, '-', ''), 8));
  else
    yr := extract(year from now() at time zone 'Africa/Douala')::int;
    insert into gb_private.invoice_counters(serie, last) values (coalesce((select seller->>'prefixe' from public.platform_config where id = 1), 'F') || '-' || yr, 1)
      on conflict (serie) do update set last = gb_private.invoice_counters.last + 1 returning last into n;
    num := format('%s-%s-%s', coalesce((select seller->>'prefixe' from public.platform_config where id = 1), 'F'), yr, lpad(n::text, 4, '0'));
  end if;
  select st.name, u.email into pdg_name, pdg_mail from public.staff st left join auth.users u on u.id = st.user_id where st.bar_id = b.id and st.role = 'pdg' and st.active order by st.created_at limit 1;
  select st.name, st.role into pay_name, pay_role from public.staff st where st.id = s.requested_by;
  mails := array_remove(array[gb_private.real_mail(pdg_mail), nullif(lower(trim(b.opts->>'billing_email')), '')], null);
  mails := array(select distinct x from unnest(mails) x);
  unit := gb_private.plan_price(s.plan);
  insert into public.invoices(title, bar_id, subscription_id, number, plan, plan_label, months, amount, unit_price, period_from, period_to, client, payer, seller, is_test, email_to, email_status)
  values (coalesce((select seller->>'titre' from public.platform_config where id = 1), 'Facture'), b.id, s.id, num, s.plan,
    case s.plan when 'bar' then 'Snack-Bar' when 'resto' then 'Snack-Restaurant' when 'lounge' then 'Lounge' when 'simple' then 'Snack Simple' when 'premium' then 'Snack Premium' when 'gold' then 'Snack Gold' else s.plan end,
    s.months, s.amount, unit, pf, pt,
    jsonb_build_object('bar', b.name, 'code', b.code, 'ville', b.city, 'raison_sociale', b.legal_name, 'niu', b.niu, 'pdg', pdg_name, 'email', coalesce(gb_private.real_mail(pdg_mail), nullif(lower(trim(b.opts->>'billing_email')), '')), 'telephone', b.opts->>'phone'),
    jsonb_build_object('nom', pay_name, 'role', pay_role, 'telephone', s.payer_phone, 'methode', s.method, 'canal', s.channel, 'reference', coalesce(nullif(s.reference, ''), s.provider_ref), 'paye_le', coalesce(s.decided_at, now())),
    (select seller from public.platform_config where id = 1), s.is_test, mails, case when cardinality(mails) = 0 then 'sans_adresse' else 'en_attente' end)
  returning id into inv;
  perform gb_private.invoice_kick(inv);
  exception when others then
    insert into public.platform_log(admin_id, action, bar_id, data) values (null, 'facture_erreur', new.bar_id, jsonb_build_object('abonnement', new.id, 'erreur', sqlerrm));
  end;
  return null;
end $function$
;

-- gb_private.invoice_kick(p_id uuid) · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.invoice_kick(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare sec text;
begin
  select hook_secret into sec from gb_private.push_config where id = 1;
  perform net.http_post(url := 'https://tkiuepleshsvptranoik.supabase.co/functions/v1/gesco-factures',
    body := jsonb_build_object('id', p_id), headers := jsonb_build_object('Content-Type', 'application/json', 'x-hook', sec), timeout_milliseconds := 20000);
exception when others then null;
end $function$
;

-- gb_private.invoice_retry() · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.invoice_retry()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r record;
begin
  for r in select id from public.invoices
    where (pdf_path is null or email_status in ('en_attente', 'echec') or (email_status = 'sans_cle' and coalesce(locked_at, issued_at) < now() - interval '1 hour'))
      and attempts < 24 and coalesce(locked_at, issued_at) < now() - interval '3 minutes' limit 10 loop
    perform gb_private.invoice_kick(r.id);
  end loop;
end $function$
;

-- gb_private.is_caisse() · exécutable par : authenticated
CREATE OR REPLACE FUNCTION gb_private.is_caisse()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce((select s.role in ('caisse','directeur','pdg') from public.staff s where s.user_id = (select auth.uid()) and s.active), false)
$function$
;

-- gb_private.is_dish(p_product uuid) · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.is_dish(p_product uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce((select b.kitchen_on and (p.category = 'Cuisine' or p.unit in ('plat', 'portion'))
    from public.products p join public.bars b on b.id = p.bar_id where p.id = p_product), false)
$function$
;

-- gb_private.is_head() · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.is_head()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce((select s.head and s.role = 'serveuse' from public.staff s where s.user_id = (select auth.uid()) and s.active), false)
$function$
;

-- gb_private.is_manager() · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.is_manager()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce((select s.role in ('directeur','pdg') from public.staff s where s.user_id = (select auth.uid()) and s.active), false)
$function$
;

-- gb_private.is_pdg() · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.is_pdg()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce((select s.role = 'pdg' from public.staff s where s.user_id = (select auth.uid()) and s.active), false)
$function$
;

-- gb_private.is_platform_admin() · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.is_platform_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (select 1 from gb_private.platform_admins where user_id = auth.uid()) $function$
;

-- gb_private.kitchen_reduce(p_ticket uuid, p_product uuid, p_qty integer, p_sid uuid) · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.kitchen_reduce(p_ticket uuid, p_product uuid, p_qty integer, p_sid uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare o record; left_q int := p_qty; take int; pend int;
begin
  select coalesce(sum(qty), 0) into pend from public.kitchen_orders where ticket_id = p_ticket and product_id = p_product and status = 'attente';
  if pend < p_qty then raise exception 'Ce plat est déjà en préparation en cuisine : demandez son annulation à la caisse.'; end if;
  for o in select * from public.kitchen_orders where ticket_id = p_ticket and product_id = p_product and status = 'attente' order by created_at desc loop
    exit when left_q <= 0;
    take := least(o.qty, left_q);
    perform gb_private.kitchen_release(o.id, take, p_sid);
    if take = o.qty then update public.kitchen_orders set status = 'annule' where id = o.id;
    else update public.kitchen_orders set qty = qty - take where id = o.id; end if;
    left_q := left_q - take;
  end loop;
end $function$
;

-- gb_private.kitchen_release(p_order uuid, p_qty integer, p_sid uuid) · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.kitchen_release(p_order uuid, p_qty integer, p_sid uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare o public.kitchen_orders; r record; q int;
begin
  select * into o from public.kitchen_orders where id = p_order;
  for r in select ingredient_id, qty from public.recipes where dish_id = o.product_id loop
    q := ceil(r.qty * p_qty)::int;
    update public.products set stock = stock + q where id = r.ingredient_id;
    insert into public.stock_moves(bar_id, product_id, qty, kind, created_by) values (o.bar_id, r.ingredient_id, q, 'cuisine_retour', p_sid);
  end loop;
end $function$
;

-- gb_private.kitchen_send(p_ticket uuid, p_sid uuid) · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.kitchen_send(p_ticket uuid, p_sid uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare i record;
begin
  for i in select product_id, qty from public.ticket_items where ticket_id = p_ticket loop
    if gb_private.is_dish(i.product_id) then perform gb_private.kitchen_take(p_ticket, i.product_id, i.qty, p_sid); end if;
  end loop;
end $function$
;

-- gb_private.kitchen_take(p_ticket uuid, p_product uuid, p_qty integer, p_sid uuid) · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.kitchen_take(p_ticket uuid, p_product uuid, p_qty integer, p_sid uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t public.tickets; n int; r record; q int;
begin
  if coalesce(p_qty, 0) <= 0 then return; end if;
  select * into t from public.tickets where id = p_ticket;
  update public.bars set next_bon = next_bon + 1 where id = t.bar_id returning next_bon - 1 into n;
  insert into public.kitchen_orders(bar_id, ticket_id, product_id, waitress_id, label, ticket_no, bon, qty)
  values (t.bar_id, t.id, p_product, t.waitress_id, t.client_label, t.number, n, p_qty);
  for r in select ingredient_id, qty from public.recipes where dish_id = p_product loop
    q := ceil(r.qty * p_qty)::int;
    update public.products set stock = stock - q where id = r.ingredient_id;
    insert into public.stock_moves(bar_id, product_id, qty, kind, created_by) values (t.bar_id, r.ingredient_id, -q, 'cuisine', p_sid);
  end loop;
end $function$
;

-- gb_private.log(p_bar uuid, p_staff uuid, p_action text, p_details jsonb) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.log(p_bar uuid, p_staff uuid, p_action text, p_details jsonb)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  insert into public.audit_log(bar_id, staff_id, action, details) values (p_bar, p_staff, p_action, coalesce(p_details, '{}'::jsonb));
$function$
;

-- gb_private.me() · exécutable par : authenticated
CREATE OR REPLACE FUNCTION gb_private.me()
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select s.id from public.staff s where s.user_id = (select auth.uid()) and s.active
$function$
;

-- gb_private.my_role() · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.my_role()
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select s.role from public.staff s where s.user_id = (select auth.uid()) and s.active
$function$
;

-- gb_private.need_admin() · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.need_admin()
 RETURNS void
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin if not gb_private.is_platform_admin() then raise exception 'Réservé à l''éditeur BISMO Agency.' using errcode = '42501'; end if; end $function$
;

-- gb_private.need_caisse(r text) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.need_caisse(r text)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if r is null or r not in ('caisse','pdg') then raise exception 'Action réservée à la caisse.' using errcode = '42501'; end if;
end $function$
;

-- gb_private.need_manager(r text) · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.need_manager(r text)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if r is null or r not in ('directeur','pdg') then raise exception 'Action réservée au directeur ou au PDG.' using errcode = '42501'; end if;
end $function$
;

-- gb_private.need_opt(p_bar uuid, p_flag text, p_label text) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.need_opt(p_bar uuid, p_flag text, p_label text)
 RETURNS void
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not coalesce((select (opts->>p_flag)::boolean from public.bars where id = p_bar), false) then
    raise exception '% n''est pas activé (Réglages → Options du bar).', p_label; end if;
  perform gb_private.need_tier(p_bar, gb_private.opt_tier(p_flag), p_label);
end $function$
;

-- gb_private.need_pack(p_bar uuid, p_role text) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.need_pack(p_bar uuid, p_role text)
 RETURNS void
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if p_role not in ('caisse', 'pdg', 'directeur') then raise exception 'Action réservée à la caisse et à la direction.'; end if;
  perform gb_private.need_opt(p_bar, 'f_vides', 'Le suivi des emballages');
end $function$
;

-- gb_private.need_pdg(r text) · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.need_pdg(r text)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if r is distinct from 'pdg' then raise exception 'Action réservée au PDG.' using errcode = '42501'; end if;
end $function$
;

-- gb_private.need_stock(r text) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.need_stock(r text)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if r is null or r not in ('caisse', 'directeur', 'pdg') then raise exception 'Action réservée à la caisse et à la direction.' using errcode = '42501'; end if;
end $function$
;

-- gb_private.need_tier(p_bar uuid, p_min integer, p_label text) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.need_tier(p_bar uuid, p_min integer, p_label text)
 RETURNS void
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if coalesce(gb_private.plan_tier(p_bar), 9) < p_min then
    raise exception '% est inclus à partir de la formule % (rubrique Abonnement).', p_label, case p_min when 2 then 'Snack-Restaurant' else 'Lounge' end;
  end if;
end $function$
;

-- gb_private.opt_tier(p_flag text) · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.opt_tier(p_flag text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select case when p_flag in ('f_print', 'f_recettes') then 2 when p_flag in ('f_nuit', 'f_vip', 'f_porte', 'f_garde', 'f_mural') then 3 else 1 end $function$
;

-- gb_private.pack_theo(p_pack uuid) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.pack_theo(p_pack uuid)
 RETURNS integer
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare lc public.packaging_moves; t0 timestamptz; base int; sold int; opened int; gone int;
begin
  select * into lc from public.packaging_moves where packaging_id = p_pack and kind = 'comptage' order by created_at desc limit 1;
  t0 := coalesce(lc.created_at, (select created_at from public.packagings where id = p_pack)); base := coalesce(lc.qty, 0);
  select coalesce(sum(i.qty), 0) into sold from public.ticket_items i join public.tickets t on t.id = i.ticket_id join public.products p on p.id = i.product_id
    where p.packaging_id = p_pack and t.status in ('cashed', 'paid') and coalesce(t.cashed_at, t.paid_at, t.updated_at) > t0;
  select coalesce(sum(-m.qty), 0) into opened from public.stock_moves m join public.products p on p.id = m.product_id
    where p.packaging_id = p_pack and m.kind = 'ouverture' and m.qty < 0 and m.created_at > t0;
  select coalesce(sum(qty), 0) into gone from public.packaging_moves where packaging_id = p_pack and kind in ('retour', 'casse') and created_at > t0;
  return base + sold + opened - gone;
end $function$
;

-- gb_private.pct(a numeric, b numeric) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.pct(a numeric, b numeric)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$ select case when coalesce(b, 0) > 0 then round((coalesce(a, 0) - b) * 100.0 / b)::int end $function$
;

-- gb_private.plan_price(p text) · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.plan_price(p text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select case p when 'bar' then 10000 when 'resto' then 20000 when 'lounge' then 35000 when 'simple' then 10000 when 'premium' then 15000 when 'gold' then 20000 else 0 end $function$
;

-- gb_private.plan_tier(p_bar uuid) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.plan_tier(p_bar uuid)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select case when b.plan_trial_until > now() and b.trial_plan is not null then gb_private.tier_of(b.trial_plan) else gb_private.tier_of(b.plan) end
  from public.bars b where b.id = p_bar $function$
;

-- gb_private.po_empties_out() · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.po_empties_out()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare it jsonb;
begin
  if new.status = 'recu' and old.status = 'envoye' then
    for it in select * from jsonb_array_elements(coalesce(new.empties, '[]')) loop
      insert into public.packaging_moves(bar_id, packaging_id, kind, qty, theo, po_id, note, created_by)
      select new.bar_id, k.id, 'retour', (it->>'q')::int, gb_private.pack_theo(k.id), new.id, 'Rendus avec le bon N°' || new.number, new.received_by
      from public.packagings k where k.id = (it->>'k')::uuid and k.bar_id = new.bar_id;
    end loop;
  end if;
  return null;
end $function$
;

-- gb_private.price_now(p_bar uuid, p_product uuid) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.price_now(p_bar uuid, p_product uuid)
 RETURNS integer
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare o jsonb; p public.products; t time := (now() at time zone 'Africa/Douala')::time; h time;
begin
  select * into p from public.products where id = p_product; select opts into o from public.bars where id = p_bar;
  if p.night_price is null or not coalesce((o->>'f_nuit')::boolean, false) or coalesce(o->>'nuit_debut', '') !~ '^\d{2}:\d{2}$' then return p.price; end if;
  h := (o->>'nuit_debut')::time;
  if (h > '06:00' and (t >= h or t < '06:00')) or (h <= '06:00' and t >= h and t < '06:00') then return p.night_price; end if;
  return p.price;
end $function$
;

-- gb_private.push_admins(p_title text, p_body text, p_url text, p_tag text) · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.push_admins(p_title text, p_body text, p_url text DEFAULT '/console#erreurs'::text, p_tag text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare sec text;
begin
  if not exists (select 1 from gb_private.admin_push) then return; end if;
  if (select count(*) from gb_private.admin_alerts where at > now() - interval '1 hour') >= 12 then return; end if;
  insert into gb_private.admin_alerts(title) values (left(p_title, 120));
  delete from gb_private.admin_alerts where at < now() - interval '2 days';
  select hook_secret into sec from gb_private.push_config where id = 1;
  perform net.http_post(url := 'https://tkiuepleshsvptranoik.supabase.co/functions/v1/gesco-push',
    body := jsonb_build_object('admins', true, 'title', p_title, 'body', p_body, 'url', coalesce(p_url, '/console'), 'tag', p_tag),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-hook', sec), timeout_milliseconds := 8000);
exception when others then null;
end $function$
;

-- gb_private.push_dayclose() · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.push_dayclose()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if new.status = 'closed' and old.status <> 'closed' then
    perform gb_private.push(new.bar_id, gb_private.staff_of(new.bar_id, array['pdg', 'directeur']), 'Journée clôturée : rapport disponible',
      'Ventes ' || gb_private.fcfa((new.summary->>'ventes')::int) || ' · écart de caisse ' || gb_private.fcfa(coalesce(new.counted_cash, 0) - coalesce(new.expected_cash, 0)) || '. Touchez pour ouvrir le rapport.',
      './?tab=day&rapport=' || new.id, 'j' || new.id);
  end if;
  return null;
end $function$
;

-- gb_private.push_handover() · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.push_handover()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  perform gb_private.push(new.bar_id, gb_private.staff_of(new.bar_id, array['caisse']), 'Relève de caisse',
    (select name from public.staff where id = new.from_staff) || ' vous passe la caisse avec ' || gb_private.fcfa(new.counted) || ' : vérifiez et confirmez.', './?tab=direct', 'h' || new.id);
  return null;
end $function$
;

-- gb_private.push_kitchen() · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.push_kitchen()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare p text; w text; cooks uuid[];
begin
  select name into p from public.products where id = new.product_id; select name into w from public.staff where id = new.waitress_id;
  cooks := gb_private.staff_of(new.bar_id, array['cuisine']);
  if tg_op = 'INSERT' and new.status = 'attente' then
    perform gb_private.push(new.bar_id, cooks, 'Nouvelle commande en cuisine', 'Bon ' || new.bon || ' · ' || new.qty || '× ' || p || ' · ' || coalesce(new.label, '') || ' · ' || coalesce(w, ''), './?tab=kitchen', 'k' || new.id);
    if exists (select 1 from public.kitchen_orders k where k.bar_id = new.bar_id and k.product_id = new.product_id and k.status = 'revente' and k.decided_at > now() - interval '6 hours') then
      perform gb_private.push(new.bar_id, cooks, '♻ Plat gardé disponible', new.qty || '× ' || p || ' pour ' || coalesce(new.label, 'une table') || ' : un plat identique est gardé.', './?tab=kitchen', 'g' || new.id);
    end if;
  elsif tg_op = 'UPDATE' and new.status = 'pret' and old.status <> 'pret' then
    perform gb_private.push(new.bar_id, array[new.waitress_id], 'Plat prêt en cuisine 🍽', new.qty || '× ' || p || ' · ' || coalesce(new.label, '') || ' · bon ' || new.bon || ' : allez le récupérer.', './?tab=service', 'r' || new.id);
  elsif tg_op = 'UPDATE' and new.status = 'a_decider' and old.status <> 'a_decider' then
    perform gb_private.push(new.bar_id, cooks, 'Plat annulé après préparation', new.qty || '× ' || p || ' · bon ' || new.bon || ' : revendre, repas du personnel ou perte ?', './?tab=kitchen', 'd' || new.id);
  end if;
  return null;
end $function$
;

-- gb_private.push_leave() · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.push_leave()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.staff;
begin
  select * into s from public.staff where id = new.staff_id;
  perform gb_private.push(new.bar_id, gb_private.staff_of(new.bar_id, case when s.role = 'directeur' then array['pdg'] else array['directeur', 'pdg'] end),
    'Demande de permission', s.name || ' · ' || to_char(new.day_from, 'DD/MM') || case when new.day_to <> new.day_from then ' → ' || to_char(new.day_to, 'DD/MM') else '' end || coalesce(' · ' || nullif(new.reason, ''), ''), './?tab=pres', 'l' || new.id);
  return null;
end $function$
;

-- gb_private.push_tickets() · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.push_tickets()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare w public.staff; who text; cl text;
begin
  select * into w from public.staff where id = new.waitress_id; who := coalesce(w.name, '');
  if w.role = 'serveuse' then
    if new.status = 'sent' and old.status = 'draft' then
      perform gb_private.push(new.bar_id, gb_private.staff_of(new.bar_id, array['caisse']), 'Nouvelle commande', who || ' · ' || coalesce(new.client_label, '') || ' · ' || gb_private.fcfa(new.total), './?tab=direct', 't' || new.id);
    end if;
    if new.cancel_requested and not coalesce(old.cancel_requested, false) then
      perform gb_private.push(new.bar_id, gb_private.staff_of(new.bar_id, array['caisse']), 'Annulation demandée', who || ' · ' || coalesce(new.client_label, '') || ' · ' || gb_private.fcfa(new.total), './?tab=direct', 'c' || new.id);
    end if;
    if new.status = 'cashed' and old.status <> 'cashed' and new.pay_method = 'momo' then
      perform gb_private.push(new.bar_id, gb_private.staff_of(new.bar_id, array['caisse']), 'Mobile Money à vérifier', who || ' · ' || coalesce(new.client_label, '') || ' · ' || gb_private.fcfa(new.total), './?tab=direct', 'm' || new.id);
    end if;
    if new.status = 'cashed' and old.status <> 'cashed' and new.pay_method = 'credit' then
      select name into cl from public.credit_clients where id = new.credit_client;
      perform gb_private.push(new.bar_id, gb_private.staff_of(new.bar_id, array['caisse']), 'Ardoise demandée', who || ' · ' || coalesce(cl, '') || ' · ' || gb_private.fcfa(new.total), './?tab=direct', 'a' || new.id);
    end if;
    if new.status = 'sent' and old.status = 'cashed' and old.pay_method = 'credit' then
      perform gb_private.push(new.bar_id, array[new.waitress_id], 'Ardoise refusée par la caisse', coalesce(new.client_label, '') || ' · ' || gb_private.fcfa(new.total) || ' : faites payer le client.', './?tab=service', 'a' || new.id);
    end if;
    if new.status = 'paid' and old.status <> 'paid' then
      perform gb_private.push(new.bar_id, array[new.waitress_id], case when new.pay_method = 'momo' then 'Paiement Mobile Money reçu' when new.pay_method = 'credit' then 'Ardoise validée par la caisse' else 'Commande validée par la caisse' end,
        coalesce(new.client_label, '') || ' · ' || gb_private.fcfa(new.total), './?tab=service', 'p' || new.id);
    end if;
    if new.waitress_id <> old.waitress_id then
      perform gb_private.push(new.bar_id, array[new.waitress_id], 'Table confiée', coalesce(new.client_label, '') || ' · ticket N°' || coalesce(new.number::text, '') || ' est maintenant à vous.', './?tab=service', 'x' || new.id);
    end if;
  end if;
  return null;
end $function$
;

-- gb_private.push(p_bar uuid, p_staff uuid[], p_title text, p_body text, p_url text, p_tag text) · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.push(p_bar uuid, p_staff uuid[], p_title text, p_body text, p_url text, p_tag text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare ids uuid[]; sec text;
begin
  select array_agg(x) into ids from unnest(p_staff) x
    where x is not null and not exists (select 1 from public.staff s where s.id = x and s.user_id = auth.uid());
  if ids is null or not exists (select 1 from public.push_subscriptions where staff_id = any(ids)) then return; end if;
  select hook_secret into sec from gb_private.push_config where id = 1;
  perform net.http_post(url := 'https://tkiuepleshsvptranoik.supabase.co/functions/v1/gesco-push',
    body := jsonb_build_object('staff', to_jsonb(ids), 'title', p_title, 'body', p_body, 'url', coalesce(p_url, './'), 'tag', p_tag),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-hook', sec), timeout_milliseconds := 8000);
exception when others then null;
end $function$
;

-- gb_private.rand_code(n integer) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.rand_code(n integer)
 RETURNS text
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare a text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; b bytea := extensions.gen_random_bytes(n); r text := ''; i int;
begin
  for i in 0..n-1 loop r := r || substr(a, (get_byte(b, i) % 32) + 1, 1); end loop;
  return r;
end $function$
;

-- gb_private.real_mail(p text) · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.real_mail(p text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select case when p is null or lower(trim(p)) like '%@staff.gescobar.app' then null else nullif(lower(trim(p)), '') end
$function$
;

-- gb_private.reappro(p_bar uuid, p_days integer) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.reappro(p_bar uuid, p_days integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare win numeric; first_t timestamptz;
begin
  p_days := least(greatest(coalesce(p_days, 7), 1), 60);
  select min(created_at) into first_t from public.tickets where bar_id = p_bar and status <> 'cancelled';
  win := least(14, greatest(3, extract(epoch from (now() - coalesce(first_t, now()))) / 86400.0));
  return jsonb_build_object('items', coalesce((
    with sold as (
      select ti.product_id, sum(ti.qty)::numeric q from public.ticket_items ti join public.tickets t on t.id = ti.ticket_id
      where ti.bar_id = p_bar and t.status not in ('draft', 'cancelled') and t.created_at > now() - make_interval(days => 14)
      group by 1),
    cuis as (select r.ingredient_id product_id, sum(r.qty * k.qty)::numeric q from public.kitchen_orders k join public.recipes r on r.dish_id = k.product_id
      where k.bar_id = p_bar and k.status <> 'annule' and k.created_at > now() - make_interval(days => 14) group by 1),
    hold as (select product_id, sum(greatest(qty, 0)) q from public.holdings where bar_id = p_bar group by 1),
    base as (
      select p.id, p.name, p.stock, p.cost, coalesce(p.reorder_min, 0) mini, coalesce(h.q, 0) en_main,
        coalesce(s.q, 0) + coalesce(cu.q, 0) + coalesce((select sum(coalesce(s2.q, 0) / greatest(g.doses, 1)) from public.products g left join sold s2 on s2.product_id = g.id
                                     where g.parent_id = p.id), 0) vendu,
        coalesce((select sum(g.stock::numeric / greatest(g.doses, 1)) from public.products g where g.parent_id = p.id), 0) verres
      from public.products p left join sold s on s.product_id = p.id left join hold h on h.product_id = p.id left join cuis cu on cu.product_id = p.id
      where p.bar_id = p_bar and p.parent_id is null and p.active and p.category <> 'Cuisine' and not gb_private.is_dish(p.id))
    select jsonb_agg(jsonb_build_object('id', id, 'stock', stock, 'en_main', en_main, 'vendu', round(vendu, 1), 'min', mini,
      'par_jour', round(vendu / win, 2), 'dispo', round(stock + en_main + verres, 1),
      'jours', case when vendu > 0 then round((stock + en_main + verres) / (vendu / win), 1) end,
      'conseil', greatest(0, ceil(vendu / win * p_days + mini - (stock + en_main + verres)))::int, 'cout', cost) order by name)
    from base), '[]'::jsonb), 'fenetre', round(win, 1), 'jours_couverts', p_days);
end $function$
;

-- gb_private.remit_reminders() · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.remit_reminders()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r record; r1 int; r2 int; r3 int; lvl int; prev gb_private.remit_alerts; age int; n int := 0; amt text; ids uuid[];
begin
  delete from gb_private.remit_alerts a where not exists (select 1 from public.tickets t where t.waitress_id = a.staff_id and t.status = 'cashed' and t.pay_method = 'cash');
  for r in
    select t.bar_id, t.waitress_id, s.name, count(*) k, sum(coalesce(t.received, t.total))::int owed, min(coalesce(t.cashed_at, t.updated_at)) oldest, b.opts
    from public.tickets t join public.staff s on s.id = t.waitress_id join public.bars b on b.id = t.bar_id
    where t.status = 'cashed' and t.pay_method = 'cash' and s.role <> 'caisse' and not b.suspended
    group by t.bar_id, t.waitress_id, s.name, b.opts
  loop
    if gb_private.bar_block(r.bar_id) is not null then continue; end if;
    r1 := coalesce((r.opts->>'remit_r1')::int, 20); r2 := coalesce((r.opts->>'remit_r2')::int, 45); r3 := coalesce((r.opts->>'remit_r3')::int, 90);
    if r1 <= 0 then continue; end if;
    age := floor(extract(epoch from now() - r.oldest) / 60);
    lvl := case when r3 > 0 and age >= r3 then 3 when r2 > 0 and age >= r2 then 2 when age >= r1 then 1 else 0 end;
    if lvl = 0 then continue; end if;
    select * into prev from gb_private.remit_alerts where staff_id = r.waitress_id;
    if found and prev.oldest = r.oldest and prev.level >= lvl then continue; end if;
    amt := gb_private.fcfa(r.owed);
    perform gb_private.push(r.bar_id, array[r.waitress_id], '💵 Pensez à verser à la caisse',
      r.k || case when r.k > 1 then ' encaissements' else ' encaissement' end || ' en espèces non versé' || case when r.k > 1 then 's' else '' end || ' : ' || amt || ', depuis ' || age || ' min.', './?tab=service', 'verser');
    if lvl >= 2 then
      select array_agg(id) into ids from public.staff where bar_id = r.bar_id and active and role = 'caisse';
      perform gb_private.push(r.bar_id, ids, '⏳ Versement en retard', r.name || ' garde ' || amt || ' en espèces depuis ' || age || ' min.', './?tab=direct', 'retard-' || r.waitress_id);
    end if;
    if lvl >= 3 then
      select array_agg(id) into ids from public.staff where bar_id = r.bar_id and active and role = 'directeur';
      if ids is null then select array_agg(id) into ids from public.staff where bar_id = r.bar_id and active and role = 'pdg'; end if;
      perform gb_private.push(r.bar_id, ids, '⚠ Espèces non versées', r.name || ' n''a pas versé ' || amt || ' à la caisse depuis ' || age || ' min.', './', 'retard-' || r.waitress_id);
    end if;
    insert into gb_private.remit_alerts(staff_id, oldest, level, sent_at) values (r.waitress_id, r.oldest, lvl, now())
    on conflict (staff_id) do update set oldest = excluded.oldest, level = excluded.level, sent_at = now();
    n := n + 1;
  end loop;
  return n;
end $function$
;

-- gb_private.report_kick(p_id uuid) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.report_kick(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare sec text;
begin
  select hook_secret into sec from gb_private.push_config where id = 1;
  perform net.http_post(url := 'https://tkiuepleshsvptranoik.supabase.co/functions/v1/gesco-rapport',
    body := jsonb_build_object('id', p_id), headers := jsonb_build_object('Content-Type', 'application/json', 'x-hook', sec), timeout_milliseconds := 60000);
exception when others then null;
end $function$
;

-- gb_private.report_retry() · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.report_retry()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r record;
begin
  for r in select id from public.weekly_reports where status = 'en_attente' and attempts < 3
             and coalesce(locked_at, created_at) < now() - interval '10 minutes' limit 20 loop
    perform gb_private.report_kick(r.id);
  end loop;
  update public.weekly_reports set status = 'echec', error = coalesce(error, 'Commentaire non rédigé après 3 essais.')
   where status = 'en_attente' and attempts >= 3 and coalesce(locked_at, created_at) < now() - interval '10 minutes';
end $function$
;

-- gb_private.report_weekly() · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.report_weekly()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare b record; mon date := date_trunc('week', gb_private.biz_date())::date - 7; nid uuid; n int := 0;
begin
  for b in select id from public.bars where gb_private.bar_block(id) is null and coalesce(gb_private.plan_tier(id), 9) >= 2
           and exists (select 1 from public.service_days d where d.bar_id = bars.id and d.business_date between mon and mon + 6) loop
    insert into public.weekly_reports(bar_id, week_start, week_end, stats)
    values (b.id, mon, mon + 6, gb_private.week_stats(b.id, mon, mon + 6))
    on conflict (bar_id, week_start) do update set week_end = excluded.week_end, stats = excluded.stats, summary = null, source = null, model = null,
      status = 'en_attente', error = null, attempts = 0, locked_at = null, created_at = now(), ready_at = null
      where public.weekly_reports.week_end < excluded.week_end
    returning id into nid;
    if nid is not null then perform gb_private.report_kick(nid); n := n + 1; end if;
    nid := null;
  end loop;
  return n;
end $function$
;

-- gb_private.role() · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.role()
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select s.role from public.staff s where s.user_id = (select auth.uid()) and s.active
$function$
;

-- gb_private.seed_products(p_bar uuid) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.seed_products(p_bar uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare jb uuid; vr uuid;
begin
  insert into public.products(bar_id, name, category, price, sort, unit, low_at) values
    (p_bar, 'Castel Beer 65cl', 'Bières', 650, 1, 'bouteille', null),
    (p_bar, '33 Export 65cl', 'Bières', 650, 2, 'bouteille', null),
    (p_bar, 'Mützig 65cl', 'Bières', 650, 3, 'bouteille', null),
    (p_bar, 'Beaufort 65cl', 'Bières', 650, 4, 'bouteille', null),
    (p_bar, 'Guinness 65cl', 'Bières', 1000, 5, 'bouteille', null),
    (p_bar, 'Orijin', 'Bières', 650, 6, 'bouteille', null),
    (p_bar, 'Coca-Cola', 'Sucreries', 500, 7, 'bouteille', null),
    (p_bar, 'Top Pamplemousse', 'Sucreries', 500, 8, 'bouteille', null),
    (p_bar, 'Eau minérale 1,5 L', 'Eaux', 600, 9, 'bouteille', null),
    (p_bar, 'Vin rouge (bouteille)', 'Vins rouges', 5000, 10, 'bouteille', 2),
    (p_bar, 'Vin blanc (bouteille)', 'Vins blancs', 5000, 12, 'bouteille', 2),
    (p_bar, 'Whisky J&B 75cl', 'Spiritueux', 15000, 14, 'bouteille', 2);
  select id into vr from public.products where bar_id = p_bar and name = 'Vin rouge (bouteille)';
  select id into jb from public.products where bar_id = p_bar and name = 'Whisky J&B 75cl';
  insert into public.products(bar_id, name, category, price, sort, unit, parent_id, doses, low_at) values
    (p_bar, 'Vin rouge (verre)', 'Vins rouges', 1000, 11, 'verre', vr, 6, 2),
    (p_bar, 'Whisky J&B (verre)', 'Spiritueux', 1500, 15, 'verre', jb, 15, 3);
end $function$
;

-- gb_private.staff_of(p_bar uuid, p_roles text[]) · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.staff_of(p_bar uuid, p_roles text[])
 RETURNS uuid[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(array_agg(id), '{}') from public.staff where bar_id = p_bar and active and role = any(p_roles) $function$
;

-- gb_private.tier_of(p text) · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.tier_of(p text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select case when p in ('bar', 'simple', 'premium') then 1 when p in ('resto', 'gold') then 2 when p = 'lounge' then 3 else 9 end $function$
;

-- gb_private.tiroir_out(p_bar uuid, p_since timestamp with time zone) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.tiroir_out(p_bar uuid, p_since timestamp with time zone)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select (coalesce((select sum(amount) from public.expenses where bar_id = p_bar and method = 'tiroir' and created_at >= p_since), 0)
        + coalesce((select sum(amount) from public.market_advances where bar_id = p_bar and created_at >= p_since), 0)
        - coalesce((select sum(returned) from public.market_advances where bar_id = p_bar and status = 'soldee' and closed_at >= p_since), 0))::int $function$
;

-- gb_private.vigilance(p_bar uuid, p_from date, p_to date) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.vigilance(p_bar uuid, p_from date, p_to date)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare srv jsonb; an jsonb := '[]'::jsonb; x record;
  jn text[] := array['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
begin
  -- Faits par serveuse sur la période
  select coalesce(jsonb_agg(z order by z->>'nom'), '[]'::jsonb) into srv from (
    select jsonb_build_object('id', st.id, 'nom', st.name, 'actif', st.active,
      'ventes', coalesce(sum(t.total) filter (where t.status in ('cashed', 'paid')), 0),
      'tickets', count(t.id) filter (where t.status in ('cashed', 'paid')),
      'especes', count(t.id) filter (where t.status in ('cashed', 'paid') and t.pay_method = 'cash'),
      'retards', count(t.id) filter (where t.pay_method = 'cash' and t.cashed_at is not null
                   and coalesce(t.paid_at, case when t.status = 'cashed' then now() end) - t.cashed_at > interval '45 minutes'),
      'corrections', coalesce(sum(t.corrections) filter (where t.status <> 'draft'), 0),
      'annulations', count(t.id) filter (where t.status = 'cancelled' and t.sent_at is not null),
      'brouillons', count(t.id) filter (where t.status = 'draft' and t.total > 0 and t.created_at < now() - interval '2 hours'),
      'brouillons_montant', coalesce(sum(t.total) filter (where t.status = 'draft' and t.total > 0 and t.created_at < now() - interval '2 hours'), 0),
      'manque', coalesce((select -sum(r.diff) from public.remittances r join public.service_days d2 on d2.id = r.day_id
                          where r.waitress_id = st.id and d2.business_date between p_from and p_to and r.ticket_count > 0 and r.diff < 0), 0),
      'n_manques', (select count(*) from public.remittances r join public.service_days d2 on d2.id = r.day_id
                    where r.waitress_id = st.id and d2.business_date between p_from and p_to and r.ticket_count > 0 and r.diff < 0)) z
    from public.staff st
    left join public.service_days d on d.bar_id = st.bar_id and d.business_date between p_from and p_to
    left join public.tickets t on t.day_id = d.id and t.waitress_id = st.id
    where st.bar_id = p_bar and st.role = 'serveuse'
    group by st.id, st.name, st.active
    having st.active or count(t.id) > 0) q;

  -- Clôtures avec de l'argent en moins dans la caisse
  for x in select d.business_date, d.counted_cash - d.expected_cash e, s.name from public.service_days d left join public.staff s on s.id = d.closed_by
           where d.bar_id = p_bar and d.business_date between p_from and p_to and d.status = 'closed' and d.counted_cash - d.expected_cash <= -1000 loop
    an := an || jsonb_build_object('code', 'cloture', 'date', x.business_date, 'niveau', case when x.e <= -5000 then 'rouge' else 'orange' end,
      'texte', format('Clôture : il manque %s dans la caisse%s.', gb_private.fcfa(-x.e), coalesce(' (clôturée par ' || x.name || ')', '')));
  end loop;

  -- Tickets déjà encaissés supprimés par la caisse (argent reçu puis ticket effacé)
  for x in select a.staff_id, s.name, count(*) n, sum((a.details->>'total')::int) m, max(a.created_at)::date dmax
           from public.audit_log a join public.staff s on s.id = a.staff_id
           where a.bar_id = p_bar and a.action = 'ticket_supprime' and a.details->>'statut_avant' in ('cashed', 'paid')
             and a.created_at >= p_from::timestamptz - interval '6 hours' and a.created_at < (p_to + 1)::timestamptz + interval '6 hours'
           group by a.staff_id, s.name loop
    an := an || jsonb_build_object('code', 'suppression', 'date', x.dmax, 'niveau', 'rouge',
      'texte', format('%s a supprimé %s ticket(s) déjà encaissé(s), pour %s. Vérifiez chacun dans le Journal.', x.name, x.n, gb_private.fcfa(x.m)));
  end loop;

  -- Inventaires avec de la marchandise manquante
  for x in select a.created_at::date dt, (a.details->>'manquant_valeur')::int m, (a.details->>'ecarts')::int n, s.name
           from public.audit_log a left join public.staff s on s.id = a.staff_id
           where a.bar_id = p_bar and a.action = 'inventaire' and coalesce((a.details->>'manquant_valeur')::int, 0) > 0
             and a.created_at >= p_from::timestamptz - interval '6 hours' and a.created_at < (p_to + 1)::timestamptz + interval '6 hours' loop
    an := an || jsonb_build_object('code', 'inventaire', 'date', x.dt, 'niveau', case when x.m >= 10000 then 'rouge' else 'orange' end,
      'texte', format('Inventaire%s : %s produit(s) en écart, %s de marchandise manquante au prix d''achat.', coalesce(' de ' || x.name, ''), coalesce(x.n, 0), gb_private.fcfa(x.m)));
  end loop;

  -- Journées anormalement basses : moins de la moitié de la moyenne des mêmes jours des 4 semaines précédentes
  for x in with v as (
             select d.business_date dt, coalesce(sum(t.total) filter (where t.status in ('cashed', 'paid')), 0) tot
             from public.service_days d left join public.tickets t on t.day_id = d.id
             where d.bar_id = p_bar and d.business_date between p_from - 28 and p_to group by d.business_date)
           select a.dt, a.tot, round(avg(b.tot))::int moy, count(b.dt) n
           from v a join v b on b.dt in (a.dt - 7, a.dt - 14, a.dt - 21, a.dt - 28) and b.tot > 0
           where a.dt between p_from and p_to
           group by a.dt, a.tot having count(b.dt) >= 2 and a.tot < 0.5 * avg(b.tot) loop
    an := an || jsonb_build_object('code', 'ventes_basses', 'date', x.dt, 'niveau', 'orange',
      'texte', format('Ventes anormalement basses : %s, contre %s en moyenne les %s précédents. Des ventes ont-elles été servies sans passer par GesCo ?',
        gb_private.fcfa(x.tot), gb_private.fcfa(x.moy), jn[extract(dow from x.dt)::int + 1] || 's'));
  end loop;

  return jsonb_build_object('periode', jsonb_build_object('du', p_from, 'au', p_to, 'jours', p_to - p_from + 1),
    'serveuses', srv,
    'anomalies', coalesce((select jsonb_agg(e.value order by e.value->>'niveau' = 'rouge' desc, e.value->>'date' desc) from jsonb_array_elements(an) e), '[]'::jsonb));
end $function$
;

-- gb_private.wa_cleanup() · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.wa_cleanup()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  delete from public.wa_link_codes where expires_at < now();
  delete from public.wa_messages where created_at < now() - interval '90 days';
  delete from public.wa_outbox where created_at < now() - interval '30 days';
end $function$
;

-- gb_private.wa_enqueue(p_bar uuid, p_template text, p_params jsonb, p_dedup text, p_roles text[]) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.wa_enqueue(p_bar uuid, p_template text, p_params jsonb, p_dedup text, p_roles text[] DEFAULT ARRAY['pdg'::text, 'directeur'::text])
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare n int;
begin
  insert into public.wa_outbox(phone, template, params, bar_id, dedup)
  select l.phone, p_template, coalesce(p_params, '[]'::jsonb), p_bar, p_dedup || ':' || l.phone
  from public.wa_links l join public.staff s on s.id = l.staff_id and s.active
  where l.bar_id = p_bar and l.notify and s.role = any(p_roles)
  on conflict (dedup) do nothing;
  get diagnostics n = row_count;
  if n > 0 then perform gb_private.wa_kick(); end if;
  return n;
end $function$
;

-- gb_private.wa_kick() · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.wa_kick()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare sec text;
begin
  select hook_secret into sec from gb_private.push_config where id = 1;
  perform net.http_post(url := 'https://tkiuepleshsvptranoik.supabase.co/functions/v1/gesco-whatsapp',
    body := jsonb_build_object('action', 'flush'), headers := jsonb_build_object('Content-Type', 'application/json', 'x-hook', sec), timeout_milliseconds := 30000);
exception when others then null;
end $function$
;

-- gb_private.wa_morning() · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.wa_morning()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare b record; y date := gb_private.biz_date() - 1; v jsonb; items text[]; w jsonb; a jsonb;
begin
  for b in select distinct br.id, br.name from public.bars br join public.wa_links l on l.bar_id = br.id and l.notify
           where not br.suspended and coalesce(gb_private.plan_tier(br.id), 9) >= 2 loop
    v := gb_private.vigilance(b.id, y, y); items := array[]::text[];
    for a in select e.value from jsonb_array_elements(v->'anomalies') e loop items := items || (a->>'texte'); end loop;
    for w in select e.value from jsonb_array_elements(v->'serveuses') e loop
      if (w->>'manque')::int >= 2000 then items := items || format('%s : versement(s) incomplet(s), %s manquants.', w->>'nom', gb_private.fcfa((w->>'manque')::int)); end if;
      if (w->>'brouillons')::int > 0 then items := items || format('%s : %s commande(s) jamais envoyée(s) à la caisse.', w->>'nom', w->>'brouillons'); end if;
    end loop;
    if cardinality(items) > 0 then
      perform gb_private.wa_enqueue(b.id, 'gesco_alerte',
        jsonb_build_array(b.name, gb_private.wa_param(items[1] || case when cardinality(items) > 1 then format(' Et %s autre(s) point(s).', cardinality(items) - 1) else '' end, 500)),
        'alerte-' || b.id || '-' || y);
    end if;
  end loop;
end $function$
;

-- gb_private.wa_param(p text, p_max integer) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.wa_param(p text, p_max integer DEFAULT 300)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select left(regexp_replace(regexp_replace(coalesce(p, ''), '[\r\n\t]+', ' ', 'g'), ' {2,}', ' ', 'g'), p_max)
$function$
;

-- gb_private.wa_phone(p text) · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION gb_private.wa_phone(p text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select case when d ~ '^6[0-9]{8}$' then '237' || d when d ~ '^[0-9]{8,15}$' then d end
  from (select regexp_replace(coalesce(p, ''), '\D', '', 'g') d) x
$function$
;

-- gb_private.wa_subscription() · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.wa_subscription()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare b record; td date := gb_private.biz_date();
begin
  for b in select br.id, br.name, br.plan_until from public.bars br
           where not br.suspended and br.plan <> 'beta' and br.plan_until in (td + 3, td + 1) loop
    perform gb_private.wa_enqueue(b.id, 'gesco_abonnement',
      jsonb_build_array(b.name, to_char(b.plan_until, 'DD/MM/YYYY')), 'abo-' || b.id || '-' || b.plan_until || '-' || (b.plan_until - td), array['pdg']);
  end loop;
end $function$
;

-- gb_private.wa_who(p_phone text) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.wa_who(p_phone text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select jsonb_build_object('staff_id', s.id, 'nom', s.name, 'role', s.role, 'bar_id', b.id, 'bar', b.name, 'group_id', b.group_id, 'notify', l.notify)
  from public.wa_links l join public.staff s on s.id = l.staff_id and s.active join public.bars b on b.id = s.bar_id
  where l.phone = p_phone and s.role in ('pdg', 'directeur') and coalesce(gb_private.plan_tier(b.id), 9) >= 2
$function$
;

-- gb_private.week_stats(p_bar uuid, p_from date, p_to date) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION gb_private.week_stats(p_bar uuid, p_from date, p_to date)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  ndays int := p_to - p_from + 1;
  pf date := p_from - 7; pt date := p_to - 7;
  v jsonb; jours jsonb; top jsonb; baisse jsonb; cmd jsonb; srv jsonb; caisse jsonb; dep jsonb; cui jsonb; ard jsonb; lng jsonb; al jsonb := '[]'::jsonb;
  tot int; tot_p int; nt int; nt_p int; plats int; marge int; cout_ok boolean; best jsonb; worst jsonb; x record;
begin
  select coalesce(sum(t.total), 0), count(*) into tot, nt from public.tickets t join public.service_days d on d.id = t.day_id
   where d.bar_id = p_bar and d.business_date between p_from and p_to and t.status in ('cashed', 'paid');
  select coalesce(sum(t.total), 0), count(*) into tot_p, nt_p from public.tickets t join public.service_days d on d.id = t.day_id
   where d.bar_id = p_bar and d.business_date between pf and pt and t.status in ('cashed', 'paid');
  select coalesce(sum(i.qty * i.unit_price) filter (where p.category = 'Cuisine' or p.unit in ('plat', 'portion')), 0),
         coalesce(sum(i.qty * (i.unit_price - p.cost)) filter (where p.cost > 0), 0),
         coalesce(sum(i.qty * i.unit_price) filter (where p.cost > 0), 0) >= 0.6 * greatest(sum(i.qty * i.unit_price), 1)
    into plats, marge, cout_ok
  from public.ticket_items i join public.tickets t on t.id = i.ticket_id join public.service_days d on d.id = t.day_id join public.products p on p.id = i.product_id
  where d.bar_id = p_bar and d.business_date between p_from and p_to and t.status in ('cashed', 'paid');
  v := jsonb_build_object('total', tot, 'boissons', tot - plats, 'plats', plats, 'tickets', nt, 'panier_moyen', case when nt > 0 then round(tot::numeric / nt)::int end,
    'marge_brute', case when cout_ok and marge > 0 then marge end, 'total_prec', tot_p, 'tickets_prec', nt_p, 'evol_pct', gb_private.pct(tot, tot_p));

  select coalesce(jsonb_agg(jsonb_build_object('date', g.d::date, 'jour', (array['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'])[extract(dow from g.d)::int + 1],
      'total', coalesce(s.total, 0)) order by g.d), '[]'::jsonb)
    into jours
  from generate_series(p_from, p_to, interval '1 day') g(d)
  left join (select d.business_date, sum(t.total)::int total from public.tickets t join public.service_days d on d.id = t.day_id
             where d.bar_id = p_bar and d.business_date between p_from and p_to and t.status in ('cashed', 'paid') group by 1) s on s.business_date = g.d::date;
  select e.value into best from jsonb_array_elements(jours) e order by (e.value->>'total')::int desc limit 1;
  select e.value into worst from jsonb_array_elements(jours) e where (e.value->>'total')::int > 0 order by (e.value->>'total')::int asc limit 1;
  if worst = best then worst := null; end if;

  with w as (select p.id, p.name, sum(i.qty)::int q, sum(i.qty * i.unit_price)::int m from public.ticket_items i join public.tickets t on t.id = i.ticket_id
             join public.service_days d on d.id = t.day_id join public.products p on p.id = i.product_id
             where d.bar_id = p_bar and d.business_date between p_from and p_to and t.status in ('cashed', 'paid') group by p.id, p.name),
       w2 as (select p.id, sum(i.qty)::int q from public.ticket_items i join public.tickets t on t.id = i.ticket_id
             join public.service_days d on d.id = t.day_id join public.products p on p.id = i.product_id
             where d.bar_id = p_bar and d.business_date between pf and pt and t.status in ('cashed', 'paid') group by p.id)
  select (select coalesce(jsonb_agg(jsonb_build_object('nom', name, 'qte', q, 'montant', m) order by m desc), '[]'::jsonb) from (select * from w order by m desc limit 5) a),
         (select coalesce(jsonb_agg(jsonb_build_object('nom', name, 'qte', q, 'qte_prec', qp, 'evol_pct', gb_private.pct(q, qp)) order by gb_private.pct(q, qp)), '[]'::jsonb)
            from (select p.name, coalesce(w.q, 0) q, w2.q qp from w2 join public.products p on p.id = w2.id left join w on w.id = w2.id
                  where w2.q >= 6 and coalesce(w.q, 0) < w2.q * 0.8 order by gb_private.pct(coalesce(w.q, 0), w2.q) limit 3) b)
    into top, baisse;

  select coalesce(jsonb_agg(jsonb_build_object('nom', p.name, 'stock', (ra.i->>'stock')::int, 'chez_serveuses', round((ra.i->>'en_main')::numeric)::int,
           'jours_restants', floor((ra.i->>'jours')::numeric)::int, 'conseil_qte', (ra.i->>'conseil')::int, 'rupture', (ra.i->>'dispo')::numeric <= 0)
           order by (ra.i->>'dispo')::numeric <= 0 desc, (ra.i->>'jours')::numeric nulls last), '[]'::jsonb)
    into cmd
  from (select e.value as i from jsonb_array_elements(gb_private.reappro(p_bar, 7)->'items') e
        where (e.value->>'conseil')::int > 0 or (e.value->>'dispo')::numeric <= 0
        order by (e.value->>'dispo')::numeric <= 0 desc, (e.value->>'jours')::numeric nulls last limit 8) ra
  join public.products p on p.id = (ra.i->>'id')::uuid;

  select coalesce(jsonb_agg(z order by (z->>'ventes')::int desc), '[]'::jsonb) into srv from (
    select jsonb_build_object('nom', st.name,
      'ventes', coalesce(sum(t.total) filter (where t.status in ('cashed', 'paid')), 0),
      'tickets', count(*) filter (where t.status in ('cashed', 'paid')),
      'retards', count(*) filter (where t.pay_method = 'cash' and t.paid_at - t.cashed_at > interval '45 minutes'),
      'corrections', coalesce(sum(t.corrections), 0),
      'annulations', count(*) filter (where t.status = 'cancelled'),
      'ecart', coalesce((select sum(r.diff) from public.remittances r join public.service_days d2 on d2.id = r.day_id
                          where r.waitress_id = st.id and d2.business_date between p_from and p_to and r.ticket_count > 0), 0),
      'ecarts_negatifs', (select count(*) from public.remittances r join public.service_days d2 on d2.id = r.day_id
                          where r.waitress_id = st.id and d2.business_date between p_from and p_to and r.ticket_count > 0 and r.diff < 0)) z
    from public.staff st join public.tickets t on t.waitress_id = st.id join public.service_days d on d.id = t.day_id
    where st.bar_id = p_bar and d.business_date between p_from and p_to and st.role = 'serveuse'
    group by st.id, st.name) q;

  select jsonb_build_object(
      'ecart_versements', coalesce((select sum(r.diff) from public.remittances r join public.service_days d on d.id = r.day_id where d.bar_id = p_bar and d.business_date between p_from and p_to and r.ticket_count > 0), 0),
      'ecart_clotures', coalesce(sum(d.counted_cash - d.expected_cash) filter (where d.status = 'closed'), 0),
      'journees', count(*), 'journees_cloturees', count(*) filter (where d.status = 'closed'))
    into caisse from public.service_days d where d.bar_id = p_bar and d.business_date between p_from and p_to;

  select jsonb_build_object('total', coalesce(sum(e.amount), 0), 'n', count(*),
      'principales', coalesce((select jsonb_agg(jsonb_build_object('libelle', l, 'montant', m) order by m desc) from
        (select coalesce(nullif(e2.label, ''), e2.category) l, sum(e2.amount)::int m from public.expenses e2 where e2.bar_id = p_bar and e2.day between p_from and p_to group by 1 order by 2 desc limit 3) y), '[]'::jsonb))
    into dep from public.expenses e where e.bar_id = p_bar and e.day between p_from and p_to;

  select case when count(*) = 0 then null else jsonb_build_object('bons', count(*),
      'pertes_n', count(*) filter (where k.status in ('perte', 'personnel')),
      'pertes_valeur', coalesce(sum(k.qty * coalesce(p.cost, 0)) filter (where k.status in ('perte', 'personnel')), 0),
      'attente_moy_min', round(avg(extract(epoch from (k.ready_at - k.created_at)) / 60) filter (where k.ready_at is not null))::int) end
    into cui from public.kitchen_orders k join public.products p on p.id = k.product_id
    join public.tickets t on t.id = k.ticket_id join public.service_days d on d.id = t.day_id
   where k.bar_id = p_bar and d.business_date between p_from and p_to;

  select jsonb_build_object(
      'encours', coalesce(sum(case when m.kind = 'remboursement' then -m.amount else m.amount end), 0),
      'nouvelles_dettes', coalesce(sum(m.amount) filter (where m.kind <> 'remboursement' and d.business_date between p_from and p_to), 0),
      'remboursements', coalesce(sum(m.amount) filter (where m.kind = 'remboursement' and d.business_date between p_from and p_to), 0))
    into ard from public.credit_moves m left join public.service_days d on d.id = m.day_id where m.bar_id = p_bar;
  if (ard->>'encours')::int = 0 and (ard->>'nouvelles_dettes')::int = 0 then ard := null; end if;

  select case when count(*) = 0 then null else jsonb_build_object('entrees', coalesce(sum(e.qty), 0), 'montant', coalesce(sum(e.total), 0)) end
    into lng from public.door_entries e join public.service_days d on d.id = e.day_id where d.bar_id = p_bar and d.business_date between p_from and p_to;

  if gb_private.pct(tot, tot_p) <= -15 then
    al := al || jsonb_build_object('niveau', 'orange', 'texte', format('Ventes en baisse de %s %% par rapport à la semaine précédente (%s contre %s).', -gb_private.pct(tot, tot_p), gb_private.fcfa(tot), gb_private.fcfa(tot_p)));
  end if;
  for x in select e.value as j from jsonb_array_elements(srv) e loop
    if (x.j->>'ecarts_negatifs')::int >= 2 then
      al := al || jsonb_build_object('niveau', 'rouge', 'texte', format('Écarts de versement répétés pour %s : %s fois cette semaine, %s au total.', x.j->>'nom', x.j->>'ecarts_negatifs', gb_private.fcfa((x.j->>'ecart')::int)));
    end if;
    if (x.j->>'retards')::int >= 3 then
      al := al || jsonb_build_object('niveau', 'orange', 'texte', format('%s a versé en retard %s fois (plus de 45 minutes après l''encaissement).', x.j->>'nom', x.j->>'retards'));
    end if;
    if (x.j->>'annulations')::int >= 3 then
      al := al || jsonb_build_object('niveau', 'orange', 'texte', format('%s : %s tickets annulés cette semaine.', x.j->>'nom', x.j->>'annulations'));
    end if;
  end loop;
  for x in select e.value as j from jsonb_array_elements(cmd) e where (e.value->>'rupture')::boolean loop
    al := al || jsonb_build_object('niveau', 'rouge', 'texte', format('Rupture de stock : %s.', x.j->>'nom'));
  end loop;
  if (caisse->>'ecart_clotures')::int < 0 then
    al := al || jsonb_build_object('niveau', 'rouge', 'texte', format('Il manque %s dans la caisse sur l''ensemble des clôtures de la semaine.', gb_private.fcfa(-(caisse->>'ecart_clotures')::int)));
  end if;
  if cui is not null and (cui->>'pertes_valeur')::int > 0 then
    al := al || jsonb_build_object('niveau', 'orange', 'texte', format('Pertes en cuisine : %s plat(s), %s au prix de revient.', cui->>'pertes_n', gb_private.fcfa((cui->>'pertes_valeur')::int)));
  end if;

  return jsonb_build_object(
    'bar', (select name from public.bars where id = p_bar),
    'periode', jsonb_build_object('du', p_from, 'au', p_to, 'jours', ndays, 'prec_du', pf, 'prec_au', pt, 'complete', ndays = 7),
    'ventes', v, 'jours', jours, 'meilleur_jour', best, 'jour_plus_faible', worst,
    'top_produits', top, 'en_baisse', baisse, 'a_commander', cmd, 'serveuses', srv, 'caisse', caisse,
    'depenses', dep, 'cuisine', cui, 'ardoise', ard, 'lounge', lng, 'alertes', al);
end $function$
;

-- public.gb_accounting(p_month text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_accounting(p_month text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; m0 date; m1 date; y0 date; b public.bars; r jsonb;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_pdg(c.srole); perform gb_private.need_tier(c.bid, 2, 'La comptabilité');
  m0 := to_date(coalesce(p_month, to_char(gb_private.biz_date(), 'YYYY-MM')) || '-01', 'YYYY-MM-DD');
  m1 := (m0 + interval '1 month')::date; y0 := date_trunc('year', m0)::date;
  select * into b from public.bars where id = c.bid;
  with sold as (
    select t.* , d.business_date from public.tickets t join public.service_days d on d.id = t.day_id
    where t.bar_id = c.bid and t.status in ('cashed','paid') and d.business_date >= m0 and d.business_date < m1),
  items as (
    select i.qty, i.unit_price, p.name, p.category, p.cost from public.ticket_items i join sold s on s.id = i.ticket_id join public.products p on p.id = i.product_id),
  moves as (
    select sm.*, p.name, p.cost as pcost from public.stock_moves sm join public.products p on p.id = sm.product_id
    where sm.bar_id = c.bid and (sm.created_at at time zone 'Africa/Douala')::date >= m0 and (sm.created_at at time zone 'Africa/Douala')::date < m1),
  ex as (select * from public.expenses where bar_id = c.bid and day >= m0 and day < m1)
  select jsonb_build_object(
    'month', to_char(m0, 'YYYY-MM'),
    'bar', jsonb_build_object('name', b.name, 'city', b.city, 'legal_name', b.legal_name, 'niu', b.niu),
    'ca', coalesce((select sum(total) from sold), 0),
    'ca_cash', coalesce((select sum(total) from sold where pay_method = 'cash'), 0),
    'ca_momo', coalesce((select sum(total) from sold where pay_method = 'momo'), 0),
    'tickets', (select count(*) from sold),
    'jours', (select count(distinct business_date) from sold),
    'cogs', coalesce((select sum(qty * cost) from items), 0),
    'sans_prix_achat', coalesce((select jsonb_agg(distinct name) from items where cost = 0), '[]'::jsonb),
    'by_day', coalesce((select jsonb_agg(x order by x.day) from (select business_date as day, sum(total) as total, count(*) as tickets,
        sum(total) filter (where pay_method = 'cash') as cash, sum(total) filter (where pay_method = 'momo') as momo from sold group by 1) x), '[]'::jsonb),
    'by_category', coalesce((select jsonb_agg(x order by x.total desc) from (select category, sum(qty) as qty, sum(qty * unit_price) as total, sum(qty * cost) as cost from items group by 1) x), '[]'::jsonb),
    'by_product', coalesce((select jsonb_agg(x order by x.total desc) from (select name, sum(qty) as qty, sum(qty * unit_price) as total, sum(qty * cost) as cost from items group by 1) x), '[]'::jsonb),
    'achats', coalesce((select sum(qty * coalesce(unit_cost, pcost)) from moves where kind = 'appro'), 0),
    'achats_detail', coalesce((select jsonb_agg(jsonb_build_object('day', (created_at at time zone 'Africa/Douala')::date, 'produit', name, 'qty', qty, 'unit_cost', coalesce(unit_cost, pcost), 'total', qty * coalesce(unit_cost, pcost)) order by created_at) from moves where kind = 'appro'), '[]'::jsonb),
    'pertes', coalesce((select sum(-qty * pcost) from moves where kind = 'inventaire' and qty < 0), 0),
    'charges', coalesce((select sum(amount) from ex), 0),
    'charges_by_category', coalesce((select jsonb_agg(x order by x.total desc) from (select category, sum(amount) as total from ex group by 1) x), '[]'::jsonb),
    'depenses', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'day', day, 'category', category, 'label', label, 'amount', amount, 'method', method) order by day, created_at) from ex), '[]'::jsonb),
    'bons_emis', coalesce((select sum(amount) from public.vouchers where bar_id = c.bid and (issued_at at time zone 'Africa/Douala')::date >= m0 and (issued_at at time zone 'Africa/Douala')::date < m1), 0),
    'bons_en_cours', coalesce((select sum(amount) from public.vouchers where bar_id = c.bid and status = 'active'), 0),
    'ca_annee', coalesce((select sum(t.total) from public.tickets t join public.service_days d on d.id = t.day_id
        where t.bar_id = c.bid and t.status in ('cashed','paid') and d.business_date >= y0 and d.business_date < m1), 0)
  ) into r;
  return r;
end $function$
;

-- public.gb_admin_add_staff(p_caller uuid, p_user uuid, p_name text, p_role text, p_pin text) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_add_staff(p_caller uuid, p_user uuid, p_name text, p_role text, p_pin text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c public.staff; s uuid; blk text;
begin
  select * into c from public.staff where user_id = p_caller and active and role in ('pdg','directeur');
  if not found then raise exception 'Seuls le directeur et le PDG ajoutent des membres.'; end if;
  blk := gb_private.bar_block(c.bar_id); if blk is not null then raise exception '%', blk; end if;
  perform gb_private.check_pin_format(p_pin);
  if nullif(trim(p_name), '') is null then raise exception 'Indiquez un nom.'; end if;
  if p_role not in ('directeur','caisse','serveuse','cuisine') then raise exception 'Rôle inconnu.'; end if;
  if p_role = 'directeur' and c.role <> 'pdg' then raise exception 'Seul le PDG peut ajouter un directeur.'; end if;
  perform gb_private.check_staff_limit(c.bar_id, p_role);
  insert into public.staff(bar_id, user_id, name, role) values (c.bar_id, p_user, trim(p_name), p_role) returning id into s;
  insert into gb_private.staff_pins(staff_id, pin_hash) values (s, extensions.crypt(p_pin, extensions.gen_salt('bf')));
  perform gb_private.log(c.bar_id, c.id, 'membre_ajoute', jsonb_build_object('membre', trim(p_name), 'role', p_role));
  return s;
exception when unique_violation then raise exception 'Ce nom est déjà utilisé dans l''équipe.';
end $function$
;

-- public.gb_admin_ai_health(p_status text, p_detail text) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_ai_health(p_status text, p_detail text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare old text; bad constant text[] := array['credit', 'cle', 'absente'];
begin
  if p_status not in ('ok', 'credit', 'cle', 'absente', 'surcharge', 'erreur') then raise exception 'Statut IA inconnu.'; end if;
  select status into old from gb_private.ai_health where id = 1 for update;
  update gb_private.ai_health set status = p_status, detail = left(p_detail, 300), checked_at = now(),
    changed_at = case when old is distinct from p_status then now() else changed_at end,
    last_ok_at = case when p_status = 'ok' then now() else last_ok_at end where id = 1;
  if old is distinct from p_status then
    if p_status = any(bad) then
      perform gb_private.push_admins(case p_status when 'credit' then 'Crédit IA épuisé' when 'cle' then 'Clé IA refusée' else 'Clé IA absente' end,
        'Assistant, bilans, bons en photo et WhatsApp passent sur leurs textes automatiques. ' || case p_status when 'credit' then 'Rechargez le crédit dans la Claude Console.' else 'Vérifiez ANTHROPIC_API_KEY dans les secrets Supabase.' end,
        '/console#apercu', 'ia');
    elsif p_status = 'ok' and old = any(bad) then
      perform gb_private.push_admins('IA de GesCo rétablie', 'Assistant, bilans, bons en photo et WhatsApp répondent de nouveau.', '/console#apercu', 'ia');
    end if;
  end if;
end $function$
;

-- public.gb_admin_assist_context(p_user uuid) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_assist_context(p_user uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.staff; b public.bars;
begin
  select * into s from public.staff where user_id = p_user and active; if not found then return null; end if;
  select * into b from public.bars where id = s.bar_id;
  return jsonb_build_object('staff_id', s.id, 'bar_id', b.id, 'nom', s.name, 'role', s.role, 'bar', b.name, 'code_bar', b.code, 'ville', b.city,
    'formule', b.plan, 'fin_formule', b.plan_until, 'activation_provisoire_jusqu_au', case when b.plan_trial_until > now() then b.plan_trial_until end, 'formule_provisoire', b.trial_plan,
    'suspendu', b.suspended, 'blocage', gb_private.bar_block(b.id),
    'paiement_en_verification', (select jsonb_build_object('formule', x.plan, 'mois', x.months, 'montant', x.amount, 'envoye_le', x.created_at) from public.subscriptions x where x.bar_id = b.id and x.status = 'en_attente' limit 1),
    'dernier_paiement_refuse', (select jsonb_build_object('le', x.decided_at, 'note', x.admin_note) from public.subscriptions x where x.bar_id = b.id and x.status = 'refusee' order by x.decided_at desc limit 1),
    'equipe', (select jsonb_object_agg(role, n) from (select role, count(*) n from public.staff where bar_id = b.id and active group by role) z),
    'qr_paiement_configure', b.om_code is not null or b.mtn_code is not null, 'paiement_par_numero_active', b.push_enabled,
    'journee_ouverte', exists (select 1 from public.service_days d where d.bar_id = b.id and d.status = 'open'));
end $function$
;

-- public.gb_admin_assist_quota(p_key text, p_max integer) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_assist_quota(p_key text, p_max integer)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v int;
begin
  insert into gb_private.assist_usage(key, day, n) values (p_key, current_date, 1) on conflict (key, day) do update set n = gb_private.assist_usage.n + 1 returning n into v;
  return v <= p_max;
end $function$
;

-- public.gb_admin_bar_pdg(p_code text) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_bar_pdg(p_code text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select jsonb_build_object('bar_id', b.id, 'nom', b.name, 'staff_id', s.id)
  from public.bars b join public.staff s on s.bar_id = b.id and s.role = 'pdg' and s.active
  where b.code = upper(trim(p_code))
$function$
;

-- public.gb_admin_bl_done(p_id uuid, p_status text, p_result jsonb, p_photo text, p_model text, p_error text) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_bl_done(p_id uuid, p_status text, p_result jsonb, p_photo text, p_model text, p_error text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if p_status not in ('lu', 'echec') then raise exception 'Statut invalide.'; end if;
  update public.delivery_scans set status = p_status, result = p_result, photo = coalesce(p_photo, photo), model = p_model, error = left(p_error, 500),
    supplier = coalesce(left(p_result->>'fournisseur', 80), supplier), doc_ref = coalesce(left(p_result->>'numero', 80), doc_ref)
  where id = p_id and status = 'en_cours';
end $function$
;

-- public.gb_admin_caller(p_user uuid) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_caller(p_user uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select jsonb_build_object('staff_id', s.id, 'bar_id', s.bar_id, 'role', s.role)
  from public.staff s where s.user_id = p_user and s.active
$function$
;

-- public.gb_admin_check_pin(p_code text, p_staff uuid, p_pin text) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_check_pin(p_code text, p_staff uuid, p_pin text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.staff; pp gb_private.staff_pins; left_tries int;
begin
  select st.* into s from public.staff st join public.bars b on b.id = st.bar_id
  where st.id = p_staff and b.code = upper(trim(p_code)) and st.active;
  if not found then return jsonb_build_object('ok', false, 'error', 'Membre introuvable pour ce bar.'); end if;
  select * into pp from gb_private.staff_pins where staff_id = s.id for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'Aucun PIN défini. Demandez à la caisse.'); end if;
  if pp.locked_until is not null and pp.locked_until > now() then
    return jsonb_build_object('ok', false, 'error',
      format('Trop d''essais. Réessayez dans %s min.', ceil(extract(epoch from (pp.locked_until - now())) / 60)::int));
  end if;
  if pp.pin_hash = extensions.crypt(coalesce(p_pin, ''), pp.pin_hash) then
    update gb_private.staff_pins set failed_attempts = 0, locked_until = null where staff_id = s.id;
    return jsonb_build_object('ok', true, 'user_id', s.user_id);
  end if;
  if pp.failed_attempts + 1 >= 5 then
    update gb_private.staff_pins set failed_attempts = 0, locked_until = now() + interval '5 minutes' where staff_id = s.id;
    perform gb_private.log(s.bar_id, s.id, 'pin_bloque', '{}'::jsonb);
    return jsonb_build_object('ok', false, 'error', 'Trop d''essais. Compte bloqué 5 minutes.');
  end if;
  update gb_private.staff_pins set failed_attempts = failed_attempts + 1 where staff_id = s.id;
  left_tries := 4 - pp.failed_attempts;
  return jsonb_build_object('ok', false, 'error', format('PIN incorrect. %s essai(s) restant(s).', left_tries));
end $function$
;

-- public.gb_admin_claim_setup(p_code text, p_user uuid, p_email text) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_claim_setup(p_code text, p_user uuid, p_email text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s gb_private.platform_setup;
begin
  select * into s from gb_private.platform_setup where id = 1 for update;
  if not found or s.used_at is not null then raise exception 'Le code d''installation a déjà été utilisé.'; end if;
  if s.code_hash <> extensions.crypt(upper(trim(p_code)), s.code_hash) then raise exception 'Code d''installation incorrect.'; end if;
  insert into gb_private.platform_admins(user_id, email) values (p_user, lower(p_email)) on conflict do nothing;
  update gb_private.platform_setup set used_at = now() where id = 1;
end $function$
;

-- public.gb_admin_create_bar(p_user uuid, p_bar_name text, p_city text, p_owner_name text, p_pin text) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_create_bar(p_user uuid, p_bar_name text, p_city text, p_owner_name text, p_pin text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare b uuid; s uuid; k text; td int;
begin
  perform gb_private.check_pin_format(p_pin);
  if nullif(trim(p_bar_name), '') is null then raise exception 'Indiquez le nom du bar.'; end if;
  if nullif(trim(p_owner_name), '') is null then raise exception 'Indiquez votre nom.'; end if;
  loop
    k := gb_private.rand_code(6);
    exit when not exists (select 1 from public.bars where code = k);
  end loop;
  select trial_days into td from public.platform_config where id = 1;
  insert into public.bars(name, code, city, owner_user, plan, plan_until)
  values (trim(p_bar_name), k, nullif(trim(p_city), ''), p_user, case when td is null then 'beta' else 'essai' end, case when td is null then null else gb_private.biz_date() + td end) returning id into b;
  insert into public.staff(bar_id, user_id, name, role) values (b, p_user, trim(p_owner_name), 'pdg') returning id into s;
  insert into gb_private.staff_pins(staff_id, pin_hash) values (s, extensions.crypt(p_pin, extensions.gen_salt('bf')));
  perform gb_private.seed_products(b);
  perform gb_private.log(b, s, 'bar_cree', jsonb_build_object('nom', trim(p_bar_name), 'essai_jours', td));
  return jsonb_build_object('bar_id', b, 'code', k, 'staff_id', s);
end $function$
;

-- public.gb_admin_group_link(p_user uuid, p_bar uuid) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_group_link(p_user uuid, p_bar uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare me record;
begin
  select * into me from gb_private.group_caller(p_user) as (sid uuid, sname text, bid uuid, bname text, gid uuid);
  perform gb_private.need_tier(me.bid, 2, 'La vue plusieurs établissements');
  return gb_private.group_attach(p_user, p_bar);
end $function$
;

-- public.gb_admin_group_new_bar(p_user uuid, p_new_user uuid, p_name text, p_city text, p_pin text) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_group_new_bar(p_user uuid, p_new_user uuid, p_name text, p_city text, p_pin text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare me record; r jsonb; mail text;
begin
  select * into me from gb_private.group_caller(p_user) as (sid uuid, sname text, bid uuid, bname text, gid uuid); perform gb_private.need_tier(me.bid, 2, 'La vue plusieurs établissements');
  if me.gid is not null and (select count(*) from public.bars where group_id = me.gid) >= 10 then
    raise exception 'Un groupe compte au plus 10 établissements. Contactez BISMO Agency.';
  end if;
  r := public.gb_admin_create_bar(p_new_user, p_name, p_city, me.sname, p_pin);
  select gb_private.real_mail(u.email) into mail from auth.users u where u.id = p_user;
  update public.bars set owner_user = p_user,
    opts = case when mail is null then opts else opts || jsonb_build_object('billing_email', mail) end
  where id = (r->>'bar_id')::uuid;
  perform gb_private.group_attach(p_user, (r->>'bar_id')::uuid);
  return r;
end $function$
;

-- public.gb_admin_group_target(p_user uuid, p_bar uuid) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_group_target(p_user uuid, p_bar uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare me record; t public.bars; u uuid; tsid uuid;
begin
  select * into me from gb_private.group_caller(p_user) as (sid uuid, sname text, bid uuid, bname text, gid uuid); perform gb_private.need_tier(me.bid, 2, 'La vue plusieurs établissements');
  select * into t from public.bars where id = p_bar;
  if not found or me.gid is null or t.group_id is distinct from me.gid then raise exception 'Cet établissement ne fait pas partie de votre groupe.'; end if;
  if t.id = me.bid then raise exception 'Vous êtes déjà dans cet établissement.'; end if;
  select s.user_id, s.id into u, tsid from public.staff s where s.bar_id = t.id and s.role = 'pdg' and s.active and s.user_id is not null;
  if u is null then raise exception 'Cet établissement n''a pas de compte PDG actif.'; end if;
  perform gb_private.log(t.id, tsid, 'entree_par_groupe', jsonb_build_object('depuis', me.bname));
  return jsonb_build_object('user_id', u, 'nom', t.name);
end $function$
;

-- public.gb_admin_invoice_claim(p_id uuid) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_invoice_claim(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare i public.invoices;
begin
  update public.invoices set locked_at = now(), attempts = attempts + 1
  where id = p_id and (locked_at is null or locked_at < now() - interval '5 minutes') and (pdf_path is null or email_status <> 'envoye')
  returning * into i;
  if not found then return null; end if;
  return to_jsonb(i);
end $function$
;

-- public.gb_admin_invoice_done(p_id uuid, p_pdf text, p_status text, p_error text) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_invoice_done(p_id uuid, p_pdf text, p_status text, p_error text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare i public.invoices; first_pdf boolean; who uuid[];
begin
  select * into i from public.invoices where id = p_id;
  if not found then return; end if;
  first_pdf := i.pdf_path is null and p_pdf is not null;
  update public.invoices set pdf_path = coalesce(p_pdf, pdf_path), email_status = p_status, email_error = left(p_error, 500),
    email_at = case when p_status = 'envoye' then now() else email_at end, locked_at = null where id = p_id;
  if first_pdf and i.bar_id is not null then
    select array_agg(distinct x) into who from (
      select st.id x from public.staff st where st.bar_id = i.bar_id and st.role = 'pdg' and st.active
      union select s.requested_by from public.subscriptions s where s.id = i.subscription_id and s.requested_by is not null) t;
    perform gb_private.push(i.bar_id, who, i.title || ' disponible' || case when i.is_test then ' (test)' else '' end,
      format('%s · %s, %s mois · %s. Touchez pour l''ouvrir.', i.number, i.plan_label, i.months, gb_private.fcfa(i.amount)),
      './?tab=abo', 'recu-' || i.number);
  end if;
end $function$
;

-- public.gb_admin_momo_get(p_user uuid, p_req uuid) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_momo_get(p_user uuid, p_req uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.staff; r public.momo_requests; k text;
begin
  select * into s from public.staff where user_id = p_user and active; if not found then raise exception 'Session invalide.'; end if;
  select * into r from public.momo_requests where id = p_req and bar_id = s.bar_id; if not found then raise exception 'Demande introuvable.'; end if;
  select public_key into k from gb_private.pay_keys where bar_id = s.bar_id;
  return jsonb_build_object('status', r.status, 'ref', r.provider_ref, 'key', k, 'ticket', r.ticket_id, 'created', r.created_at, 'kind', r.operator, 'amount', r.amount);
end $function$
;

-- public.gb_admin_momo_link_set(p_req uuid, p_ref text, p_url text) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_momo_link_set(p_req uuid, p_ref text, p_url text)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  update public.momo_requests set provider_ref = p_ref, pay_url = p_url, updated_at = now() where id = p_req $function$
;

-- public.gb_admin_momo_link_start(p_user uuid, p_ticket uuid) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_momo_link_start(p_user uuid, p_ticket uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.staff; t public.tickets; k text; b public.bars; r public.momo_requests; rid uuid;
begin
  select * into s from public.staff where user_id = p_user and active; if not found then raise exception 'Session invalide.'; end if; perform gb_private.need_tier(s.bar_id, 2, 'Le paiement Mobile Money automatique');
  select * into t from public.tickets where id = p_ticket and bar_id = s.bar_id for update; if not found then raise exception 'Ticket introuvable.'; end if;
  if t.waitress_id <> s.id then raise exception 'Ce ticket appartient à une autre serveuse.'; end if;
  if t.status <> 'sent' then raise exception 'Ce ticket n''est plus à encaisser.'; end if;
  if t.cancel_requested then raise exception 'Une annulation est en attente sur ce ticket.'; end if;
  if t.total <= 0 then raise exception 'Le ticket est vide.'; end if;
  select public_key into k from gb_private.pay_keys where bar_id = s.bar_id;
  if k is null then raise exception 'Le paiement automatique n''est pas activé par le PDG.'; end if;
  select * into r from public.momo_requests where ticket_id = t.id and operator = 'lien' and status = 'en_cours' and amount = t.total and pay_url is not null and created_at > now() - interval '15 minutes' order by created_at desc limit 1;
  if found then return jsonb_build_object('id', r.id, 'url', r.pay_url, 'reuse', true); end if;
  update public.momo_requests set status = 'echoue', message = 'Remplacée', updated_at = now() where ticket_id = t.id and operator = 'lien' and status = 'en_cours';
  insert into public.momo_requests(bar_id, ticket_id, staff_id, phone, operator, amount) values (s.bar_id, t.id, s.id, null, 'lien', t.total) returning id into rid;
  select * into b from public.bars where id = s.bar_id;
  return jsonb_build_object('id', rid, 'amount', t.total, 'key', k, 'label', b.name || ' · ticket N°' || coalesce(t.number::text, ''), 'client', t.client_label);
end $function$
;

-- public.gb_admin_momo_start(p_user uuid, p_ticket uuid, p_phone text, p_operator text) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_momo_start(p_user uuid, p_ticket uuid, p_phone text, p_operator text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.staff; t public.tickets; k text; b public.bars; rid uuid; ph text;
begin
  select * into s from public.staff where user_id = p_user and active;
  if not found then raise exception 'Session invalide.'; end if; perform gb_private.need_tier(s.bar_id, 2, 'Le paiement par numéro');
  select * into t from public.tickets where id = p_ticket and bar_id = s.bar_id for update;
  if not found then raise exception 'Ticket introuvable.'; end if;
  if t.waitress_id <> s.id then raise exception 'Ce ticket appartient à une autre serveuse.'; end if;
  if t.status <> 'sent' then raise exception 'Envoyez d''abord la commande à la caisse.'; end if;
  if t.cancel_requested then raise exception 'Une annulation est en attente sur ce ticket.'; end if;
  if t.total <= 0 then raise exception 'Le ticket est vide.'; end if;
  if p_operator not in ('orange', 'mtn') then raise exception 'Opérateur inconnu.'; end if;
  ph := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g'); if length(ph) = 12 and left(ph, 3) = '237' then ph := right(ph, 9); end if;
  if ph !~ '^6[0-9]{8}$' then raise exception 'Numéro camerounais invalide (9 chiffres commençant par 6).'; end if;
  select public_key into k from gb_private.pay_keys where bar_id = s.bar_id;
  if k is null then raise exception 'Le paiement par numéro n''est pas encore activé par le PDG.'; end if;
  if exists (select 1 from public.momo_requests where ticket_id = t.id and status = 'en_cours' and created_at > now() - interval '3 minutes') then
    raise exception 'Une demande est déjà en attente sur le téléphone du client.'; end if;
  insert into public.momo_requests(bar_id, ticket_id, staff_id, phone, operator, amount) values (s.bar_id, t.id, s.id, ph, p_operator, t.total) returning id into rid;
  select * into b from public.bars where id = s.bar_id;
  return jsonb_build_object('id', rid, 'amount', t.total, 'phone', '+237' || ph, 'key', k, 'label', b.name || ' · ticket N°' || coalesce(t.number::text, ''), 'client', t.client_label);
end $function$
;

-- public.gb_admin_momo_update(p_req uuid, p_status text, p_ref text, p_msg text) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_momo_update(p_req uuid, p_status text, p_ref text, p_msg text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r public.momo_requests; t public.tickets;
begin
  select * into r from public.momo_requests where id = p_req for update; if not found then return; end if;
  if r.status <> 'en_cours' then return; end if;
  update public.momo_requests set status = p_status, provider_ref = coalesce(p_ref, provider_ref), message = p_msg, updated_at = now() where id = p_req;
  if p_status = 'reussi' then
    update public.tickets set status = 'paid', pay_method = 'momo', received = total, change_due = 0, change_status = 'none',
      cashed_at = coalesce(cashed_at, now()), paid_at = now(), updated_at = now()
    where id = r.ticket_id and status in ('sent', 'cashed') returning * into t;
    if t.id is not null then perform gb_private.log(r.bar_id, r.staff_id, 'momo_auto', jsonb_build_object('ticket', t.number, 'client', t.client_label, 'total', t.total, 'operateur', r.operator)); end if;
  end if;
end $function$
;

-- public.gb_admin_push_admins() · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_push_admins()
 RETURNS jsonb
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(jsonb_agg(jsonb_build_object('endpoint', endpoint, 'p256dh', p256dh, 'auth', auth)), '[]') from gb_private.admin_push $function$
;

-- public.gb_admin_push_admins_done(p_ok text[], p_gone text[]) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_push_admins_done(p_ok text[], p_gone text[])
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  update gb_private.admin_push set last_ok = now() where endpoint = any(p_ok);
  delete from gb_private.admin_push where endpoint = any(p_gone); $function$
;

-- public.gb_admin_push_config() · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_push_config()
 RETURNS jsonb
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select jsonb_build_object('pub', vapid_public, 'priv', vapid_private, 'hook', hook_secret) from gb_private.push_config where id = 1 $function$
;

-- public.gb_admin_push_set_vapid(p_pub text, p_priv text) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_push_set_vapid(p_pub text, p_priv text)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ update gb_private.push_config set vapid_public = p_pub, vapid_private = p_priv where id = 1 and vapid_public is null $function$
;

-- public.gb_admin_report_claim(p_id uuid) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_report_claim(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r public.weekly_reports; b public.bars; mails text[]; pdg text;
begin
  update public.weekly_reports set locked_at = now(), attempts = attempts + 1
   where id = p_id and status = 'en_attente' and (locked_at is null or locked_at < now() - interval '5 minutes')
  returning * into r;
  if not found then return null; end if;
  select * into b from public.bars where id = r.bar_id;
  select st.name, array_remove(array[gb_private.real_mail(u.email), nullif(lower(trim(b.opts->>'billing_email')), '')], null)
    into pdg, mails
  from public.staff st left join auth.users u on u.id = st.user_id where st.bar_id = b.id and st.role = 'pdg' and st.active order by st.created_at limit 1;
  return jsonb_build_object('id', r.id, 'bar_id', r.bar_id, 'week_start', r.week_start, 'week_end', r.week_end, 'stats', r.stats,
    'pdg', pdg, 'email_to', coalesce(to_jsonb(array(select distinct x from unnest(mails) x)), '[]'::jsonb), 'partiel', r.week_end - r.week_start < 6);
end $function$
;

-- public.gb_admin_report_done(p_id uuid, p_summary jsonb, p_source text, p_model text, p_error text) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_report_done(p_id uuid, p_summary jsonb, p_source text, p_model text, p_error text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r public.weekly_reports; who uuid[];
begin
  update public.weekly_reports set summary = coalesce(p_summary, summary), source = coalesce(p_source, source), model = p_model,
    status = case when p_summary is not null then 'pret' else 'echec' end, error = left(p_error, 500), locked_at = null,
    ready_at = case when p_summary is not null then now() end
  where id = p_id returning * into r;
  if not found or p_summary is null then return; end if;
  select array_agg(st.id) into who from public.staff st where st.bar_id = r.bar_id and st.role in ('pdg', 'directeur') and st.active;
  perform gb_private.push(r.bar_id, who,
    case when r.week_end - r.week_start < 6 then 'Bilan de la semaine en cours prêt' else 'Votre bilan de la semaine est prêt' end,
    coalesce(left(p_summary->>'resume', 140), 'Touchez pour le lire.'), './?tab=bilan', 'bilan-' || r.week_start);
  begin
    perform gb_private.wa_enqueue(r.bar_id, 'gesco_bilan',
      jsonb_build_array((select name from public.bars where id = r.bar_id),
        gb_private.wa_param(coalesce(p_summary->>'resume', 'Le détail est dans GesCo.'), 600)),
      'bilan-' || r.bar_id || '-' || r.week_start || '-' || r.week_end);
  exception when others then null;
  end;
end $function$
;

-- public.gb_admin_setup_open() · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_setup_open()
 RETURNS boolean
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (select 1 from gb_private.platform_setup where id = 1 and used_at is null) $function$
;

-- public.gb_admin_staff_list(p_code text) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_staff_list(p_code text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select jsonb_build_object('bar', b.name, 'staff', coalesce((
      select jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'role', s.role) order by s.role desc, s.name)
      from public.staff s where s.bar_id = b.id and s.active and s.user_id is not null), '[]'::jsonb))
  from public.bars b where b.code = upper(trim(p_code))
$function$
;

-- public.gb_admin_sub_get(p_user uuid, p_id uuid) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_sub_get(p_user uuid, p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare x public.subscriptions; ok boolean;
begin
  select * into x from public.subscriptions where id = p_id; if not found then raise exception 'Paiement introuvable.'; end if;
  ok := exists (select 1 from public.staff where user_id = p_user and active and bar_id = x.bar_id and role in ('pdg', 'directeur'))
     or exists (select 1 from gb_private.platform_admins where user_id = p_user);
  if not ok then raise exception 'Accès refusé.'; end if;
  return jsonb_build_object('id', x.id, 'status', x.status, 'channel', x.channel, 'ref', x.provider_ref, 'created', x.created_at, 'plan', x.plan, 'months', x.months, 'amount', x.amount);
end $function$
;

-- public.gb_admin_sub_push_done(p_id uuid, p_ok boolean, p_ref text, p_msg text) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_sub_push_done(p_id uuid, p_ok boolean, p_ref text, p_msg text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare x public.subscriptions; b public.bars;
begin
  select * into x from public.subscriptions where id = p_id for update;
  if not found or x.status <> 'en_attente' or x.channel <> 'notchpay' then return coalesce(x.status, 'introuvable'); end if;
  if p_ok then
    update public.subscriptions set status = 'validee', decided_at = now(), reference = coalesce(nullif(p_ref, ''), reference),
      admin_note = case when x.is_test then 'TEST : ' else '' end || 'Payé par Mobile Money (Notch Pay), validé automatiquement' where id = p_id;
    select * into b from public.bars where id = x.bar_id for update;
    update public.bars set plan = x.plan, plan_trial_until = null, trial_plan = null,
      plan_until = (greatest(coalesce(b.plan_until, current_date), current_date) + make_interval(months => x.months))::date,
      sub_test_price = case when x.is_test then null else sub_test_price end where id = x.bar_id;
    insert into public.platform_log(admin_id, action, bar_id, data) values (null, 'paiement_auto', x.bar_id, jsonb_build_object('montant', x.amount, 'formule', x.plan, 'mois', x.months, 'reference', p_ref, 'test', x.is_test));
    return 'validee';
  end if;
  update public.subscriptions set status = 'echouee', decided_at = now(), admin_note = left(coalesce(p_msg, 'Paiement non abouti'), 300) where id = p_id;
  return 'echouee';
end $function$
;

-- public.gb_admin_sub_push_ref(p_id uuid, p_ref text) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_sub_push_ref(p_id uuid, p_ref text)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  update public.subscriptions set provider_ref = p_ref where id = p_id $function$
;

-- public.gb_admin_sub_push_start(p_user uuid, p_plan text, p_months integer, p_method text, p_phone text) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_sub_push_start(p_user uuid, p_plan text, p_months integer, p_method text, p_phone text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.staff; b public.bars; price int; total int; ph text; v_id uuid; tst boolean;
begin
  select * into s from public.staff where user_id = p_user and active;
  if not found or s.role <> 'pdg' then raise exception 'Seul le PDG paie l''abonnement du bar.'; end if;
  select * into b from public.bars where id = s.bar_id;
  if b.suspended then raise exception 'Ce bar est suspendu par BISMO Agency. Contactez BISMO Agency.'; end if;
  price := case when p_plan in ('bar', 'resto', 'lounge') then gb_private.plan_price(p_plan) end;
  if price is null then raise exception 'Formule inconnue.'; end if;
  if p_months not in (1, 3, 6, 12) then raise exception 'Durée invalide.'; end if;
  if p_method not in ('orange', 'mtn') then raise exception 'Choisissez Orange Money ou MTN MoMo.'; end if;
  ph := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g'); if length(ph) = 12 and left(ph, 3) = '237' then ph := right(ph, 9); end if;
  if ph !~ '^6[0-9]{8}$' then raise exception 'Numéro camerounais invalide (9 chiffres commençant par 6).'; end if;
  update public.subscriptions set status = 'echouee', decided_at = now(), admin_note = 'Délai dépassé sans confirmation'
    where bar_id = b.id and status = 'en_attente' and channel = 'notchpay' and created_at < now() - interval '15 minutes';
  if exists (select 1 from public.subscriptions where bar_id = b.id and status = 'en_attente') then raise exception 'Un paiement est déjà en cours : validez la demande sur le téléphone ou attendez quelques minutes.'; end if;
  tst := b.sub_test_price is not null;
  if tst then p_months := 1; total := b.sub_test_price; else total := price * case when p_months = 12 then 10 else p_months end; end if;
  insert into public.subscriptions(bar_id, plan, months, amount, method, reference, pay_ref, requested_by, channel, payer_phone, is_test)
  values (b.id, p_plan, p_months, total, p_method, 'Mobile Money (en cours)', 'GB-' || b.code, s.id, 'notchpay', ph, tst) returning id into v_id;
  perform gb_private.log(b.id, s.id, 'abonnement_paiement_direct', jsonb_build_object('formule', p_plan, 'mois', p_months, 'montant', total, 'test', tst));
  return jsonb_build_object('id', v_id, 'amount', total, 'phone', '+237' || ph, 'bar', b.name, 'code', b.code,
    'label', case when tst then 'TEST ' else '' end || 'Abonnement GesCo Bar ' || p_plan || ' ' || p_months || ' mois - ' || b.name || ' (' || b.code || ')');
end $function$
;

-- public.gb_admin_sub_validate(p_id uuid, p_ok boolean) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_sub_validate(p_id uuid, p_ok boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.subscriptions; b public.bars;
begin
  select * into s from public.subscriptions where id = p_id for update; if not found or s.status <> 'en_attente' then raise exception 'Demande introuvable ou déjà traitée.'; end if;
  update public.subscriptions set status = case when p_ok then 'validee' else 'refusee' end, decided_at = now() where id = p_id;
  select * into b from public.bars where id = s.bar_id;
  if p_ok then
    update public.bars set plan = s.plan, plan_trial_until = null, trial_plan = null,
      plan_until = (greatest(coalesce(b.plan_until, current_date), current_date) + make_interval(months => s.months))::date where id = s.bar_id;
  else update public.bars set plan_trial_until = null, trial_plan = null where id = s.bar_id; end if;
end $function$
;

-- public.gb_admin_wa_claim(p_limit integer) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_wa_claim(p_limit integer DEFAULT 20)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r jsonb;
begin
  with c as (
    select id from public.wa_outbox where status = 'en_attente' and attempts < 3 and created_at > now() - interval '2 days'
    order by created_at limit least(greatest(p_limit, 1), 50) for update skip locked),
  u as (update public.wa_outbox o set attempts = o.attempts + 1 from c where o.id = c.id returning o.id, o.phone, o.template, o.params)
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'phone', phone, 'template', template, 'params', params)), '[]'::jsonb) into r from u;
  return r;
end $function$
;

-- public.gb_admin_wa_echo(p_phone text, p_wa_id text, p_body text) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_wa_echo(p_phone text, p_wa_id text, p_body text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare ph text := gb_private.wa_phone(p_phone);
begin
  if ph is null then return; end if;
  insert into public.wa_messages(phone, direction, body, wa_id) values (ph, 'echo', left(p_body, 4000), p_wa_id) on conflict (wa_id) do nothing;
  insert into public.wa_contacts(phone, paused_until) values (ph, now() + interval '12 hours')
    on conflict (phone) do update set paused_until = now() + interval '12 hours';
end $function$
;

-- public.gb_admin_wa_history(p_phone text, p_n integer) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_wa_history(p_phone text, p_n integer DEFAULT 12)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(jsonb_agg(jsonb_build_object('d', direction, 't', body) order by id), '[]'::jsonb)
  from (select * from public.wa_messages where phone = gb_private.wa_phone(p_phone) and body is not null order by id desc limit least(p_n, 30)) m
$function$
;

-- public.gb_admin_wa_inbound(p_phone text, p_name text, p_wa_id text, p_kind text, p_body text) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_wa_inbound(p_phone text, p_name text, p_wa_id text, p_kind text, p_body text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare ph text := gb_private.wa_phone(p_phone); n int; k text; lc public.wa_link_codes; s public.staff; b public.bars; ct public.wa_contacts; res jsonb := '{}'::jsonb; who jsonb;
begin
  if ph is null then return jsonb_build_object('ignore', true); end if;
  insert into public.wa_messages(phone, direction, kind, body, wa_id) values (ph, 'in', coalesce(p_kind, 'text'), left(p_body, 4000), p_wa_id)
    on conflict (wa_id) do nothing;
  get diagnostics n = row_count;
  if n = 0 then return jsonb_build_object('doublon', true); end if;
  insert into public.wa_contacts(phone, name, last_in_at) values (ph, left(p_name, 80), now())
    on conflict (phone) do update set name = coalesce(excluded.name, public.wa_contacts.name), last_in_at = now()
    returning * into ct;
  k := substring(coalesce(p_body, '') from '(?i)^\s*gesco\s*[-:]?\s*([0-9]{6})\s*$');
  if k is not null then
    select * into lc from public.wa_link_codes where code = k;
    select st.* into s from public.staff st where st.id = lc.staff_id and st.active and st.role in ('pdg', 'directeur');
    if lc.code is null or lc.expires_at < now() or s.id is null then
      res := jsonb_build_object('liaison', 'invalide');
    else
      select * into b from public.bars where id = s.bar_id;
      delete from public.wa_links where phone = ph or staff_id = s.id;
      insert into public.wa_links(phone, staff_id, bar_id) values (ph, s.id, s.bar_id);
      delete from public.wa_link_codes where staff_id = s.id;
      perform gb_private.log(s.bar_id, s.id, 'whatsapp_relie', jsonb_build_object('numero', '+' || left(ph, 3) || ' ••• ' || right(ph, 4)));
      res := jsonb_build_object('liaison', 'ok', 'nom', s.name, 'bar', b.name);
    end if;
  end if;
  who := gb_private.wa_who(ph);
  update public.wa_messages set bar_id = (who->>'bar_id')::uuid where wa_id = p_wa_id and who is not null;
  return res || jsonb_build_object('qui', who, 'contact', jsonb_build_object('nom', ct.name, 'pause', ct.paused_until > now(), 'prospect', ct.lead));
end $function$
;

-- public.gb_admin_wa_lead(p_phone text, p_lead jsonb) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_wa_lead(p_phone text, p_lead jsonb)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  update public.wa_contacts set lead = coalesce(lead, '{}'::jsonb) || p_lead, lead_at = now() where phone = gb_private.wa_phone(p_phone)
$function$
;

-- public.gb_admin_wa_out(p_phone text, p_body text, p_wa_id text, p_pause boolean) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_wa_out(p_phone text, p_body text, p_wa_id text, p_pause boolean DEFAULT false)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare ph text := gb_private.wa_phone(p_phone);
begin
  insert into public.wa_messages(phone, direction, body, wa_id, bar_id) values (ph, 'out', left(p_body, 4000), p_wa_id, (gb_private.wa_who(ph)->>'bar_id')::uuid)
    on conflict (wa_id) do nothing;
  if p_pause then update public.wa_contacts set paused_until = now() + interval '12 hours' where phone = ph; end if;
end $function$
;

-- public.gb_admin_wa_sent(p_id uuid, p_ok boolean, p_error text, p_wa_id text) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_wa_sent(p_id uuid, p_ok boolean, p_error text, p_wa_id text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare o public.wa_outbox;
begin
  update public.wa_outbox set status = case when p_ok then 'envoye' when attempts >= 3 then 'echec' else 'en_attente' end,
    sent_at = case when p_ok then now() end, error = left(p_error, 500)
  where id = p_id returning * into o;
  if p_ok then
    insert into public.wa_messages(phone, direction, kind, body, wa_id, bar_id) values (o.phone, 'out', 'modele', o.template || ' ' || o.params::text, p_wa_id, o.bar_id)
      on conflict (wa_id) do nothing;
  end if;
end $function$
;

-- public.gb_admin_wa_snapshot(p_staff uuid) · exécutable par : service role uniquement
CREATE OR REPLACE FUNCTION public.gb_admin_wa_snapshot(p_staff uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.staff; b public.bars; td date := gb_private.biz_date(); dj uuid; r jsonb;
begin
  select * into s from public.staff where id = p_staff and active and role in ('pdg', 'directeur'); if not found then return null; end if;
  select * into b from public.bars where id = s.bar_id;
  select id into dj from public.service_days where bar_id = b.id and business_date = td order by opened_at desc limit 1;
  r := jsonb_build_object('date_du_jour', td, 'heure', to_char(now() at time zone 'Africa/Douala', 'HH24:MI'), 'personne', s.name, 'role', s.role,
    'bar', gb_private.bar_summary(b.id) - 'vigilance',
    'ventes_par_serveuse_aujourdhui', coalesce((select jsonb_agg(jsonb_build_object('nom', st.name, 'ventes', v.tot, 'tickets', v.n) order by v.tot desc)
       from (select t.waitress_id, sum(t.total) tot, count(*) n from public.tickets t where t.day_id = dj and t.status in ('cashed', 'paid') group by t.waitress_id) v
       join public.staff st on st.id = v.waitress_id), '[]'::jsonb),
    'produits_les_plus_vendus_aujourdhui', coalesce((select jsonb_agg(jsonb_build_object('nom', p.name, 'quantite', x.q) order by x.q desc)
       from (select ti.product_id, sum(ti.qty) q from public.ticket_items ti join public.tickets t on t.id = ti.ticket_id
             where t.day_id = dj and t.status in ('cashed', 'paid') group by ti.product_id order by 2 desc limit 5) x join public.products p on p.id = x.product_id), '[]'::jsonb),
    'a_commander', coalesce((select jsonb_agg(jsonb_build_object('nom', p.name, 'stock', (e.value->>'stock')::int, 'conseil_qte', (e.value->>'conseil')::int,
         'jours_restants', floor((e.value->>'jours')::numeric)::int, 'rupture', (e.value->>'dispo')::numeric <= 0)
         order by (e.value->>'dispo')::numeric <= 0 desc, (e.value->>'jours')::numeric nulls last)
       from jsonb_array_elements(gb_private.reappro(b.id, 7)->'items') e join public.products p on p.id = (e.value->>'id')::uuid
       where (e.value->>'conseil')::int > 0 or (e.value->>'dispo')::numeric <= 0), '[]'::jsonb),
    'controle_14_jours', gb_private.vigilance(b.id, td - 13, td),
    'dernier_bilan', (select jsonb_build_object('du', w.week_start, 'au', w.week_end, 'resume', w.summary->>'resume', 'actions', w.summary->'actions')
       from public.weekly_reports w where w.bar_id = b.id and w.status = 'pret' order by w.week_start desc limit 1));
  if s.role = 'pdg' and b.group_id is not null then
    r := r || jsonb_build_object('autres_etablissements', coalesce((select jsonb_agg(gb_private.bar_summary(o.id) - 'vigilance')
      from public.bars o where o.group_id = b.group_id and o.id <> b.id), '[]'::jsonb));
  end if;
  return r;
end $function$
;

-- public.gb_appro(p_product uuid, p_qty integer, p_unit_cost integer) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_appro(p_product uuid, p_qty integer, p_unit_cost integer DEFAULT NULL::integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; p public.products; uc int;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_stock(c.srole);
  if coalesce(p_qty, 0) <= 0 then raise exception 'La quantité doit être positive.'; end if;
  if p_unit_cost is not null and p_unit_cost < 0 then raise exception 'Prix d''achat invalide.'; end if;
  update public.products set stock = stock + p_qty, cost = coalesce(p_unit_cost, cost) where id = p_product and bar_id = c.bid returning * into p;
  if p.id is null then raise exception 'Produit introuvable.'; end if;
  uc := coalesce(p_unit_cost, p.cost);
  insert into public.stock_moves(bar_id, product_id, qty, kind, created_by, unit_cost) values (c.bid, p_product, p_qty, 'appro', c.sid, uc);
  perform gb_private.log(c.bid, c.sid, 'approvisionnement', jsonb_build_object('produit', p.name, 'quantite', p_qty, 'montant', p_qty * uc));
end $function$
;

-- public.gb_attendance_set(p_staff uuid, p_day date, p_status text, p_late integer, p_note text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_attendance_set(p_staff uuid, p_day date, p_status text, p_late integer, p_note text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; s public.staff;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_manager(c.srole);
  select * into s from public.staff where id = p_staff and bar_id = c.bid;
  if not found then raise exception 'Membre introuvable.'; end if;
  if p_status = 'aucun' then delete from public.attendance where staff_id = p_staff and day = p_day; return; end if;
  if p_status not in ('present','retard','absent','permission','repos') then raise exception 'Statut inconnu.'; end if;
  insert into public.attendance(bar_id, staff_id, day, status, late_minutes, note, recorded_by, arrived_at)
  values (c.bid, p_staff, p_day, p_status, case when p_status = 'retard' then greatest(coalesce(p_late, 0), 1) else 0 end,
          nullif(trim(coalesce(p_note, '')), ''), c.sid, case when p_status in ('present','retard') then now() end)
  on conflict (staff_id, day) do update set status = excluded.status, late_minutes = excluded.late_minutes,
    note = coalesce(excluded.note, public.attendance.note), recorded_by = excluded.recorded_by,
    arrived_at = coalesce(public.attendance.arrived_at, excluded.arrived_at), updated_at = now();
  perform gb_private.log(c.bid, c.sid, 'presence', jsonb_build_object('membre', s.name, 'date', p_day, 'statut', p_status, 'retard_min', p_late));
end $function$
;

-- public.gb_bar_identity(p_legal_name text, p_niu text, p_doc_path text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_bar_identity(p_legal_name text, p_niu text, p_doc_path text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; n text := upper(replace(coalesce(p_niu, ''), ' ', ''));
begin
  select * into c from gb_private.ctx(); perform gb_private.need_pdg(c.srole);
  if n <> '' and n !~ '^[PM][0-9]{12}[A-Z]$' then
    raise exception 'NIU invalide : 14 caractères, P ou M, 12 chiffres, puis une lettre (ex. M012345678901A).';
  end if;
  if p_doc_path is not null and p_doc_path not like c.bid::text || '/%' then raise exception 'Document invalide.'; end if;
  update public.bars set legal_name = nullif(trim(coalesce(p_legal_name, '')), ''), niu = nullif(n, ''),
    id_doc_path = coalesce(p_doc_path, id_doc_path),
    kyc_status = case when nullif(trim(coalesce(p_legal_name, '')), '') is not null and n <> '' then 'a_verifier' else kyc_status end
  where id = c.bid;
  perform gb_private.log(c.bid, c.sid, 'identite_bar', jsonb_build_object('raison_sociale', p_legal_name, 'niu', n, 'piece', p_doc_path is not null));
end $function$
;

-- public.gb_bar_logo(p_path text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_bar_logo(p_path text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record;
begin
  select * into c from gb_private.ctx();
  if c.srole <> 'pdg' then raise exception 'Seul le PDG change le logo.'; end if;
  if p_path is not null and p_path !~ ('^' || c.bid || '/logo-[0-9]+\.png$') then raise exception 'Fichier non valide.'; end if;
  update public.bars set logo_path = p_path where id = c.bid;
  perform gb_private.log(c.bid, c.sid, 'reglages_modifies', jsonb_build_object('logo', p_path is not null));
end $function$
;

-- public.gb_bar_opts(p_patch jsonb) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_bar_opts(p_patch jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; k text; v jsonb; o jsonb; x jsonb;
begin
  select * into c from gb_private.ctx();
  if c.srole <> 'pdg' then raise exception 'Seul le PDG modifie ces réglages.'; end if;
  if jsonb_typeof(coalesce(p_patch, '{}')) <> 'object' then raise exception 'Réglages invalides.'; end if;
  select opts into o from public.bars where id = c.bid;
  for k, v in select * from jsonb_each(p_patch) loop
    if k in ('remit_r1', 'remit_r2', 'remit_r3') then
      if jsonb_typeof(v) <> 'number' or (v::text)::int < 0 or (v::text)::int > 600 then raise exception 'Délai invalide (0 à 600 minutes).'; end if;
    elsif k = 'billing_email' then
      if jsonb_typeof(v) <> 'string' or ((v #>> '{}') <> '' and (v #>> '{}') !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$') or length(v #>> '{}') > 120 then raise exception 'Adresse e-mail de facturation invalide.'; end if;
    elsif k = 'phone' then
      if jsonb_typeof(v) <> 'string' or length(v #>> '{}') > 40 then raise exception 'Téléphone invalide.'; end if;
    elsif k in ('f_ardoise', 'f_vides', 'f_vip', 'f_porte', 'f_nuit', 'f_garde', 'f_print', 'f_mural', 'f_recettes') then
      if jsonb_typeof(v) <> 'boolean' then raise exception 'Option invalide.'; end if;
      if v = 'true'::jsonb then perform gb_private.need_tier(c.bid, gb_private.opt_tier(k), 'Cette fonction'); end if;
    elsif k = 'nuit_debut' then
      if jsonb_typeof(v) <> 'string' or (v #>> '{}') !~ '^([01]\d|2[0-3]):[0-5]\d$' then raise exception 'Heure invalide (ex. 22:00).'; end if;
    elsif k = 'porte_tarifs' then
      if jsonb_typeof(v) <> 'array' or jsonb_array_length(v) > 8 then raise exception 'Tarifs invalides (8 au maximum).'; end if;
      for x in select * from jsonb_array_elements(v) loop
        if jsonb_typeof(x->'l') <> 'string' or length(x->>'l') not between 1 and 40 or jsonb_typeof(x->'p') <> 'number' or (x->>'p')::int < 0 then raise exception 'Tarif invalide.'; end if;
      end loop;
    else raise exception 'Réglage inconnu : %', k; end if;
    o := o || jsonb_build_object(k, v);
  end loop;
  if coalesce((o->>'remit_r1')::int, 20) > 0 and ((o->>'remit_r2')::int between 1 and coalesce((o->>'remit_r1')::int, 20)
     or (o->>'remit_r3')::int between 1 and coalesce((o->>'remit_r2')::int, 45)) then
    raise exception 'Les délais doivent aller croissant (1er rappel, puis caisse, puis directeur).'; end if;
  update public.bars set opts = o where id = c.bid;
  perform gb_private.log(c.bid, c.sid, 'reglages_modifies', p_patch);
  return o;
end $function$
;

-- public.gb_bar_update(p_name text, p_city text, p_cash_cap integer, p_low_stock integer) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_bar_update(p_name text, p_city text, p_cash_cap integer, p_low_stock integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_pdg(c.srole);
  update public.bars set name = coalesce(nullif(trim(p_name), ''), name), city = coalesce(trim(p_city), city),
    cash_cap = coalesce(p_cash_cap, cash_cap), low_stock = coalesce(p_low_stock, low_stock) where id = c.bid;
  perform gb_private.log(c.bid, c.sid, 'reglages_modifies', jsonb_build_object('nom', p_name, 'plafond_especes', p_cash_cap, 'seuil_stock', p_low_stock));
end $function$
;

-- public.gb_bl_apply(p_scan uuid, p_supplier text, p_items jsonb) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_bl_apply(p_scan uuid, p_supplier text, p_items jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; sc public.delivery_scans; it jsonb; p public.products; q int; uc int; got jsonb := '[]'::jsonb; tot int := 0;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_stock(c.srole);
  select * into sc from public.delivery_scans where id = p_scan and bar_id = c.bid for update;
  if not found then raise exception 'Bon de livraison introuvable.'; end if;
  if sc.status = 'applique' then raise exception 'Ce bon de livraison est déjà ajouté au stock.'; end if;
  if sc.status <> 'lu' then raise exception 'Ce bon n''a pas pu être lu. Saisissez la livraison à la main.'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'Choisissez au moins un produit à ajouter.'; end if;
  if jsonb_array_length(p_items) > 80 then raise exception 'Trop de lignes.'; end if;
  for it in select * from jsonb_array_elements(p_items) loop
    q := coalesce((it->>'q')::int, 0); if q <= 0 then continue; end if; if q > 100000 then raise exception 'Quantité trop élevée.'; end if;
    uc := (it->>'c')::int; if uc is not null and (uc < 0 or uc > 10000000) then raise exception 'Prix d''achat invalide.'; end if;
    update public.products set stock = stock + q, cost = coalesce(nullif(uc, 0), cost)
      where id = (it->>'p')::uuid and bar_id = c.bid and parent_id is null returning * into p;
    if p.id is null then raise exception 'Produit introuvable.'; end if;
    uc := coalesce(nullif(uc, 0), p.cost, 0);
    insert into public.stock_moves(bar_id, product_id, qty, kind, created_by, unit_cost) values (c.bid, p.id, q, 'appro', c.sid, uc);
    got := got || jsonb_build_object('p', p.id, 'n', p.name, 'q', q, 'c', uc); tot := tot + q * uc;
  end loop;
  if jsonb_array_length(got) = 0 then raise exception 'Indiquez au moins une quantité.'; end if;
  update public.delivery_scans set status = 'applique', items = got, total = tot, applied_at = now(), applied_by = c.sid,
    supplier = coalesce(nullif(left(trim(p_supplier), 80), ''), supplier) where id = sc.id;
  perform gb_private.log(c.bid, c.sid, 'livraison_photo', jsonb_build_object('fournisseur', coalesce(nullif(trim(p_supplier), ''), sc.supplier),
    'numero', sc.doc_ref, 'produits', jsonb_array_length(got), 'montant', tot, 'scan', sc.id));
  return jsonb_build_object('produits', jsonb_array_length(got), 'montant', tot);
end $function$
;

-- public.gb_bl_link_po(p_scan uuid, p_po uuid) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_bl_link_po(p_scan uuid, p_po uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_stock(c.srole);
  update public.delivery_scans d set status = 'applique', po_id = po.id, items = po.items, total = po.total, applied_at = now(), applied_by = c.sid,
    supplier = coalesce(po.supplier, d.supplier)
  from public.purchase_orders po
  where d.id = p_scan and d.bar_id = c.bid and d.status = 'lu' and po.id = p_po and po.bar_id = c.bid and po.status = 'recu';
  if found then
    perform gb_private.log(c.bid, c.sid, 'bon_photo_joint', jsonb_build_object('numero', (select number from public.purchase_orders where id = p_po), 'scan', p_scan));
  end if;
end $function$
;

-- public.gb_bl_start() · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_bl_start()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; n int; sid uuid; b public.bars;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_stock(c.srole); perform gb_private.need_tier(c.bid, 2, 'Le bon de livraison en photo');
  select count(*) into n from public.delivery_scans where bar_id = c.bid and created_at > now() - interval '24 hours';
  if n >= 20 then raise exception 'Limite atteinte : 20 photos de bons par jour. Saisissez cette livraison à la main.'; end if;
  insert into public.delivery_scans(bar_id, created_by) values (c.bid, c.sid) returning id into sid;
  select * into b from public.bars where id = c.bid;
  return jsonb_build_object('id', sid, 'bar', c.bid, 'nom', b.name, 'produits', coalesce((
    select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'category', p.category, 'pack', p.pack, 'cost', p.cost) order by p.category, p.name)
    from public.products p where p.bar_id = c.bid and p.parent_id is null and p.unit <> 'plat' and not gb_private.is_dish(p.id)), '[]'::jsonb));
end $function$
;

-- public.gb_change_given(p_ticket uuid) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_change_given(p_ticket uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; t public.tickets;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_caisse(c.srole);
  if exists (select 1 from public.tickets where id = p_ticket and bar_id = c.bid and change_status = 'given') then return; end if;
  update public.tickets set change_status = 'given', updated_at = now()
  where id = p_ticket and bar_id = c.bid and change_status = 'pending' and status = 'paid' returning * into t;
  if t.id is null then raise exception 'Validez d''abord le versement de la serveuse.'; end if;
  perform gb_private.log(c.bid, c.sid, 'monnaie_remise', jsonb_build_object('ticket', t.number, 'client', t.client_label, 'montant', t.change_due));
end $function$
;

-- public.gb_clock_in() · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_clock_in()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; d date := gb_private.biz_date(); sh public.shifts; nowl timestamp := now() at time zone 'Africa/Douala';
  start_ts timestamp; late int := 0; st text := 'present'; a public.attendance;
begin
  select * into c from gb_private.ctx();
  select * into a from public.attendance where staff_id = c.sid and day = d;
  if found and a.arrived_at is not null then return jsonb_build_object('status', a.status, 'late', a.late_minutes, 'deja', true); end if;
  select * into sh from public.shifts where staff_id = c.sid and day = d and kind = 'travail';
  if found then
    start_ts := d + sh.start_time + case when sh.start_time < time '06:00' then interval '1 day' else interval '0' end;
    late := greatest(0, floor(extract(epoch from (nowl - start_ts)) / 60))::int;
    if late > 10 then st := 'retard'; else late := 0; end if;
  end if;
  insert into public.attendance(bar_id, staff_id, day, status, arrived_at, late_minutes, recorded_by)
  values (c.bid, c.sid, d, st, now(), late, c.sid)
  on conflict (staff_id, day) do update set status = excluded.status, arrived_at = excluded.arrived_at, late_minutes = excluded.late_minutes, updated_at = now();
  return jsonb_build_object('status', st, 'late', late, 'planifie', sh.id is not null);
end $function$
;

-- public.gb_clock_out() · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_clock_out()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; d date := gb_private.biz_date(); n_open int; n_cash int;
begin
  select * into c from gb_private.ctx();
  if c.srole = 'serveuse' then
    select count(*) filter (where status in ('draft', 'sent') and total > 0), count(*) filter (where status = 'cashed')
      into n_open, n_cash from public.tickets where waitress_id = c.sid and status in ('draft', 'sent', 'cashed');
    if n_open > 0 or n_cash > 0 then
      raise exception '%', 'Avant de partir : '
        || case when n_open > 0 then 'confiez vos ' || n_open || ' table(s) encore ouverte(s) à une autre serveuse' else '' end
        || case when n_cash > 0 then (case when n_open > 0 then ', puis ' else '' end) || 'versez l''argent de ' || n_cash || ' ticket(s) à la caisse' else '' end || '.';
    end if;
  end if;
  update public.attendance set left_at = now(), updated_at = now() where staff_id = c.sid and day = d and arrived_at is not null;
  if not found then raise exception 'Pointez d''abord votre arrivée.'; end if;
end $function$
;

-- public.gb_credit_client_save(p_id uuid, p_name text, p_phone text, p_limit integer, p_active boolean, p_note text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_credit_client_save(p_id uuid, p_name text, p_phone text, p_limit integer, p_active boolean DEFAULT true, p_note text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; nid uuid;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_manager(c.srole);
  perform gb_private.need_opt(c.bid, 'f_ardoise', 'L''ardoise');
  if length(trim(coalesce(p_name, ''))) < 2 then raise exception 'Indiquez le nom du client.'; end if;
  if p_limit is null or p_limit < 0 then raise exception 'Indiquez le plafond de l''ardoise.'; end if;
  if p_id is null then
    insert into public.credit_clients(bar_id, name, phone, credit_limit, active, note, created_by)
    values (c.bid, trim(p_name), nullif(trim(coalesce(p_phone, '')), ''), p_limit, coalesce(p_active, true), nullif(trim(coalesce(p_note, '')), ''), c.sid) returning id into nid;
  else
    update public.credit_clients set name = trim(p_name), phone = nullif(trim(coalesce(p_phone, '')), ''), credit_limit = p_limit, active = coalesce(p_active, true),
      note = nullif(trim(coalesce(p_note, '')), '') where id = p_id and bar_id = c.bid returning id into nid;
    if nid is null then raise exception 'Client introuvable.'; end if;
  end if;
  perform gb_private.log(c.bid, c.sid, 'ardoise_client', jsonb_build_object('client', trim(p_name), 'plafond', p_limit, 'actif', coalesce(p_active, true)));
  return nid;
end $function$
;

-- public.gb_credit_history(p_client uuid) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_credit_history(p_client uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record;
begin
  select * into c from gb_private.ctx();
  if c.srole not in ('caisse', 'pdg', 'directeur') then raise exception 'Action réservée à la caisse et à la direction.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'kind', m.kind, 'amount', m.amount, 'method', m.method, 'at', m.created_at, 'note', m.note,
      'ticket', (select number from public.tickets where id = m.ticket_id), 'label', (select client_label from public.tickets where id = m.ticket_id),
      'by', (select name from public.staff where id = m.created_by)) order by m.created_at desc)
    from public.credit_moves m where m.client_id = p_client and m.bar_id = c.bid), '[]'::jsonb);
end $function$
;

-- public.gb_credit_list() · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_credit_list()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record;
begin
  select * into c from gb_private.ctx();
  if c.srole not in ('caisse', 'pdg', 'directeur') then raise exception 'Action réservée à la caisse et à la direction.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', k.id, 'name', k.name, 'phone', k.phone, 'limit', k.credit_limit, 'active', k.active, 'note', k.note,
      'balance', gb_private.credit_balance(k.id), 'last', (select max(created_at) from public.credit_moves m where m.client_id = k.id),
      'last_debt', (select max(created_at) from public.credit_moves m where m.client_id = k.id and m.kind = 'dette'))
    order by gb_private.credit_balance(k.id) desc, k.name) from public.credit_clients k where k.bar_id = c.bid), '[]'::jsonb);
end $function$
;

-- public.gb_credit_repay(p_client uuid, p_amount integer, p_method text, p_note text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_credit_repay(p_client uuid, p_amount integer, p_method text DEFAULT 'cash'::text, p_note text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; k public.credit_clients; bal int; d uuid;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_caisse(c.srole);
  select * into k from public.credit_clients where id = p_client and bar_id = c.bid for update;
  if not found then raise exception 'Client introuvable.'; end if;
  if p_method not in ('cash', 'momo') then raise exception 'Mode de paiement inconnu.'; end if;
  bal := gb_private.credit_balance(k.id);
  if p_amount is null or p_amount <= 0 then raise exception 'Indiquez le montant remboursé.'; end if;
  if p_amount > bal then raise exception '% ne doit que %.', k.name, gb_private.fcfa(bal); end if;
  d := gb_private.current_day(c.bid, c.sid);
  insert into public.credit_moves(bar_id, client_id, kind, amount, method, day_id, created_by, note) values (c.bid, k.id, 'remboursement', p_amount, p_method, d, c.sid, nullif(trim(coalesce(p_note, '')), ''));
  if p_method = 'cash' then
    insert into public.remittances(bar_id, day_id, waitress_id, expected, received, ticket_count, created_by) values (c.bid, d, c.sid, p_amount, p_amount, 0, c.sid);
  end if;
  perform gb_private.log(c.bid, c.sid, 'ardoise_remboursee', jsonb_build_object('client', k.name, 'montant', p_amount, 'mode', p_method, 'reste', bal - p_amount));
  return jsonb_build_object('balance', bal - p_amount);
end $function$
;

-- public.gb_credit_validate(p_ticket uuid, p_ok boolean) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_credit_validate(p_ticket uuid, p_ok boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; t public.tickets; k public.credit_clients; bal int; d uuid;
begin
  select * into c from gb_private.ctx();
  if c.srole not in ('caisse', 'pdg', 'directeur') then raise exception 'Action réservée à la caisse et à la direction.'; end if;
  select * into t from public.tickets where id = p_ticket and bar_id = c.bid for update;
  if not found or t.status <> 'cashed' or t.pay_method <> 'credit' then raise exception 'Aucune ardoise en attente sur ce ticket.'; end if;
  select * into k from public.credit_clients where id = t.credit_client;
  if not coalesce(p_ok, false) then
    update public.tickets set status = 'sent', pay_method = null, credit_client = null, received = null, change_due = 0, cashed_at = null, updated_at = now() where id = p_ticket;
    perform gb_private.log(c.bid, c.sid, 'ardoise_refusee', jsonb_build_object('client', k.name, 'ticket', t.number, 'montant', t.total));
    return jsonb_build_object('ok', false);
  end if;
  bal := gb_private.credit_balance(k.id);
  if not k.active then raise exception 'L''ardoise de % est fermée.', k.name; end if;
  if bal + t.total > k.credit_limit and c.srole not in ('pdg', 'directeur') then
    raise exception 'Plafond dépassé : % doit déjà % pour un plafond de %. Seul le directeur ou le PDG peut valider.', k.name, gb_private.fcfa(bal), gb_private.fcfa(k.credit_limit); end if;
  d := gb_private.current_day(c.bid, c.sid);
  insert into public.credit_moves(bar_id, client_id, ticket_id, kind, amount, day_id, created_by) values (c.bid, k.id, t.id, 'dette', t.total, d, c.sid);
  update public.tickets set status = 'paid', paid_at = now(), updated_at = now() where id = p_ticket;
  perform gb_private.log(c.bid, c.sid, 'ardoise_validee', jsonb_build_object('client', k.name, 'ticket', t.number, 'montant', t.total, 'solde', bal + t.total));
  return jsonb_build_object('ok', true, 'balance', bal + t.total);
end $function$
;

-- public.gb_day_close(p_counted integer, p_force boolean) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_day_close(p_counted integer, p_force boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; d public.service_days; pending int; s jsonb; exp int; sales int; cash_in int; change_out int; momo int; vouch int; tir int; pl jsonb;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_caisse(c.srole);
  if p_counted is null or p_counted < 0 then raise exception 'Saisissez les espèces comptées dans la caisse.'; end if;
  select * into d from public.service_days where bar_id = c.bid and status = 'open' for update;
  if not found then raise exception 'Aucune journée de service ouverte.'; end if;
  select count(*) into pending from public.tickets where day_id = d.id and status in ('draft','sent','cashed');
  if pending > 0 and not coalesce(p_force, false) then
    raise exception 'Il reste % ticket(s) non soldé(s). Soldez-les ou forcez la clôture.', pending using errcode = 'P0002';
  end if;
  select coalesce(sum(total) filter (where status in ('cashed','paid')), 0),
         coalesce(sum(total) filter (where status = 'paid' and pay_method = 'momo'), 0),
         coalesce(sum(change_due) filter (where change_status = 'given'), 0),
         coalesce(sum(change_due) filter (where change_status = 'voucher'), 0)
    into sales, momo, change_out, vouch
  from public.tickets where day_id = d.id;
  select coalesce(sum(received), 0) into cash_in from public.remittances where day_id = d.id;
  tir := gb_private.tiroir_out(c.bid, d.opened_at);
  exp := cash_in - change_out - tir;
  select jsonb_build_object('montant', coalesce(sum(x.m), 0), 'qte', coalesce(sum(x.q), 0),
      'detail', coalesce(jsonb_agg(jsonb_build_object('plat', x.name, 'qte', x.q, 'prix', x.unit_price, 'montant', x.m) order by x.m desc), '[]'::jsonb))
    into pl
  from (select p.name, i.unit_price, sum(i.qty)::int q, sum(i.qty * i.unit_price)::int m
        from public.ticket_items i join public.tickets t on t.id = i.ticket_id join public.products p on p.id = i.product_id
        where t.day_id = d.id and t.status in ('cashed', 'paid') and (p.category = 'Cuisine' or p.unit in ('plat', 'portion'))
        group by p.name, i.unit_price) x;
  select jsonb_build_object(
    'ventes', sales, 'especes_versees', cash_in, 'monnaie_rendue', change_out, 'mobile_money', momo, 'bons_emis', vouch,
    'depenses_caisse', tir, 'plats', pl, 'boissons', sales - coalesce((pl->>'montant')::int, 0),
    'ardoise', coalesce((select sum(total) from public.tickets where day_id = d.id and status = 'paid' and pay_method = 'credit'), 0),
    'ardoise_remb', coalesce((select sum(amount) from public.credit_moves where bar_id = c.bid and kind = 'remboursement' and created_at >= d.opened_at), 0),
    'entrees', (select jsonb_build_object('n', coalesce(sum(qty), 0), 'montant', coalesce(sum(total), 0), 'especes', coalesce(sum(total) filter (where method = 'cash'), 0),
        'momo', coalesce(sum(total) filter (where method = 'momo'), 0)) from public.door_entries where day_id = d.id),
    'tickets', (select count(*) from public.tickets where day_id = d.id and status in ('cashed','paid')),
    'annules', (select count(*) from public.tickets where day_id = d.id and status = 'cancelled'),
    'non_soldes', pending,
    'services', coalesce((select jsonb_agg(jsonb_build_object('caisse', (select name from public.staff where id = h.from_staff),
        'relaye_par', (select name from public.staff where id = h.to_staff), 'heure', h.created_at, 'ventes', h.summary->'ventes',
        'compte', h.counted, 'ecart_service', h.summary->'ecart_service') order by h.created_at) from public.cash_handovers h where h.day_id = d.id), '[]'::jsonb),
    'cuisine_pertes', coalesce((select jsonb_agg(jsonb_build_object('plat', p.name, 'qte', k.qty, 'issue', k.status, 'valeur', k.qty * coalesce(p.cost, 0), 'note', k.note))
        from public.kitchen_orders k join public.products p on p.id = k.product_id where k.bar_id = c.bid and k.status in ('perte', 'personnel') and k.decided_at >= d.opened_at), '[]'::jsonb),
    'serveuses', coalesce((select jsonb_agg(jsonb_build_object(
        'nom', st.name,
        'ventes', coalesce((select sum(total) from public.tickets t where t.day_id = d.id and t.waitress_id = st.id and t.status in ('cashed','paid')), 0),
        'tickets', (select count(*) from public.tickets t where t.day_id = d.id and t.waitress_id = st.id and t.status in ('cashed','paid')),
        'corrections', coalesce((select sum(corrections) from public.tickets t where t.day_id = d.id and t.waitress_id = st.id), 0),
        'annules', (select count(*) from public.tickets t where t.day_id = d.id and t.waitress_id = st.id and t.status = 'cancelled'),
        'ecart_versements', coalesce((select sum(diff) from public.remittances r where r.day_id = d.id and r.waitress_id = st.id), 0),
        'bouteilles_en_main', coalesce((select sum(greatest(qty, 0)) from public.holdings h where h.waitress_id = st.id), 0)
      ) order by st.name) from public.staff st where st.bar_id = c.bid and st.role = 'serveuse'), '[]'::jsonb)
  ) into s;
  update public.service_days set status = 'closed', closed_at = now(), closed_by = c.sid, counted_cash = p_counted,
    expected_cash = exp, summary = s where id = d.id;
  perform gb_private.log(c.bid, c.sid, 'journee_cloturee', jsonb_build_object('date', d.business_date, 'ventes', sales, 'attendu', exp, 'compte', p_counted, 'ecart', p_counted - exp));
  return s || jsonb_build_object('attendu', exp, 'compte', p_counted, 'ecart', p_counted - exp, 'date', d.business_date);
end $function$
;

-- public.gb_door_cancel(p_id uuid) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_door_cancel(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; e public.door_entries;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_caisse(c.srole);
  select * into e from public.door_entries where id = p_id and bar_id = c.bid; if not found then raise exception 'Entrée introuvable.'; end if;
  if e.created_at < now() - interval '15 minutes' and c.srole <> 'pdg' then raise exception 'Après 15 minutes, seul le PDG peut annuler une entrée.'; end if;
  if exists (select 1 from public.service_days where id = e.day_id and status = 'closed') then raise exception 'La journée est clôturée.'; end if;
  delete from public.door_entries where id = e.id;
  if e.remittance_id is not null then delete from public.remittances where id = e.remittance_id; end if;
  perform gb_private.log(c.bid, c.sid, 'entree_annulee', jsonb_build_object('tarif', e.label, 'quantite', e.qty, 'montant', e.total));
end $function$
;

-- public.gb_door_sell(p_label text, p_price integer, p_qty integer, p_method text, p_id uuid) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_door_sell(p_label text, p_price integer, p_qty integer, p_method text DEFAULT 'cash'::text, p_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; d uuid; rid uuid; nid uuid; e public.door_entries;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_caisse(c.srole);
  perform gb_private.need_opt(c.bid, 'f_porte', 'Les entrées à la porte');
  if p_id is not null then
    select * into e from public.door_entries where id = p_id and bar_id = c.bid;
    if found then return jsonb_build_object('id', e.id, 'total', e.total, 'replay', true); end if;
  end if;
  if length(trim(coalesce(p_label, ''))) = 0 then raise exception 'Choisissez le tarif.'; end if;
  if p_qty is null or p_qty < 1 or p_qty > 500 then raise exception 'Nombre d''entrées invalide.'; end if;
  if p_price is null or p_price < 0 then raise exception 'Prix invalide.'; end if;
  if p_method not in ('cash', 'momo') then raise exception 'Mode de paiement inconnu.'; end if;
  d := gb_private.current_day(c.bid, c.sid);
  if p_method = 'cash' and p_price * p_qty > 0 then
    insert into public.remittances(bar_id, day_id, waitress_id, expected, received, ticket_count, created_by) values (c.bid, d, c.sid, p_price * p_qty, p_price * p_qty, 0, c.sid) returning id into rid;
  end if;
  insert into public.door_entries(id, bar_id, day_id, label, qty, unit_price, total, method, remittance_id, created_by)
  values (coalesce(p_id, gen_random_uuid()), c.bid, d, trim(p_label), p_qty, p_price, p_price * p_qty, p_method, rid, c.sid) returning id into nid;
  return jsonb_build_object('id', nid, 'total', p_price * p_qty);
end $function$
;

-- public.gb_dotation(p_waitress uuid, p_product uuid, p_qty integer) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_dotation(p_waitress uuid, p_product uuid, p_qty integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; p public.products; h int; w text;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_caisse(c.srole);
  if coalesce(p_qty, 0) = 0 then raise exception 'Indiquez une quantité.'; end if;
  select name into w from public.staff where id = p_waitress and bar_id = c.bid and active;
  if w is null then raise exception 'Serveuse introuvable.'; end if;
  select * into p from public.products where id = p_product and bar_id = c.bid for update;
  if not found then raise exception 'Produit introuvable.'; end if;
  select qty into h from public.holdings where waitress_id = p_waitress and product_id = p_product;
  h := coalesce(h, 0);
  if p_qty > 0 and p.stock < p_qty then raise exception 'Stock insuffisant : il reste % × %.', p.stock, p.name; end if;
  if p_qty < 0 and h < -p_qty then raise exception '% n''a que % × % en main.', w, greatest(h, 0), p.name; end if;
  update public.products set stock = stock - p_qty where id = p_product;
  insert into public.holdings(bar_id, waitress_id, product_id, qty) values (c.bid, p_waitress, p_product, p_qty)
  on conflict (waitress_id, product_id) do update set qty = public.holdings.qty + p_qty;
  insert into public.stock_moves(bar_id, product_id, waitress_id, qty, kind, created_by)
  values (c.bid, p_product, p_waitress, p_qty, case when p_qty > 0 then 'dotation' else 'reprise' end, c.sid);
end $function$
;

-- public.gb_expense_add(p_day date, p_category text, p_label text, p_amount integer, p_method text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_expense_add(p_day date, p_category text, p_label text, p_amount integer, p_method text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; nid uuid;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_pdg(c.srole); perform gb_private.need_tier(c.bid, 2, 'La comptabilité');
  if coalesce(p_amount, 0) <= 0 then raise exception 'Indiquez un montant.'; end if;
  if nullif(trim(p_category), '') is null then raise exception 'Choisissez une catégorie de dépense.'; end if;
  insert into public.expenses(bar_id, day, category, label, amount, method, created_by)
  values (c.bid, coalesce(p_day, gb_private.biz_date()), trim(p_category), nullif(trim(coalesce(p_label, '')), ''), p_amount, coalesce(p_method, 'cash'), c.sid)
  returning id into nid;
  perform gb_private.log(c.bid, c.sid, 'depense_ajoutee', jsonb_build_object('categorie', p_category, 'montant', p_amount));
  return nid;
end $function$
;

-- public.gb_expense_delete(p_id uuid) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_expense_delete(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; e public.expenses;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_pdg(c.srole); perform gb_private.need_tier(c.bid, 2, 'La comptabilité');
  delete from public.expenses where id = p_id and bar_id = c.bid returning * into e;
  if e.id is not null then perform gb_private.log(c.bid, c.sid, 'depense_supprimee', jsonb_build_object('categorie', e.category, 'montant', e.amount)); end if;
end $function$
;

-- public.gb_feedback_send(p_rating integer, p_topics text[], p_message text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_feedback_send(p_rating integer, p_topics text[], p_message text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; n int;
begin
  perform set_config('gb.allow_blocked', '1', true);
  select * into c from gb_private.ctx();
  perform set_config('gb.allow_blocked', '', true);
  if p_rating is null or p_rating not between 1 and 5 then raise exception 'Choisissez une note de 1 à 5 étoiles.'; end if;
  select count(*) into n from public.feedback where staff_id = c.sid and created_at > now() - interval '1 day';
  if n >= 5 then raise exception 'Merci ! Vous avez déjà envoyé plusieurs avis aujourd''hui.'; end if;
  insert into public.feedback(bar_id, staff_id, role, rating, topics, message)
  values (c.bid, c.sid, c.srole, p_rating, coalesce((select array_agg(t) from unnest(p_topics) t where t in ('simple','rapide','fiable','utile','manque','bug','lent','prix','autre')), '{}'), nullif(left(trim(coalesce(p_message, '')), 2000), ''));
end $function$
;

-- public.gb_fill_missing(p_waitress uuid) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_fill_missing(p_waitress uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; r record; n int; total int := 0;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_caisse(c.srole);
  for r in select h.product_id, h.qty, p.stock from public.holdings h join public.products p on p.id = h.product_id
           where h.waitress_id = p_waitress and h.bar_id = c.bid and h.qty < 0 loop
    n := least(-r.qty, r.stock);
    if n > 0 then perform public.gb_dotation(p_waitress, r.product_id, n); total := total + n; end if;
  end loop;
  return total;
end $function$
;

-- public.gb_group_overview() · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_group_overview()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; g public.bar_groups;
begin
  select * into c from gb_private.ctx();
  if c.srole <> 'pdg' then raise exception 'Réservé au PDG.'; end if; perform gb_private.need_tier(c.bid, 2, 'La vue plusieurs établissements');
  select bg.* into g from public.bar_groups bg join public.bars b on b.group_id = bg.id where b.id = c.bid;
  return jsonb_build_object('groupe', case when g.id is null then null else jsonb_build_object('id', g.id, 'nom', g.name) end, 'ici', c.bid,
    'bars', coalesce((select jsonb_agg(gb_private.bar_summary(b.id) order by b.id <> c.bid, b.name)
                      from public.bars b where b.id = c.bid or (g.id is not null and b.group_id = g.id)), '[]'::jsonb));
end $function$
;

-- public.gb_group_rename(p_name text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_group_rename(p_name text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; g uuid;
begin
  select * into c from gb_private.ctx();
  if c.srole <> 'pdg' then raise exception 'Réservé au PDG.'; end if; perform gb_private.need_tier(c.bid, 2, 'La vue plusieurs établissements');
  select group_id into g from public.bars where id = c.bid;
  if g is null then raise exception 'Vous n''avez pas encore de groupe.'; end if;
  if length(trim(coalesce(p_name, ''))) not between 1 and 60 then raise exception 'Nom du groupe : 1 à 60 caractères.'; end if;
  update public.bar_groups set name = trim(p_name) where id = g;
end $function$
;

-- public.gb_handover_confirm(p_id uuid) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_handover_confirm(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; h public.cash_handovers;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_caisse(c.srole);
  select * into h from public.cash_handovers where id = p_id and bar_id = c.bid and confirmed_at is null for update;
  if not found then raise exception 'Relève introuvable ou déjà confirmée.'; end if;
  if h.from_staff = c.sid and c.srole = 'caisse' then raise exception 'C''est la caissière qui prend le service qui confirme la relève.'; end if;
  update public.cash_handovers set to_staff = c.sid, confirmed_at = now() where id = p_id;
  perform gb_private.log(c.bid, c.sid, 'releve_confirmee', jsonb_build_object('fond_de_caisse', h.counted));
end $function$
;

-- public.gb_handover(p_counted integer, p_note text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_handover(p_counted integer, p_note text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; d public.service_days; t0 timestamptz; prev public.cash_handovers; sales int; momo int; cash_all int; change_all int; cash_in int; nt int; exp int; s jsonb; nid uuid; tir_all int; tir int;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_caisse(c.srole);
  if p_counted is null or p_counted < 0 then raise exception 'Saisissez les espèces comptées dans la caisse.'; end if;
  select * into d from public.service_days where bar_id = c.bid and status = 'open';
  if not found then raise exception 'Aucune journée de service ouverte.'; end if;
  if exists (select 1 from public.cash_handovers where day_id = d.id and confirmed_at is null) then
    raise exception 'Une relève attend déjà la confirmation de la caisse suivante.'; end if;
  select * into prev from public.cash_handovers where day_id = d.id order by created_at desc limit 1;
  t0 := coalesce(prev.created_at, d.opened_at);
  select coalesce(sum(total) filter (where status in ('cashed', 'paid') and coalesce(cashed_at, paid_at, updated_at) >= t0), 0),
         coalesce(sum(total) filter (where status = 'paid' and pay_method = 'momo' and coalesce(paid_at, updated_at) >= t0), 0),
         count(*) filter (where status in ('cashed', 'paid') and coalesce(cashed_at, paid_at, updated_at) >= t0),
         coalesce(sum(change_due) filter (where change_status = 'given'), 0)
    into sales, momo, nt, change_all from public.tickets where day_id = d.id;
  select coalesce(sum(received), 0), coalesce(sum(received) filter (where created_at >= t0), 0) into cash_all, cash_in from public.remittances where day_id = d.id;
  tir_all := gb_private.tiroir_out(c.bid, d.opened_at); tir := gb_private.tiroir_out(c.bid, t0);
  exp := cash_all - change_all - tir_all;
  s := jsonb_build_object('ventes', sales, 'tickets', nt, 'mobile_money', momo, 'especes_versees', cash_in, 'depenses_caisse', tir, 'attendu', exp, 'compte', p_counted,
    'ecart', p_counted - exp, 'ecart_service', (p_counted - exp) - coalesce(prev.diff, 0), 'debut', t0, 'fin', now(),
    'serveuses', coalesce((select jsonb_agg(jsonb_build_object('nom', st.name, 'ventes', x.v, 'tickets', x.n) order by st.name)
      from (select waitress_id, sum(total) v, count(*) n from public.tickets where day_id = d.id and status in ('cashed', 'paid') and coalesce(cashed_at, paid_at, updated_at) >= t0 group by 1) x
      join public.staff st on st.id = x.waitress_id), '[]'::jsonb));
  insert into public.cash_handovers(bar_id, day_id, from_staff, period_start, counted, expected, diff, summary, note)
  values (c.bid, d.id, c.sid, t0, p_counted, exp, p_counted - exp, s, nullif(trim(coalesce(p_note, '')), '')) returning id into nid;
  perform gb_private.log(c.bid, c.sid, 'releve_caisse', jsonb_build_object('ventes', sales, 'compte', p_counted, 'ecart_service', s->'ecart_service'));
  return s || jsonb_build_object('id', nid);
end $function$
;

-- public.gb_inventory(p_counts jsonb) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_inventory(p_counts jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; r record; p public.products; n int := 0; gaps jsonb := '[]'::jsonb; loss int := 0;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_stock(c.srole);
  for r in select (e->>'id')::uuid as id, (e->>'count')::int as cnt from jsonb_array_elements(coalesce(p_counts, '[]'::jsonb)) e loop
    if r.cnt is null or r.cnt < 0 then continue; end if;
    select * into p from public.products where id = r.id and bar_id = c.bid for update;
    if not found or r.cnt = p.stock then continue; end if;
    update public.products set stock = r.cnt where id = p.id;
    insert into public.stock_moves(bar_id, product_id, qty, kind, created_by) values (c.bid, p.id, r.cnt - p.stock, 'inventaire', c.sid);
    gaps := gaps || jsonb_build_object('produit', p.name, 'attendu', p.stock, 'compte', r.cnt, 'ecart', r.cnt - p.stock);
    if r.cnt < p.stock then loss := loss + (p.stock - r.cnt) * p.price; end if;
    n := n + 1;
  end loop;
  perform gb_private.log(c.bid, c.sid, 'inventaire', jsonb_build_object('ecarts', n, 'manquant_valeur', loss));
  return jsonb_build_object('ecarts', n, 'details', gaps, 'manquant_valeur', loss);
end $function$
;

-- public.gb_keep_add(p_client text, p_phone text, p_product uuid, p_level text, p_tag text, p_note text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_keep_add(p_client text, p_phone text, p_product uuid, p_level text, p_tag text DEFAULT NULL::text, p_note text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; nid uuid;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_caisse(c.srole);
  perform gb_private.need_opt(c.bid, 'f_garde', 'Les bouteilles gardées');
  if not exists (select 1 from public.products where id = p_product and bar_id = c.bid) then raise exception 'Produit introuvable.'; end if;
  insert into public.kept_bottles(bar_id, client, phone, product_id, level, tag, note, created_by)
  values (c.bid, trim(p_client), nullif(trim(coalesce(p_phone, '')), ''), p_product, coalesce(p_level, '1/2'), nullif(trim(coalesce(p_tag, '')), ''), nullif(trim(coalesce(p_note, '')), ''), c.sid) returning id into nid;
  perform gb_private.log(c.bid, c.sid, 'bouteille_gardee', jsonb_build_object('client', trim(p_client), 'produit', (select name from public.products where id = p_product), 'niveau', p_level));
  return nid;
end $function$
;

-- public.gb_keep_close(p_id uuid, p_status text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_keep_close(p_id uuid, p_status text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; k public.kept_bottles;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_caisse(c.srole);
  if p_status not in ('rendue', 'retiree') then raise exception 'Statut inconnu.'; end if;
  update public.kept_bottles set status = p_status, closed_by = c.sid, closed_at = now() where id = p_id and bar_id = c.bid and status = 'gardee' returning * into k;
  if k.id is null then raise exception 'Bouteille introuvable ou déjà rendue.'; end if;
  perform gb_private.log(c.bid, c.sid, 'bouteille_' || p_status, jsonb_build_object('client', k.client, 'produit', (select name from public.products where id = k.product_id)));
end $function$
;

-- public.gb_kitchen_decide(p_id uuid, p_choice text, p_note text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_kitchen_decide(p_id uuid, p_choice text, p_note text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; o public.kitchen_orders; p public.products;
begin
  select * into c from gb_private.ctx();
  if c.srole <> 'cuisine' then raise exception 'C''est la cuisine qui décide du sort d''un plat annulé.'; end if;
  select * into o from public.kitchen_orders where id = p_id and bar_id = c.bid for update;
  if not found then raise exception 'Bon cuisine introuvable.'; end if;
  if o.status = p_choice and o.decided_at is not null then return; end if;
  if o.status not in ('a_decider', 'revente') then raise exception 'Ce plat n''attend pas de décision.'; end if;
  if p_choice not in ('revente', 'personnel', 'perte') then raise exception 'Choix inconnu.'; end if;
  select * into p from public.products where id = o.product_id;
  update public.kitchen_orders set status = p_choice, decided_at = now(), decided_by = c.sid,
    note = coalesce(nullif(trim(coalesce(p_note, '')), ''), note) where id = p_id;
  perform gb_private.log(c.bid, c.sid, 'plat_' || p_choice, jsonb_build_object('plat', p.name, 'qte', o.qty, 'bon', o.bon, 'valeur', o.qty * coalesce(p.cost, 0), 'motif', p_note));
end $function$
;

-- public.gb_kitchen_reuse(p_order uuid, p_kept uuid) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_kitchen_reuse(p_order uuid, p_kept uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; o public.kitchen_orders; k public.kitchen_orders; n int; pname text;
begin
  select * into c from gb_private.ctx();
  if c.srole <> 'cuisine' then raise exception 'Seule la cuisine sert un plat gardé.'; end if;
  select * into o from public.kitchen_orders where id = p_order and bar_id = c.bid for update;
  if not found then raise exception 'Bon cuisine introuvable.'; end if;
  if o.status not in ('attente', 'prep') then raise exception 'Ce bon n''attend plus de préparation.'; end if;
  select * into k from public.kitchen_orders where id = p_kept and bar_id = c.bid and status = 'revente' and product_id = o.product_id
    and decided_at > now() - interval '6 hours' for update;
  if not found then raise exception 'Plat gardé introuvable ou gardé depuis plus de 6 h.'; end if;
  n := least(o.qty, k.qty);
  perform gb_private.kitchen_release(o.id, n, c.sid);
  if n = k.qty then update public.kitchen_orders set status = 'reutilise' where id = k.id;
  else update public.kitchen_orders set qty = qty - n where id = k.id; end if;
  if n = o.qty then
    update public.kitchen_orders set status = 'pret', started_at = coalesce(started_at, now()), ready_at = now(), cook_id = c.sid,
      note = 'Plat gardé (bon ' || k.bon || ')' where id = o.id;
  else
    update public.kitchen_orders set qty = qty - n where id = o.id;
    insert into public.kitchen_orders(bar_id, ticket_id, product_id, waitress_id, label, ticket_no, bon, qty, status, started_at, ready_at, cook_id, note)
    values (o.bar_id, o.ticket_id, o.product_id, o.waitress_id, o.label, o.ticket_no, o.bon, n, 'pret', now(), now(), c.sid, 'Plat gardé (bon ' || k.bon || ')');
  end if;
  select name into pname from public.products where id = o.product_id;
  perform gb_private.log(c.bid, c.sid, 'plat_revendu', jsonb_build_object('plat', pname, 'qte', n, 'bon_garde', k.bon, 'bon', o.bon));
end $function$
;

-- public.gb_kitchen_stats(p_days integer) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_kitchen_stats(p_days integer DEFAULT 7)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; n int := least(greatest(coalesce(p_days, 7), 1), 31); d1 date := gb_private.biz_date();
begin
  select * into c from gb_private.ctx();
  if c.srole not in ('cuisine', 'pdg', 'directeur') then raise exception 'Réservé à la cuisine et à la direction.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('jour', g.d,
      'sortis', coalesce((select sum(k.qty) from public.kitchen_orders k join public.tickets t on t.id = k.ticket_id join public.service_days s on s.id = t.day_id
         where k.bar_id = c.bid and s.business_date = g.d and k.status in ('pret', 'servi')), 0),
      'pertes', coalesce((select sum(k.qty) from public.kitchen_orders k join public.tickets t on t.id = k.ticket_id join public.service_days s on s.id = t.day_id
         where k.bar_id = c.bid and s.business_date = g.d and k.status in ('perte', 'personnel')), 0),
      'vendus', coalesce((select sum(i.qty) from public.ticket_items i join public.tickets t on t.id = i.ticket_id join public.service_days s on s.id = t.day_id join public.products p on p.id = i.product_id
         where t.bar_id = c.bid and s.business_date = g.d and t.status in ('cashed', 'paid') and (p.category = 'Cuisine' or p.unit in ('plat', 'portion'))), 0),
      'montant', coalesce((select sum(i.qty * i.unit_price) from public.ticket_items i join public.tickets t on t.id = i.ticket_id join public.service_days s on s.id = t.day_id join public.products p on p.id = i.product_id
         where t.bar_id = c.bid and s.business_date = g.d and t.status in ('cashed', 'paid') and (p.category = 'Cuisine' or p.unit in ('plat', 'portion'))), 0),
      'courses', coalesce((select sum(e.amount) from public.expenses e where e.bar_id = c.bid and e.category = 'Courses du marché' and e.day = g.d), 0)) order by g.d desc)
    from (select (d1 - x)::date d from generate_series(0, n - 1) x) g), '[]'::jsonb);
end $function$
;

-- public.gb_kitchen_step(p_id uuid, p_status text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_kitchen_step(p_id uuid, p_status text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; o public.kitchen_orders;
begin
  select * into c from gb_private.ctx();
  select * into o from public.kitchen_orders where id = p_id and bar_id = c.bid for update;
  if not found then raise exception 'Bon cuisine introuvable.'; end if;
  if o.status = p_status and p_status in ('prep', 'pret', 'servi', 'attente') then return; end if;
  if o.status not in ('attente', 'prep', 'pret') then raise exception 'Ce bon n''est plus en cours.'; end if;
  if p_status = 'servi' then
    if o.waitress_id <> c.sid and not gb_private.is_head() then raise exception 'Seule la serveuse de la table (ou la cheffe de salle) récupère ce plat.'; end if;
    if o.status <> 'pret' then raise exception 'Le plat n''est pas encore prêt.'; end if;
    update public.kitchen_orders set status = 'servi', served_at = now() where id = p_id;
  elsif p_status in ('prep', 'pret', 'attente') then
    if c.srole <> 'cuisine' then raise exception 'Seule la cuisine indique qu''un plat est commencé ou prêt.'; end if;
    update public.kitchen_orders set status = p_status,
      started_at = case when p_status in ('prep', 'pret') then coalesce(started_at, now()) else null end,
      ready_at = case when p_status = 'pret' then now() else null end, cook_id = c.sid where id = p_id;
  else raise exception 'Étape inconnue.'; end if;
end $function$
;

-- public.gb_kitchen_toggle(p_on boolean) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_kitchen_toggle(p_on boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; b public.bars; pl text;
begin
  select * into c from gb_private.ctx();
  if c.srole <> 'pdg' then raise exception 'Seul le PDG active le module Cuisine.'; end if;
  select * into b from public.bars where id = c.bid;
  pl := case when b.plan_trial_until > now() and b.trial_plan is not null then b.trial_plan else b.plan end;
  if coalesce(p_on, false) then perform gb_private.need_tier(c.bid, 2, 'Le module Cuisine'); end if;
  update public.bars set kitchen_on = coalesce(p_on, false) where id = c.bid;
  perform gb_private.log(c.bid, c.sid, 'module_cuisine', jsonb_build_object('actif', coalesce(p_on, false)));
end $function$
;

-- public.gb_leave_decide(p_id uuid, p_accept boolean) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_leave_decide(p_id uuid, p_accept boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; l public.leave_requests; d date; n text; r text;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_manager(c.srole);
  select * into l from public.leave_requests where id = p_id and bar_id = c.bid for update;
  if not found then raise exception 'Demande introuvable.'; end if;
  if l.status <> 'en_attente' then raise exception 'Cette demande a déjà été traitée.'; end if;
  if l.staff_id = c.sid then raise exception 'Vous ne pouvez pas valider votre propre demande.'; end if;
  select name, role into n, r from public.staff where id = l.staff_id;
  if r in ('directeur', 'pdg') and c.srole <> 'pdg' then raise exception 'La demande du directeur est traitée par le PDG.'; end if;
  update public.leave_requests set status = case when p_accept then 'acceptee' else 'refusee' end, decided_by = c.sid, decided_at = now() where id = p_id;
  if p_accept then
    for d in select generate_series(l.day_from, l.day_to, interval '1 day')::date loop
      insert into public.attendance(bar_id, staff_id, day, status, note, recorded_by) values (c.bid, l.staff_id, d, 'permission', l.reason, c.sid)
      on conflict (staff_id, day) do update set status = 'permission', note = excluded.note, recorded_by = excluded.recorded_by, updated_at = now();
    end loop;
  end if;
  perform gb_private.log(c.bid, c.sid, case when p_accept then 'permission_acceptee' else 'permission_refusee' end, jsonb_build_object('membre', n, 'du', l.day_from, 'au', l.day_to));
end $function$
;

-- public.gb_leave_request(p_from date, p_to date, p_reason text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_leave_request(p_from date, p_to date, p_reason text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; nid uuid;
begin
  select * into c from gb_private.ctx();
  if p_from is null or p_to is null or p_to < p_from then raise exception 'Choisissez des dates valides.'; end if;
  if p_to - p_from > 31 then raise exception 'Une permission ne peut pas dépasser 31 jours.'; end if;
  if nullif(trim(coalesce(p_reason, '')), '') is null then raise exception 'Indiquez le motif de la permission.'; end if;
  insert into public.leave_requests(bar_id, staff_id, day_from, day_to, reason) values (c.bid, c.sid, p_from, p_to, trim(p_reason)) returning id into nid;
  perform gb_private.log(c.bid, c.sid, 'permission_demandee', jsonb_build_object('du', p_from, 'au', p_to));
  return nid;
end $function$
;

-- public.gb_log_error(p_message text, p_stack text, p_source text, p_url text, p_tab text, p_version text, p_ua text) · exécutable par : anon, authenticated
CREATE OR REPLACE FUNCTION public.gb_log_error(p_message text, p_stack text DEFAULT NULL::text, p_source text DEFAULT 'app'::text, p_url text DEFAULT NULL::text, p_tab text DEFAULT NULL::text, p_version text DEFAULT NULL::text, p_ua text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.staff; msg text := left(trim(coalesce(p_message, '')), 500); sg text; n int; bname text; nid bigint;
  ROL constant jsonb := '{"pdg":"PDG","directeur":"Directeur","caisse":"Caisse","serveuse":"Serveuse","cuisine":"Cuisine"}';
begin
  if msg = '' or p_source not in ('app', 'console', 'surveillance') then return; end if;
  if p_source = 'surveillance' and coalesce(auth.role(), '') in ('anon', 'authenticated') then return; end if;
  select * into s from public.staff where user_id = auth.uid() and active;
  sg := md5(p_source || '|' || regexp_replace(regexp_replace(msg, '[0-9a-f]{8}-[0-9a-f-]{27}', '#', 'gi'), '[0-9]+', '#', 'g'));
  update public.client_errors set count = count + 1, last_at = now(), stack = coalesce(left(p_stack, 2000), stack),
    version = coalesce(left(p_version, 20), version), tab = coalesce(left(p_tab, 40), tab), ua = coalesce(left(p_ua, 200), ua)
  where id = (select id from public.client_errors where sig = sg and source = p_source and resolved_at is null
    and bar_id is not distinct from s.bar_id order by last_at desc limit 1);
  if found then return; end if;
  delete from public.client_errors where last_at < now() - interval '30 days';
  select count(*) into n from public.client_errors where first_at > now() - interval '1 hour';
  if n >= 300 then return; end if;
  insert into public.client_errors(sig, source, message, stack, url, tab, role, version, ua, bar_id, staff_id)
  values (sg, p_source, msg, left(p_stack, 2000), left(p_url, 300), left(p_tab, 40), s.role, left(p_version, 20), left(p_ua, 200), s.bar_id, s.id)
  returning id into nid;
  select name into bname from public.bars where id = s.bar_id;
  perform gb_private.push_admins(
    case when p_source = 'surveillance' then '🚨 ' || left(msg, 80)
         when msg like 'DÉMARRAGE%' then '🚨 GesCo ne démarre pas' || coalesce(' chez ' || bname, '')
         when p_source = 'console' then '⚠ Erreur dans la console éditeur'
         else '⚠ Nouvelle erreur' || coalesce(' chez ' || bname, ' (écran de connexion)') end,
    case when p_source = 'surveillance' then left(msg, 200)
         else coalesce((ROL->>s.role) || coalesce(' · ' || s.name, '') || ' · ', '') || coalesce('écran ' || nullif(p_tab, '') || ' : ', '') || left(msg, 140) end,
    '/console#erreurs', 'err' || nid);
exception when others then null;
end $function$
;

-- public.gb_market_add(p_items jsonb, p_method text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_market_add(p_items jsonb, p_method text DEFAULT NULL::text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; it jsonb; n int := 0; tot int := 0; a text; m int; meth text; o public.market_advances; sp int;
begin
  select * into c from gb_private.ctx();
  if c.srole <> 'cuisine' then raise exception 'Les courses du marché sont saisies par le cuisinier.'; end if;
  perform gb_private.need_tier(c.bid, 2, 'Le module Cuisine');
  select * into o from public.market_advances where cook_id = c.sid and status = 'ouverte';
  meth := case when p_method in ('avance', 'cash', 'momo') then p_method when o.id is not null then 'avance' else 'cash' end;
  if meth = 'avance' and o.id is null then raise exception 'Vous n''avez pas d''argent du marché reçu de la caisse : choisissez « Mon argent » ou Mobile Money.'; end if;
  if jsonb_typeof(coalesce(p_items, '[]'::jsonb)) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 60 then raise exception 'Ajoutez au moins un article.'; end if;
  for it in select * from jsonb_array_elements(p_items) loop
    a := left(trim(coalesce(it->>'a', '')), 60); m := (it->>'m')::int;
    if a = '' then raise exception 'Indiquez l''article acheté.'; end if;
    if m is null or m <= 0 then raise exception 'Indiquez le montant de « % ».', a; end if;
    tot := tot + m;
  end loop;
  if meth = 'avance' then
    sp := gb_private.advance_spent(o.id);
    if sp + tot > o.amount then raise exception 'Ces achats (%) dépassent l''argent reçu de la caisse : il reste %. Mettez le surplus en « Mon argent ».',
      gb_private.fcfa(tot), gb_private.fcfa(o.amount - sp); end if;
  end if;
  for it in select * from jsonb_array_elements(p_items) loop
    a := left(trim(coalesce(it->>'a', '')), 60); m := (it->>'m')::int;
    insert into public.expenses(bar_id, day, category, label, amount, method, created_by, advance_id)
    values (c.bid, gb_private.biz_date(), 'Courses du marché', a || coalesce(' · ' || nullif(left(trim(coalesce(it->>'q', '')), 40), ''), ''), m, meth, c.sid,
            case when meth = 'avance' then o.id end);
    n := n + 1;
  end loop;
  perform gb_private.log(c.bid, c.sid, 'courses_marche', jsonb_build_object('articles', n, 'total', tot, 'argent_caisse', meth = 'avance'));
  return n;
end $function$
;

-- public.gb_market_advance_close(p_id uuid, p_returned integer) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_market_advance_close(p_id uuid, p_returned integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; o public.market_advances; sp int; ex int; ec int; nm text;
begin
  select * into c from gb_private.ctx();
  if c.srole <> 'caisse' then raise exception 'Seule la caissière reçoit la monnaie du marché.'; end if;
  select * into o from public.market_advances where id = p_id and bar_id = c.bid for update;
  if not found then raise exception 'Argent du marché introuvable.'; end if;
  if o.status <> 'ouverte' then raise exception 'Déjà soldé.'; end if;
  if not exists (select 1 from public.service_days where bar_id = c.bid and status = 'open') then
    raise exception 'Ouvrez la journée pour remettre la monnaie dans le tiroir.'; end if;
  if p_returned is null or p_returned < 0 or p_returned > o.amount then raise exception 'Monnaie rendue : entre 0 et %.', gb_private.fcfa(o.amount); end if;
  sp := gb_private.advance_spent(o.id); ex := o.amount - sp; ec := p_returned - ex;
  update public.market_advances set status = 'soldee', returned = p_returned, closed_by = c.sid, closed_at = now() where id = o.id;
  select name into nm from public.staff where id = o.cook_id;
  perform gb_private.log(c.bid, c.sid, 'argent_marche_solde', jsonb_build_object('cuisinier', nm, 'remis', o.amount, 'achats', sp, 'attendu', ex, 'rendu', p_returned, 'ecart', ec));
  return jsonb_build_object('remis', o.amount, 'achats', sp, 'attendu', ex, 'rendu', p_returned, 'ecart', ec);
end $function$
;

-- public.gb_market_advance(p_cook uuid, p_amount integer) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_market_advance(p_cook uuid, p_amount integer)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; ck public.staff; o public.market_advances; nid uuid;
begin
  select * into c from gb_private.ctx();
  if c.srole <> 'caisse' then raise exception 'Seule la caissière remet l''argent du marché.'; end if;
  perform gb_private.need_tier(c.bid, 2, 'Le module Cuisine');
  if not exists (select 1 from public.service_days where bar_id = c.bid and status = 'open') then
    raise exception 'Aucune journée de service ouverte : le tiroir n''a pas encore d''espèces.'; end if;
  select * into ck from public.staff where id = p_cook and bar_id = c.bid and role = 'cuisine' and active;
  if not found then raise exception 'Choisissez le cuisinier qui part au marché.'; end if;
  if p_amount is null or p_amount < 100 or p_amount > 5000000 then raise exception 'Indiquez le montant remis (au moins 100 FCFA).'; end if;
  select * into o from public.market_advances where cook_id = ck.id and status = 'ouverte';
  if found then raise exception '% a déjà % d''argent du marché à solder : recevez d''abord sa monnaie.', ck.name, gb_private.fcfa(o.amount); end if;
  insert into public.market_advances(bar_id, cook_id, amount, created_by) values (c.bid, ck.id, p_amount, c.sid) returning id into nid;
  perform gb_private.log(c.bid, c.sid, 'argent_marche_remis', jsonb_build_object('cuisinier', ck.name, 'montant', p_amount));
  return nid;
end $function$
;

-- public.gb_market_delete(p_id uuid) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_market_delete(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; e public.expenses; d public.service_days;
begin
  select * into c from gb_private.ctx();
  select * into e from public.expenses where id = p_id and bar_id = c.bid and category = 'Courses du marché';
  if not found then raise exception 'Achat introuvable.'; end if;
  if not (c.srole = 'pdg' or e.created_by = c.sid) then raise exception 'Seul le cuisinier qui l''a saisi peut le retirer.'; end if;
  if e.day < gb_private.biz_date() and c.srole <> 'pdg' then raise exception 'Seul le PDG corrige les achats des jours passés.'; end if;
  if e.advance_id is not null and exists (select 1 from public.market_advances where id = e.advance_id and status = 'soldee') then
    raise exception 'Cet argent du marché est déjà soldé avec la caissière : l''achat ne peut plus être retiré.'; end if;
  if e.method = 'tiroir' then
    select * into d from public.service_days where bar_id = c.bid and status = 'open';
    if d.id is null or e.created_at < d.opened_at then raise exception 'Cet achat payé avec le tiroir appartient à une journée clôturée : il ne peut plus être retiré.'; end if;
  end if;
  delete from public.expenses where id = p_id;
  perform gb_private.log(c.bid, c.sid, 'courses_retirees', jsonb_build_object('article', e.label, 'montant', e.amount));
end $function$
;

-- public.gb_market_list(p_day date) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_market_list(p_day date DEFAULT NULL::date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; dd date := coalesce(p_day, gb_private.biz_date()); d public.service_days;
begin
  select * into c from gb_private.ctx();
  if c.srole not in ('cuisine', 'caisse', 'pdg', 'directeur') then raise exception 'Action réservée à la cuisine, la caisse et la direction.'; end if;
  select * into d from public.service_days where bar_id = c.bid and status = 'open';
  return jsonb_build_object('day', dd, 'items', coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'label', e.label, 'amount', e.amount, 'method', e.method,
      'by', (select name from public.staff where id = e.created_by), 'at', e.created_at, 'advance_id', e.advance_id) order by e.created_at)
    from public.expenses e where e.bar_id = c.bid and e.category = 'Courses du marché' and e.day = dd), '[]'::jsonb),
    'week', (select coalesce(sum(amount), 0) from public.expenses where bar_id = c.bid and category = 'Courses du marché' and day > dd - 7 and day <= dd),
    'tiroir_jour', case when d.id is null then 0 else gb_private.tiroir_out(c.bid, d.opened_at) end,
    'avances', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'cook_id', a.cook_id, 'cuisinier', s.name, 'montant', a.amount,
        'achats', gb_private.advance_spent(a.id), 'rendu', a.returned, 'statut', a.status, 'le', a.created_at, 'solde_le', a.closed_at,
        'ecart', case when a.status = 'soldee' then a.returned - (a.amount - gb_private.advance_spent(a.id)) end) order by a.created_at desc)
      from public.market_advances a join public.staff s on s.id = a.cook_id
      where a.bar_id = c.bid and (c.srole <> 'cuisine' or a.cook_id = c.sid)
        and (a.status = 'ouverte' or a.closed_at >= coalesce(d.opened_at, now() - interval '18 hours'))), '[]'::jsonb));
end $function$
;

-- public.gb_momo_confirm(p_ticket uuid) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_momo_confirm(p_ticket uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; t public.tickets;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_caisse(c.srole);
  update public.tickets set status = 'paid', paid_at = now(), updated_at = now()
  where id = p_ticket and bar_id = c.bid and status = 'cashed' and pay_method = 'momo' returning * into t;
  if t.id is null then raise exception 'Aucun paiement Mobile Money en attente sur ce ticket.'; end if;
  perform gb_private.log(c.bid, c.sid, 'momo_confirme', jsonb_build_object('ticket', t.number, 'client', t.client_label, 'total', t.total));
end $function$
;

-- public.gb_open_bottle(p_glass uuid, p_count integer) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_open_bottle(p_glass uuid, p_count integer)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; g public.products; par public.products; n int;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_stock(c.srole);
  p_count := coalesce(p_count, 1);
  if p_count < 1 or p_count > 50 then raise exception 'Nombre de bouteilles invalide.'; end if;
  select * into g from public.products where id = p_glass and bar_id = c.bid for update;
  if not found or g.parent_id is null then raise exception 'Ce produit n''est pas vendu au verre.'; end if;
  select * into par from public.products where id = g.parent_id for update;
  if par.stock < p_count then raise exception 'Stock insuffisant : il reste % bouteille(s) de %.', par.stock, par.name; end if;
  n := p_count * g.doses;
  update public.products set stock = stock - p_count where id = par.id;
  update public.products set stock = stock + n where id = g.id;
  insert into public.stock_moves(bar_id, product_id, qty, kind, created_by) values
    (c.bid, par.id, -p_count, 'ouverture', c.sid), (c.bid, g.id, n, 'ouverture', c.sid);
  perform gb_private.log(c.bid, c.sid, 'bouteille_ouverte', jsonb_build_object('produit', par.name, 'quantite', p_count, 'verres', n));
  return n;
end $function$
;

-- public.gb_pack_move(p_pack uuid, p_kind text, p_qty integer, p_note text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pack_move(p_pack uuid, p_kind text, p_qty integer, p_note text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; k public.packagings; th int;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_pack(c.bid, c.srole);
  select * into k from public.packagings where id = p_pack and bar_id = c.bid; if not found then raise exception 'Emballage introuvable.'; end if;
  if p_kind not in ('comptage', 'retour', 'casse') then raise exception 'Mouvement inconnu.'; end if;
  if p_qty is null or p_qty < 0 then raise exception 'Indiquez la quantité.'; end if;
  th := gb_private.pack_theo(k.id);
  if p_kind in ('retour', 'casse') and p_qty > th then raise exception 'Il n''y a que % vides de « % » en théorie : comptez d''abord vos vides.', th, k.name; end if;
  insert into public.packaging_moves(bar_id, packaging_id, kind, qty, theo, note, created_by) values (c.bid, k.id, p_kind, p_qty, th, nullif(trim(coalesce(p_note, '')), ''), c.sid);
  perform gb_private.log(c.bid, c.sid, 'emballage_' || p_kind, jsonb_build_object('emballage', k.name, 'quantite', p_qty, 'theorique', th,
    'ecart', case when p_kind = 'comptage' then p_qty - th end, 'manquant_valeur', case when p_kind = 'comptage' and p_qty < th then (th - p_qty) * k.deposit end));
  return jsonb_build_object('theo', th, 'ecart', case when p_kind = 'comptage' then p_qty - th end, 'valeur', case when p_kind = 'comptage' then (p_qty - th) * k.deposit end);
end $function$
;

-- public.gb_pack_save(p_id uuid, p_name text, p_deposit integer, p_per_crate integer, p_products uuid[], p_active boolean) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pack_save(p_id uuid, p_name text, p_deposit integer, p_per_crate integer, p_products uuid[], p_active boolean DEFAULT true)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; nid uuid;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_pack(c.bid, c.srole);
  if length(trim(coalesce(p_name, ''))) < 2 then raise exception 'Indiquez le nom de l''emballage (ex. Casier 65 cl).'; end if;
  if p_id is null then
    insert into public.packagings(bar_id, name, deposit, per_crate, active) values (c.bid, trim(p_name), coalesce(p_deposit, 0), coalesce(p_per_crate, 12), coalesce(p_active, true)) returning id into nid;
  else
    update public.packagings set name = trim(p_name), deposit = coalesce(p_deposit, 0), per_crate = coalesce(p_per_crate, 12), active = coalesce(p_active, true)
      where id = p_id and bar_id = c.bid returning id into nid;
    if nid is null then raise exception 'Emballage introuvable.'; end if;
  end if;
  update public.products set packaging_id = null where bar_id = c.bid and packaging_id = nid and not (id = any(coalesce(p_products, '{}')));
  update public.products set packaging_id = nid where bar_id = c.bid and id = any(coalesce(p_products, '{}'));
  perform gb_private.log(c.bid, c.sid, 'emballage', jsonb_build_object('emballage', trim(p_name), 'consigne', p_deposit, 'produits', coalesce(array_length(p_products, 1), 0)));
  return nid;
end $function$
;

-- public.gb_pack_state() · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pack_state()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_pack(c.bid, c.srole);
  return coalesce((select jsonb_agg(jsonb_build_object('id', k.id, 'name', k.name, 'deposit', k.deposit, 'per_crate', k.per_crate, 'active', k.active,
      'theo', gb_private.pack_theo(k.id),
      'products', coalesce((select jsonb_agg(p.id) from public.products p where p.packaging_id = k.id), '[]'::jsonb),
      'last_count', (select jsonb_build_object('at', m.created_at, 'qty', m.qty, 'theo', m.theo, 'by', (select name from public.staff where id = m.created_by))
         from public.packaging_moves m where m.packaging_id = k.id and m.kind = 'comptage' order by m.created_at desc limit 1),
      'moves', coalesce((select jsonb_agg(x order by x->>'at' desc) from (select jsonb_build_object('kind', m.kind, 'qty', m.qty, 'theo', m.theo, 'at', m.created_at, 'note', m.note,
         'po', (select number from public.purchase_orders where id = m.po_id), 'by', (select name from public.staff where id = m.created_by)) x
         from public.packaging_moves m where m.packaging_id = k.id order by m.created_at desc limit 8) y), '[]'::jsonb))
    order by k.name) from public.packagings k where k.bar_id = c.bid), '[]'::jsonb);
end $function$
;

-- public.gb_pay_cancel(p_id uuid) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pay_cancel(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; p public.payroll;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_pdg(c.srole); perform gb_private.need_tier(c.bid, 2, 'La paie');
  delete from public.payroll where id = p_id and bar_id = c.bid returning * into p;
  if p.id is null then raise exception 'Paiement introuvable.'; end if;
  delete from public.expenses where id = p.expense_id;
  perform gb_private.log(c.bid, c.sid, 'salaire_annule', jsonb_build_object('mois', p.month, 'montant', p.net));
end $function$
;

-- public.gb_pay_config(p_om_code text, p_mtn_code text, p_om_ussd text, p_mtn_ussd text, p_key text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pay_config(p_om_code text, p_mtn_code text, p_om_ussd text, p_mtn_ussd text, p_key text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_pdg(c.srole);
  if coalesce(p_om_ussd, '') <> '' and (position('{code}' in p_om_ussd) = 0 or position('{montant}' in p_om_ussd) = 0) then raise exception 'Le modèle Orange doit contenir {code} et {montant}.'; end if;
  if coalesce(p_mtn_ussd, '') <> '' and (position('{code}' in p_mtn_ussd) = 0 or position('{montant}' in p_mtn_ussd) = 0) then raise exception 'Le modèle MTN doit contenir {code} et {montant}.'; end if;
  update public.bars set om_code = nullif(trim(p_om_code), ''), mtn_code = nullif(trim(p_mtn_code), ''),
    om_ussd = coalesce(nullif(trim(p_om_ussd), ''), om_ussd), mtn_ussd = coalesce(nullif(trim(p_mtn_ussd), ''), mtn_ussd)
  where id = c.bid;
  if p_key is not null then
    if trim(p_key) = '' then delete from gb_private.pay_keys where bar_id = c.bid; update public.bars set push_enabled = false where id = c.bid;
    else insert into gb_private.pay_keys(bar_id, public_key) values (c.bid, trim(p_key)) on conflict (bar_id) do update set public_key = excluded.public_key, updated_at = now();
      update public.bars set push_enabled = true where id = c.bid; end if;
  end if;
  perform gb_private.log(c.bid, c.sid, 'paiement_config', jsonb_build_object('orange', p_om_code, 'mtn', p_mtn_code, 'cle', case when p_key is null then 'inchangée' when trim(p_key) = '' then 'retirée' else 'enregistrée' end));
end $function$
;

-- public.gb_pay(p_staff uuid, p_month text, p_bonus integer, p_deduction integer, p_method text, p_note text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pay(p_staff uuid, p_month text, p_bonus integer, p_deduction integer, p_method text, p_note text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; s public.staff; base int; net int; e uuid; pid uuid;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_pdg(c.srole); perform gb_private.need_tier(c.bid, 2, 'La paie');
  select * into s from public.staff where id = p_staff and bar_id = c.bid;
  if not found then raise exception 'Membre introuvable.'; end if;
  if exists (select 1 from public.payroll where staff_id = p_staff and month = p_month) then raise exception '% a déjà été payé(e) pour ce mois.', s.name; end if;
  select salary into base from public.staff_salaries where staff_id = p_staff; base := coalesce(base, 0);
  net := base + greatest(coalesce(p_bonus, 0), 0) - greatest(coalesce(p_deduction, 0), 0);
  if net < 0 then raise exception 'La retenue dépasse le salaire.'; end if;
  if net = 0 then raise exception 'Le montant à payer est nul : indiquez d''abord le salaire.'; end if;
  insert into public.expenses(bar_id, day, category, label, amount, method, created_by)
  values (c.bid, gb_private.biz_date(), 'Salaires', 'Salaire ' || s.name || ' (' || p_month || ')', net, coalesce(p_method, 'cash'), c.sid) returning id into e;
  insert into public.payroll(bar_id, staff_id, month, base, bonus, deduction, net, method, note, expense_id, paid_by)
  values (c.bid, p_staff, p_month, base, greatest(coalesce(p_bonus, 0), 0), greatest(coalesce(p_deduction, 0), 0), net, coalesce(p_method, 'cash'),
          nullif(trim(coalesce(p_note, '')), ''), e, c.sid) returning id into pid;
  perform gb_private.log(c.bid, c.sid, 'salaire_paye', jsonb_build_object('membre', s.name, 'mois', p_month, 'montant', net));
  return jsonb_build_object('id', pid, 'net', net);
end $function$
;

-- public.gb_pf_ai() · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pf_ai()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare h gb_private.ai_health; m date := date_trunc('month', current_date)::date;
begin
  perform gb_private.need_admin();
  select * into h from gb_private.ai_health where id = 1;
  return jsonb_build_object('status', h.status, 'detail', h.detail, 'checked_at', h.checked_at, 'changed_at', h.changed_at, 'last_ok_at', h.last_ok_at,
    'mois', jsonb_build_object(
      'assistant', (select coalesce(sum(n), 0) from gb_private.assist_usage where day >= m and (key like 's:%' or key like 'ip:%')),
      'whatsapp', (select coalesce(sum(n), 0) from gb_private.assist_usage where day >= m and key like 'wa:%'),
      'bilans', (select count(*) from public.weekly_reports where created_at >= m),
      'bilans_sans_ia', (select count(*) from public.weekly_reports where created_at >= m and coalesce(source, '') <> 'ia'),
      'bons', (select count(*) from public.delivery_scans where created_at >= m),
      'bons_echec', (select count(*) from public.delivery_scans where created_at >= m and status = 'echec')),
    'derniere_erreur', (select jsonb_build_object('quand', e.at, 'ou', e.ou, 'texte', left(e.err, 200)) from (
        select created_at at, 'Bilan de la semaine' ou, error err from public.weekly_reports where error is not null and created_at > now() - interval '14 days'
        union all select created_at, 'Bon de livraison en photo', error from public.delivery_scans where error is not null and created_at > now() - interval '14 days'
      ) e order by e.at desc limit 1),
    'par_bar', coalesce((select jsonb_agg(z order by (z->>'total')::int desc) from (
        select jsonb_build_object('bar', b.name, 'assistant', a.n, 'bons', d.n, 'bilans', w.n, 'total', a.n + d.n + w.n) z
        from public.bars b
        cross join lateral (select coalesce(sum(u.n), 0)::int n from gb_private.assist_usage u join public.staff s on u.key = 's:' || s.id::text where s.bar_id = b.id and u.day >= m) a
        cross join lateral (select count(*)::int n from public.delivery_scans x where x.bar_id = b.id and x.created_at >= m) d
        cross join lateral (select count(*)::int n from public.weekly_reports x where x.bar_id = b.id and x.created_at >= m) w
        where a.n + d.n + w.n > 0 limit 10) q), '[]'::jsonb));
end $function$
;

-- public.gb_pf_ai_check() · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pf_ai_check()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  perform gb_private.need_admin();
  perform gb_private.ai_kick();
end $function$
;

-- public.gb_pf_bar_set(p_bar uuid, p_plan text, p_until date, p_suspended boolean, p_note text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pf_bar_set(p_bar uuid, p_plan text, p_until date, p_suspended boolean, p_note text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  perform gb_private.need_admin();
  if p_plan not in ('beta', 'essai', 'bar', 'resto', 'lounge', 'simple', 'premium', 'gold') then raise exception 'Formule inconnue.'; end if;
  if p_plan <> 'beta' and p_until is null then raise exception 'Indiquez la date de fin.'; end if;
  update public.bars set plan = p_plan, plan_until = case when p_plan = 'beta' then null else p_until end, suspended = coalesce(p_suspended, suspended), admin_note = nullif(trim(p_note), '') where id = p_bar;
  if not found then raise exception 'Bar introuvable.'; end if;
  insert into public.platform_log(admin_id, action, bar_id, data) values (auth.uid(), 'bar_modifie', p_bar, jsonb_build_object('formule', p_plan, 'jusqu_au', p_until, 'suspendu', p_suspended, 'note', p_note));
end $function$
;

-- public.gb_pf_bars() · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pf_bars()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  perform gb_private.need_admin();
  return (select coalesce(jsonb_agg(row_to_json(x) order by x.created_at desc), '[]') from (
    select b.id, b.name, b.code, b.city, b.created_at, b.plan, b.plan_until, b.plan_trial_until, b.trial_plan, b.suspended, b.admin_note, b.suspend_reason, b.suspended_at,
      b.legal_name, b.niu, b.kyc_status, b.id_doc_path, b.om_code is not null or b.mtn_code is not null as qr_ok, b.push_enabled,
      (select s.name from public.staff s where s.bar_id = b.id and s.role = 'pdg' limit 1) as pdg,
      (select u.email from auth.users u where u.id = b.owner_user) as email,
      (select count(*) from public.staff s where s.bar_id = b.id and s.active) as employes,
      (select count(*) from public.staff s where s.bar_id = b.id and s.active and s.role = 'serveuse') as serveuses,
      (select max(t.created_at) from public.tickets t where t.bar_id = b.id) as derniere_activite,
      (select count(*) from public.tickets t where t.bar_id = b.id and t.created_at > now() - interval '30 days' and t.status in ('cashed','paid')) as tickets_30j,
      (select coalesce(sum(t.total), 0) from public.tickets t where t.bar_id = b.id and t.created_at > now() - interval '30 days' and t.status in ('cashed','paid')) as ventes_30j,
      (select count(*) from public.subscriptions x where x.bar_id = b.id and x.status = 'en_attente') as a_valider,
      (select count(*) from public.subscriptions x where x.bar_id = b.id and x.status = 'validee') as paiements_ok,
      gb_private.bar_block(b.id) as blocage,
      gb_private.bar_health(b.id) as sante
    from public.bars b) x);
end $function$
;

-- public.gb_pf_contact(p_phone text, p_whatsapp text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pf_contact(p_phone text, p_whatsapp text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare ph text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g'); wa text := regexp_replace(coalesce(p_whatsapp, ''), '[^0-9]', '', 'g');
begin
  perform gb_private.need_admin();
  if ph <> '' and ph !~ '^(237)?6[0-9]{8}$' then raise exception 'Numéro de téléphone invalide.'; end if;
  if wa <> '' and wa !~ '^[0-9]{8,15}$' then raise exception 'Numéro WhatsApp invalide (avec l''indicatif, ex. 2376XXXXXXXX).'; end if;
  update public.platform_config set phone = nullif(ph, ''), whatsapp = nullif(wa, '') where id = 1;
  insert into public.platform_log(admin_id, action, data) values (auth.uid(), 'reglages', jsonb_build_object('contact', true));
end $function$
;

-- public.gb_pf_error_resolve(p_id bigint) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pf_error_resolve(p_id bigint DEFAULT NULL::bigint)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  perform gb_private.need_admin();
  update public.client_errors set resolved_at = now() where resolved_at is null and (p_id is null or id = p_id);
end $function$
;

-- public.gb_pf_errors() · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pf_errors()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  perform gb_private.need_admin();
  return (select coalesce(jsonb_agg(row_to_json(x) order by x.resolved_at is null desc, x.last_at desc), '[]') from (
    select e.*, b.name as bar_name, b.code as bar_code, st.name as staff_name from public.client_errors e
    left join public.bars b on b.id = e.bar_id left join public.staff st on st.id = e.staff_id
    where e.resolved_at is null or e.resolved_at > now() - interval '14 days' order by e.last_at desc limit 300) x);
end $function$
;

-- public.gb_pf_feedback() · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pf_feedback()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  perform gb_private.need_admin();
  return (select coalesce(jsonb_agg(row_to_json(x) order by x.created_at desc), '[]') from (
    select f.*, b.name as bar_name, b.code as bar_code, s.name as staff_name from public.feedback f
    left join public.bars b on b.id = f.bar_id left join public.staff s on s.id = f.staff_id order by f.created_at desc limit 500) x);
end $function$
;

-- public.gb_pf_feedback_seen() · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pf_feedback_seen()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin perform gb_private.need_admin(); update public.feedback set admin_seen_at = now() where admin_seen_at is null; end $function$
;

-- public.gb_pf_invoice_make(p_sub uuid) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pf_invoice_make(p_sub uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  perform gb_private.need_admin();
  if not exists (select 1 from public.subscriptions where id = p_sub and status = 'validee') then raise exception 'Seul un paiement validé donne une facture.'; end if;
  if exists (select 1 from public.invoices where subscription_id = p_sub) then raise exception 'Ce paiement a déjà sa facture.'; end if;
  update public.subscriptions set status = status where id = p_sub;
end $function$
;

-- public.gb_pf_invoice_resend(p_id uuid, p_email text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pf_invoice_resend(p_id uuid, p_email text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare e text := nullif(lower(trim(coalesce(p_email, ''))), '');
begin
  perform gb_private.need_admin();
  if e is not null and e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Adresse e-mail invalide.'; end if;
  update public.invoices set email_status = 'en_attente', email_error = null, locked_at = null, attempts = 0,
    email_to = case when e is null then email_to else array(select distinct x from unnest(email_to || e) x) end where id = p_id;
  if not found then raise exception 'Facture introuvable.'; end if;
  perform gb_private.invoice_kick(p_id);
  insert into public.platform_log(admin_id, action, bar_id, data) select auth.uid(), 'facture_renvoyee', bar_id, jsonb_build_object('numero', number, 'email', e) from public.invoices where id = p_id;
end $function$
;

-- public.gb_pf_invoices(p_bar uuid) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pf_invoices(p_bar uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  perform gb_private.need_admin();
  return coalesce((select jsonb_agg(to_jsonb(i) - 'seller' order by i.issued_at desc) from (select * from public.invoices where p_bar is null or bar_id = p_bar order by issued_at desc limit 500) i), '[]');
end $function$
;

-- public.gb_pf_kyc(p_bar uuid, p_status text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pf_kyc(p_bar uuid, p_status text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  perform gb_private.need_admin();
  if p_status not in ('non_renseigne', 'a_verifier', 'verifie', 'refuse') then raise exception 'Statut inconnu.'; end if;
  update public.bars set kyc_status = p_status where id = p_bar;
  insert into public.platform_log(admin_id, action, bar_id, data) values (auth.uid(), 'kyc', p_bar, jsonb_build_object('statut', p_status));
end $function$
;

-- public.gb_pf_overview() · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pf_overview()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r jsonb;
begin
  perform gb_private.need_admin();
  select jsonb_build_object(
    'bars', (select count(*) from public.bars),
    'bars_actifs_7j', (select count(distinct bar_id) from public.tickets where created_at > now() - interval '7 days'),
    'employes', (select count(*) from public.staff where active),
    'payants', (select count(*) from public.bars where plan not in ('beta', 'essai') and plan_until >= current_date),
    'beta', (select count(*) from public.bars where plan = 'beta'),
    'essais', (select count(*) from public.bars where plan = 'essai' and plan_until >= current_date),
    'mrr', (select coalesce(sum(gb_private.plan_price(plan)), 0) from public.bars where plan not in ('beta', 'essai') and plan_until >= current_date),
    'encaisse_mois', (select coalesce(sum(amount), 0) from public.subscriptions where status = 'validee' and date_trunc('month', decided_at) = date_trunc('month', now())),
    'encaisse_total', (select coalesce(sum(amount), 0) from public.subscriptions where status = 'validee'),
    'a_valider', (select count(*) from public.subscriptions where status = 'en_attente'),
    'expirent_7j', (select count(*) from public.bars where plan <> 'beta' and plan_until between current_date and current_date + 7),
    'expires', (select count(*) from public.bars where plan <> 'beta' and plan_until < current_date),
    'suspendus', (select count(*) from public.bars where suspended),
    'tickets_30j', (select count(*) from public.tickets where created_at > now() - interval '30 days' and status in ('cashed','paid')),
    'ventes_30j', (select coalesce(sum(total), 0) from public.tickets where created_at > now() - interval '30 days' and status in ('cashed','paid')),
    'inscriptions', (select coalesce(jsonb_agg(x order by x->>'mois'), '[]') from (select jsonb_build_object('mois', to_char(m, 'YYYY-MM'), 'n', (select count(*) from public.bars where date_trunc('month', created_at) = m)) x
        from generate_series(date_trunc('month', now()) - interval '5 months', date_trunc('month', now()), interval '1 month') m) z)
  ) into r;
  return r;
end $function$
;

-- public.gb_pf_plans() · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pf_plans()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare conv int; fin int;
begin
  perform gb_private.need_admin();
  select count(*) into conv from public.bars b where exists (select 1 from public.subscriptions s where s.bar_id = b.id and s.status = 'validee');
  select count(*) into fin from public.bars b where b.plan = 'essai' and b.plan_until < current_date
    and not exists (select 1 from public.subscriptions s where s.bar_id = b.id and s.status = 'validee');
  return jsonb_build_object(
    'formules', (select coalesce(jsonb_agg(jsonb_build_object('plan', p, 'bars', n, 'mrr', n * gb_private.plan_price(p)) order by o), '[]') from (
        select p, o, (select count(*) from public.bars where plan = p and plan_until >= current_date) n
        from unnest(array['bar', 'resto', 'lounge']) with ordinality as u(p, o)) q),
    'essais_en_cours', (select count(*) from public.bars where plan = 'essai' and plan_until >= current_date),
    'essais_fin_7j', (select count(*) from public.bars where plan = 'essai' and plan_until between current_date and current_date + 7),
    'provisoires', (select count(*) from public.bars where plan_trial_until > now()),
    'beta', (select count(*) from public.bars where plan = 'beta'),
    'convertis', conv, 'essais_perdus', fin,
    'taux', case when conv + fin > 0 then round(100.0 * conv / (conv + fin)) end);
end $function$
;

-- public.gb_pf_push_register(p_endpoint text, p_p256dh text, p_auth text, p_ua text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pf_push_register(p_endpoint text, p_p256dh text, p_auth text, p_ua text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  perform gb_private.need_admin();
  if coalesce(p_endpoint, '') !~ '^https://' or coalesce(p_p256dh, '') = '' or coalesce(p_auth, '') = '' then raise exception 'Abonnement aux alertes invalide.'; end if;
  insert into gb_private.admin_push(endpoint, user_id, p256dh, auth, ua) values (p_endpoint, auth.uid(), p_p256dh, p_auth, left(p_ua, 200))
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, ua = excluded.ua, created_at = now();
end $function$
;

-- public.gb_pf_push_state(p_endpoint text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pf_push_state(p_endpoint text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  perform gb_private.need_admin();
  return jsonb_build_object('ici', exists (select 1 from gb_private.admin_push where endpoint = p_endpoint), 'appareils', (select count(*) from gb_private.admin_push));
end $function$
;

-- public.gb_pf_push_test() · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pf_push_test()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  perform gb_private.need_admin();
  perform gb_private.push_admins('✅ Alertes GesCo activées', 'Vous serez prévenu ici dès qu’une erreur apparaît chez un bar ou que le site ne répond plus.', '/console#erreurs', 'test');
end $function$
;

-- public.gb_pf_push_unregister(p_endpoint text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pf_push_unregister(p_endpoint text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin perform gb_private.need_admin(); delete from gb_private.admin_push where endpoint = p_endpoint; end $function$
;

-- public.gb_pf_settings(p_holder text, p_om text, p_mtn text, p_om_tpl text, p_mtn_tpl text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pf_settings(p_holder text, p_om text, p_mtn text, p_om_tpl text, p_mtn_tpl text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  perform gb_private.need_admin();
  if nullif(trim(p_om), '') is not null and trim(p_om) !~ '^6[0-9]{8}$' then raise exception 'Numéro Orange invalide (9 chiffres).'; end if;
  if nullif(trim(p_mtn), '') is not null and trim(p_mtn) !~ '^6[0-9]{8}$' then raise exception 'Numéro MTN invalide (9 chiffres).'; end if;
  update public.platform_config set holder_name = nullif(trim(p_holder), ''), om_number = nullif(trim(p_om), ''), mtn_number = nullif(trim(p_mtn), ''),
    om_tpl = nullif(trim(p_om_tpl), ''), mtn_tpl = nullif(trim(p_mtn_tpl), '') where id = 1;
  insert into public.platform_log(admin_id, action, data) values (auth.uid(), 'reglages', jsonb_build_object('orange', p_om, 'mtn', p_mtn));
end $function$
;

-- public.gb_pf_sub_decide(p_id uuid, p_ok boolean, p_note text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pf_sub_decide(p_id uuid, p_ok boolean, p_note text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.subscriptions; b public.bars;
begin
  perform gb_private.need_admin();
  select * into s from public.subscriptions where id = p_id for update; if not found or s.status <> 'en_attente' then raise exception 'Demande introuvable ou déjà traitée.'; end if;
  update public.subscriptions set status = case when p_ok then 'validee' else 'refusee' end, decided_at = now(), decided_by = auth.uid(), admin_note = nullif(trim(p_note), '') where id = p_id;
  select * into b from public.bars where id = s.bar_id;
  if p_ok then update public.bars set plan = s.plan, plan_trial_until = null, trial_plan = null,
      plan_until = (greatest(coalesce(b.plan_until, current_date), current_date) + make_interval(months => s.months))::date where id = s.bar_id;
  else update public.bars set plan_trial_until = null, trial_plan = null where id = s.bar_id; end if;
  insert into public.platform_log(admin_id, action, bar_id, data) values (auth.uid(), case when p_ok then 'paiement_valide' else 'paiement_refuse' end, s.bar_id, jsonb_build_object('montant', s.amount, 'formule', s.plan, 'mois', s.months, 'note', p_note));
end $function$
;

-- public.gb_pf_sub_push(p_on boolean) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pf_sub_push(p_on boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  perform gb_private.need_admin();
  update public.platform_config set sub_push = coalesce(p_on, false) where id = 1;
  insert into public.platform_log(admin_id, action, data) values (auth.uid(), 'reglages', jsonb_build_object('paiement_direct_abonnements', p_on));
end $function$
;

-- public.gb_pf_subs() · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pf_subs()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  perform gb_private.need_admin();
  return (select coalesce(jsonb_agg(row_to_json(x) order by (x.status = 'en_attente') desc, x.created_at desc), '[]') from (
    select s.*, b.name as bar_name, b.code as bar_code, b.city, (select st.name from public.staff st where st.id = s.requested_by) as demandeur
    from public.subscriptions s join public.bars b on b.id = s.bar_id order by s.created_at desc limit 300) x);
end $function$
;

-- public.gb_pf_support_list() · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pf_support_list()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  perform gb_private.need_admin();
  return (select coalesce(jsonb_agg(row_to_json(x) order by (x.status = 'transmis') desc, x.last_msg_at desc), '[]') from (
    select t.*, b.name as bar_name, b.code as bar_code, s.name as staff_name, s.role as staff_role,
      (select count(*) from public.support_messages m where m.thread_id = t.id) as nb,
      (select left(m.body, 160) from public.support_messages m where m.thread_id = t.id and m.sender = 'client' order by m.id desc limit 1) as dernier
    from public.support_threads t left join public.bars b on b.id = t.bar_id left join public.staff s on s.id = t.staff_id
    order by t.last_msg_at desc limit 200) x);
end $function$
;

-- public.gb_pf_support_reply(p_thread uuid, p_body text, p_close boolean) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pf_support_reply(p_thread uuid, p_body text, p_close boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  perform gb_private.need_admin();
  if nullif(trim(p_body), '') is not null then insert into public.support_messages(thread_id, sender, body) values (p_thread, 'bismo', trim(p_body)); end if;
  update public.support_threads set status = case when p_close then 'resolu' else status end, last_msg_at = now(), admin_seen_at = now() where id = p_thread;
  insert into public.platform_log(admin_id, action, bar_id, data) select auth.uid(), case when p_close then 'assistance_resolue' else 'assistance_reponse' end, bar_id, jsonb_build_object('fil', p_thread) from public.support_threads where id = p_thread;
end $function$
;

-- public.gb_pf_support_seen(p_thread uuid) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pf_support_seen(p_thread uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin perform gb_private.need_admin(); update public.support_threads set admin_seen_at = now() where id = p_thread; end $function$
;

-- public.gb_pf_suspend(p_bar uuid, p_on boolean, p_reason text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pf_suspend(p_bar uuid, p_on boolean, p_reason text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare th uuid;
begin
  perform gb_private.need_admin();
  if p_on then
    update public.bars set suspended = true, suspended_at = now(), suspend_reason = nullif(left(trim(coalesce(p_reason, '')), 500), '') where id = p_bar;
  else
    update public.bars set suspended = false, suspended_at = null, suspend_reason = null where id = p_bar;
    for th in select id from public.support_threads where bar_id = p_bar and kind = 'reactivation' and status <> 'resolu' loop
      insert into public.support_messages(thread_id, sender, body) values (th, 'bismo', 'Votre accès est rétabli. Merci, et bon service !');
      update public.support_threads set status = 'resolu', last_msg_at = now(), admin_seen_at = now() where id = th;
    end loop;
  end if;
  insert into public.platform_log(admin_id, action, bar_id, data) values (auth.uid(), case when p_on then 'bar_suspendu' else 'bar_reactive' end, p_bar, jsonb_build_object('motif', p_reason));
end $function$
;

-- public.gb_pf_trial_days(p_days integer) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pf_trial_days(p_days integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  perform gb_private.need_admin();
  if p_days is not null and (p_days < 1 or p_days > 90) then raise exception 'Durée d''essai : entre 1 et 90 jours.'; end if;
  update public.platform_config set trial_days = p_days where id = 1;
  insert into public.platform_log(admin_id, action, data) values (auth.uid(), 'reglages', jsonb_build_object('essai_nouveaux_bars_jours', p_days));
end $function$
;

-- public.gb_pf_whoami() · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_pf_whoami()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select jsonb_build_object('admin', gb_private.is_platform_admin(), 'email', (select email from gb_private.platform_admins where user_id = auth.uid())) $function$
;

-- public.gb_plan_load() · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_plan_load()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_manager(c.srole);
  return (with d as (
      select ((t.created_at at time zone 'Africa/Douala') - interval '6 hours')::date dd, count(*) n
      from public.tickets t where t.bar_id = c.bid and t.status <> 'cancelled' and t.created_at > now() - interval '56 days' group by 1)
    select jsonb_agg(coalesce((select round(avg(n), 1) from d where extract(isodow from dd) = i), 0) order by i) from generate_series(1, 7) i);
end $function$
;

-- public.gb_po_cancel(p_id uuid) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_po_cancel(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; po public.purchase_orders;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_stock(c.srole);
  update public.purchase_orders set status = 'annule' where id = p_id and bar_id = c.bid and status = 'envoye' returning * into po;
  if po.id is null then raise exception 'Bon de commande introuvable ou déjà traité.'; end if;
  perform gb_private.log(c.bid, c.sid, 'bon_commande_annule', jsonb_build_object('numero', po.number));
end $function$
;

-- public.gb_po_create(p_supplier text, p_phone text, p_items jsonb) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_po_create(p_supplier text, p_phone text, p_items jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; it jsonb; p public.products; items jsonb := '[]'::jsonb; tot int := 0; q int; uc int; n int; nid uuid;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_stock(c.srole);
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'Ajoutez au moins un produit au bon de commande.'; end if;
  for it in select * from jsonb_array_elements(p_items) loop
    q := coalesce((it->>'q')::int, 0); if q <= 0 then continue; end if; if q > 100000 then raise exception 'Quantité trop élevée.'; end if;
    select * into p from public.products where id = (it->>'p')::uuid and bar_id = c.bid;
    if not found then raise exception 'Produit introuvable.'; end if;
    uc := greatest(coalesce((it->>'c')::int, p.cost, 0), 0);
    items := items || jsonb_build_object('p', p.id, 'n', p.name, 'q', q, 'c', uc); tot := tot + q * uc;
  end loop;
  if jsonb_array_length(items) = 0 then raise exception 'Ajoutez au moins une quantité.'; end if;
  select coalesce(max(number), 0) + 1 into n from public.purchase_orders where bar_id = c.bid;
  insert into public.purchase_orders(bar_id, number, supplier, supplier_phone, items, total, created_by)
  values (c.bid, n, nullif(trim(coalesce(p_supplier, '')), ''), nullif(regexp_replace(coalesce(p_phone, ''), '[^0-9+]', '', 'g'), ''), items, tot, c.sid)
  returning id into nid;
  perform gb_private.log(c.bid, c.sid, 'bon_commande', jsonb_build_object('numero', n, 'fournisseur', p_supplier, 'montant', tot));
  return jsonb_build_object('id', nid, 'number', n);
end $function$
;

-- public.gb_po_empties(p_po uuid, p_list jsonb) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_po_empties(p_po uuid, p_list jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; po public.purchase_orders; it jsonb; k public.packagings; res jsonb := '[]'::jsonb; q int;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_pack(c.bid, c.srole);
  select * into po from public.purchase_orders where id = p_po and bar_id = c.bid for update;
  if not found or po.status <> 'envoye' then raise exception 'Bon de commande introuvable ou déjà traité.'; end if;
  for it in select * from jsonb_array_elements(coalesce(p_list, '[]')) loop
    q := coalesce((it->>'q')::int, 0); if q <= 0 then continue; end if;
    select * into k from public.packagings where id = (it->>'k')::uuid and bar_id = c.bid; if not found then raise exception 'Emballage introuvable.'; end if;
    res := res || jsonb_build_object('k', k.id, 'n', k.name, 'q', q, 'd', k.deposit, 'pc', k.per_crate);
  end loop;
  update public.purchase_orders set empties = res where id = po.id;
  return res;
end $function$
;

-- public.gb_po_receive(p_id uuid, p_items jsonb) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_po_receive(p_id uuid, p_items jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; po public.purchase_orders; it jsonb; p public.products; q int; uc int; got jsonb := '[]'::jsonb; tot int := 0;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_stock(c.srole);
  select * into po from public.purchase_orders where id = p_id and bar_id = c.bid for update;
  if not found then raise exception 'Bon de commande introuvable.'; end if;
  if po.status <> 'envoye' then raise exception 'Ce bon de commande est déjà %.', case po.status when 'recu' then 'reçu' else 'annulé' end; end if;
  for it in select * from jsonb_array_elements(coalesce(p_items, po.items)) loop
    q := coalesce((it->>'q')::int, 0); if q <= 0 then continue; end if; if q > 100000 then raise exception 'Quantité trop élevée.'; end if;
    uc := (it->>'c')::int; if uc is not null and uc < 0 then raise exception 'Prix d''achat invalide.'; end if;
    update public.products set stock = stock + q, cost = coalesce(nullif(uc, 0), cost) where id = (it->>'p')::uuid and bar_id = c.bid returning * into p;
    if p.id is null then raise exception 'Produit introuvable.'; end if;
    uc := coalesce(nullif(uc, 0), p.cost, 0);
    insert into public.stock_moves(bar_id, product_id, qty, kind, created_by, unit_cost) values (c.bid, p.id, q, 'appro', c.sid, uc);
    got := got || jsonb_build_object('p', p.id, 'n', p.name, 'q', q, 'c', uc); tot := tot + q * uc;
  end loop;
  update public.purchase_orders set status = 'recu', items = got, total = tot, received_at = now(), received_by = c.sid where id = po.id;
  perform gb_private.log(c.bid, c.sid, 'livraison_recue', jsonb_build_object('numero', po.number, 'fournisseur', po.supplier, 'montant', tot));
end $function$
;

-- public.gb_product_image(p_id uuid, p_image text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_product_image(p_id uuid, p_image text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; p public.products;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_stock(c.srole);
  p_image := nullif(trim(coalesce(p_image, '')), '');
  if p_image is not null and not (p_image ~ '^c:[a-z0-9-]{1,40}$'
      or (p_image ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]{1,80}\.(webp|jpe?g|png)$' and split_part(p_image, '/', 1) = c.bid::text)) then
    raise exception 'Photo invalide.';
  end if;
  update public.products set image = p_image where id = p_id and bar_id = c.bid returning * into p;
  if not found then raise exception 'Produit introuvable.'; end if;
  perform gb_private.log(c.bid, c.sid, 'produit_photo', jsonb_build_object('produit', p.name));
end $function$
;

-- public.gb_product_night(p_id uuid, p_price integer) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_product_night(p_id uuid, p_price integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; p public.products;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_stock(c.srole);
  if p_price is not null and p_price < 0 then raise exception 'Prix invalide.'; end if;
  update public.products set night_price = p_price where id = p_id and bar_id = c.bid returning * into p;
  if p.id is null then raise exception 'Produit introuvable.'; end if;
  perform gb_private.log(c.bid, c.sid, 'produit_modifie', jsonb_build_object('produit', p.name, 'prix_nuit', p_price));
end $function$
;

-- public.gb_product_rule(p_id uuid, p_min integer, p_pack integer) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_product_rule(p_id uuid, p_min integer, p_pack integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; p public.products;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_stock(c.srole);
  if p_min is not null and (p_min < 0 or p_min > 100000) then raise exception 'Stock minimum invalide.'; end if;
  if p_pack is not null and (p_pack < 1 or p_pack > 500) then raise exception 'Taille du casier invalide.'; end if;
  update public.products set reorder_min = nullif(p_min, 0), pack = p_pack where id = p_id and bar_id = c.bid returning * into p;
  if p.id is null then raise exception 'Produit introuvable.'; end if;
  perform gb_private.log(c.bid, c.sid, 'regle_reappro', jsonb_build_object('produit', p.name, 'minimum', p_min, 'casier', p_pack));
end $function$
;

-- public.gb_product_save(p_id uuid, p_name text, p_category text, p_price integer, p_stock integer, p_active boolean, p_unit text, p_parent uuid, p_doses integer) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_product_save(p_id uuid, p_name text, p_category text, p_price integer, p_stock integer, p_active boolean, p_unit text, p_parent uuid, p_doses integer)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; p public.products; par public.products; nid uuid;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_stock(c.srole);
  p_name := nullif(trim(p_name), '');
  if p_name is null then raise exception 'Donnez un nom au produit.'; end if;
  if coalesce(p_price, -1) < 0 then raise exception 'Indiquez un prix valide.'; end if;
  p_unit := coalesce(nullif(trim(p_unit), ''), 'bouteille');
  if p_parent is not null then
    select * into par from public.products where id = p_parent and bar_id = c.bid;
    if not found then raise exception 'Bouteille de référence introuvable.'; end if;
    if par.parent_id is not null then raise exception 'La référence doit être une bouteille, pas un verre.'; end if;
    if p_id is not null and p_parent = p_id then raise exception 'Un produit ne peut pas être sa propre bouteille.'; end if;
    if coalesce(p_doses, 0) < 2 then raise exception 'Indiquez combien de verres donne une bouteille (au moins 2).'; end if;
  else
    p_doses := null;
  end if;
  if p_id is null then
    insert into public.products(bar_id, name, category, price, stock, active, sort, unit, parent_id, doses)
    values (c.bid, p_name, coalesce(nullif(trim(p_category), ''), 'Bières'), p_price, greatest(coalesce(p_stock, 0), 0), coalesce(p_active, true),
            (select coalesce(max(sort), 0) + 1 from public.products where bar_id = c.bid), p_unit, p_parent, p_doses)
    returning id into nid;
    if coalesce(p_stock, 0) > 0 then
      insert into public.stock_moves(bar_id, product_id, qty, kind, created_by) values (c.bid, nid, p_stock, 'appro', c.sid);
    end if;
    perform gb_private.log(c.bid, c.sid, 'produit_ajoute', jsonb_build_object('produit', p_name, 'prix', p_price, 'unite', p_unit));
    return nid;
  end if;
  select * into p from public.products where id = p_id and bar_id = c.bid for update;
  if not found then raise exception 'Produit introuvable.'; end if;
  if p_parent is not null and exists (select 1 from public.products where parent_id = p_id) then
    raise exception 'Ce produit sert déjà de bouteille de référence à un verre.';
  end if;
  update public.products set name = p_name, category = coalesce(nullif(trim(p_category), ''), category), price = p_price,
    stock = coalesce(p_stock, stock), active = coalesce(p_active, active), unit = p_unit, parent_id = p_parent, doses = p_doses where id = p_id;
  if p_stock is not null and p_stock <> p.stock then
    insert into public.stock_moves(bar_id, product_id, qty, kind, created_by) values (c.bid, p_id, p_stock - p.stock, 'ajustement', c.sid);
  end if;
  perform gb_private.log(c.bid, c.sid, 'produit_modifie', jsonb_build_object('produit', p_name, 'prix_avant', p.price, 'prix', p_price, 'stock_avant', p.stock, 'stock', coalesce(p_stock, p.stock)));
  return p_id;
exception when unique_violation then
  raise exception 'Un produit porte déjà ce nom.';
end $function$
;

-- public.gb_product_set_alert(p_product uuid, p_low integer) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_product_set_alert(p_product uuid, p_low integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_stock(c.srole);
  if p_low is not null and p_low < 0 then raise exception 'Le seuil doit être positif.'; end if;
  update public.products set low_at = p_low where id = p_product and bar_id = c.bid;
end $function$
;

-- public.gb_product_set_cost(p_product uuid, p_cost integer) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_product_set_cost(p_product uuid, p_cost integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_stock(c.srole);
  if coalesce(p_cost, -1) < 0 then raise exception 'Indiquez un prix d''achat valide.'; end if;
  update public.products set cost = p_cost where id = p_product and bar_id = c.bid;
end $function$
;

-- public.gb_push_register(p_endpoint text, p_p256dh text, p_auth text, p_ua text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_push_register(p_endpoint text, p_p256dh text, p_auth text, p_ua text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record;
begin
  select * into c from gb_private.ctx();
  if coalesce(p_endpoint, '') !~ '^https://' or coalesce(p_p256dh, '') = '' or coalesce(p_auth, '') = '' then raise exception 'Abonnement aux notifications invalide.'; end if;
  insert into public.push_subscriptions(bar_id, staff_id, endpoint, p256dh, auth, ua) values (c.bid, c.sid, p_endpoint, p_p256dh, p_auth, left(p_ua, 200))
  on conflict (endpoint) do update set bar_id = excluded.bar_id, staff_id = excluded.staff_id, p256dh = excluded.p256dh, auth = excluded.auth, ua = excluded.ua, created_at = now();
end $function$
;

-- public.gb_push_unregister(p_endpoint text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_push_unregister(p_endpoint text)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ delete from public.push_subscriptions where endpoint = p_endpoint $function$
;

-- public.gb_reactivation_send(p_message text, p_files text[], p_contact text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_reactivation_send(p_message text, p_files text[] DEFAULT NULL::text[], p_contact text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; b public.bars; th uuid; f text; msg text := left(trim(coalesce(p_message, '')), 2000);
begin
  perform set_config('gb.allow_blocked', '1', true);
  select * into c from gb_private.ctx(); perform gb_private.need_manager(c.srole);
  select * into b from public.bars where id = c.bid;
  if not b.suspended then raise exception 'Ce bar n''est pas suspendu.'; end if;
  if msg = '' and coalesce(array_length(p_files, 1), 0) = 0 then raise exception 'Écrivez un message ou ajoutez une preuve.'; end if;
  if coalesce(array_length(p_files, 1), 0) > 5 then raise exception '5 fichiers au maximum par envoi.'; end if;
  foreach f in array coalesce(p_files, '{}') loop
    if f !~ ('^' || c.bid::text || '/reactivation-[0-9]+-[0-9]+\.(jpg|jpeg|png|webp|pdf)$') then raise exception 'Fichier non valide.'; end if;
  end loop;
  select id into th from public.support_threads where bar_id = c.bid and kind = 'reactivation' and status <> 'resolu' order by created_at desc limit 1;
  if th is null then
    insert into public.support_threads(bar_id, staff_id, status, urgence, kind, summary, contact)
    values (c.bid, c.sid, 'transmis', 'urgente', 'reactivation', 'Demande de réactivation : bar suspendu' || coalesce(' (motif : ' || b.suspend_reason || ')', ''), nullif(trim(coalesce(p_contact, '')), ''))
    returning id into th;
  end if;
  insert into public.support_messages(thread_id, sender, body, files) values (th, 'client', coalesce(nullif(msg, ''), 'Preuves jointes.'), nullif(p_files, '{}'));
  update public.support_threads set status = 'transmis', urgence = 'urgente', last_msg_at = now(), admin_seen_at = null,
    contact = coalesce(nullif(trim(coalesce(p_contact, '')), ''), contact) where id = th;
  insert into public.platform_log(admin_id, action, bar_id, data) values (null, 'reactivation_demandee', c.bid, jsonb_build_object('par', c.sname, 'fichiers', coalesce(array_length(p_files, 1), 0)));
  return th;
end $function$
;

-- public.gb_reactivation_state() · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_reactivation_state()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; b public.bars; t public.support_threads; mgr boolean;
begin
  perform set_config('gb.allow_blocked', '1', true);
  select * into c from gb_private.ctx(); select * into b from public.bars where id = c.bid;
  mgr := c.srole in ('pdg', 'directeur');
  if mgr then select * into t from public.support_threads where bar_id = c.bid and kind = 'reactivation' order by created_at desc limit 1; end if;
  return jsonb_build_object('suspended', b.suspended, 'reason', b.suspend_reason, 'since', b.suspended_at,
    'phone', (select phone from public.platform_config where id = 1), 'whatsapp', (select whatsapp from public.platform_config where id = 1),
    'thread', case when t.id is null then null else jsonb_build_object('id', t.id, 'status', t.status, 'created_at', t.created_at,
      'messages', (select coalesce(jsonb_agg(jsonb_build_object('sender', m.sender, 'body', m.body, 'files', m.files, 'at', m.created_at) order by m.id), '[]') from public.support_messages m where m.thread_id = t.id)) end);
end $function$
;

-- public.gb_reappro(p_days integer) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_reappro(p_days integer DEFAULT 7)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record;
begin
  select * into c from gb_private.ctx();
  if c.srole not in ('caisse', 'pdg', 'directeur') then raise exception 'Action réservée à la caisse et à la direction.'; end if;
  return gb_private.reappro(c.bid, p_days);
end $function$
;

-- public.gb_recipe_set(p_dish uuid, p_items jsonb) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_recipe_set(p_dish uuid, p_items jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; d public.products; it jsonb; q numeric; n int := 0; tot numeric;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_stock(c.srole);
  select * into d from public.products where id = p_dish and bar_id = c.bid;
  if not found then raise exception 'Plat introuvable.'; end if;
  delete from public.recipes where dish_id = p_dish;
  for it in select * from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) loop
    q := (it->>'q')::numeric; if q is null or q <= 0 then continue; end if;
    if (it->>'i')::uuid = p_dish then raise exception 'Un plat ne peut pas être son propre ingrédient.'; end if;
    if not exists (select 1 from public.products where id = (it->>'i')::uuid and bar_id = c.bid) then raise exception 'Ingrédient introuvable.'; end if;
    insert into public.recipes(bar_id, dish_id, ingredient_id, qty) values (c.bid, p_dish, (it->>'i')::uuid, q)
    on conflict (dish_id, ingredient_id) do update set qty = excluded.qty;
    n := n + 1;
  end loop;
  select round(sum(r.qty * coalesce(p.cost, 0))) into tot from public.recipes r join public.products p on p.id = r.ingredient_id where r.dish_id = p_dish;
  if coalesce(tot, 0) > 0 then update public.products set cost = tot where id = p_dish; end if;
  perform gb_private.log(c.bid, c.sid, 'recette_modifiee', jsonb_build_object('plat', d.name, 'ingredients', n, 'cout', tot));
end $function$
;

-- public.gb_remit(p_waitress uuid, p_received integer, p_tickets uuid[], p_id uuid) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_remit(p_waitress uuid, p_received integer, p_tickets uuid[] DEFAULT NULL::uuid[], p_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; exp int; n int; d uuid; w text; r public.remittances;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_caisse(c.srole);
  if p_id is not null then
    select * into r from public.remittances where id = p_id and bar_id = c.bid;
    if found then return jsonb_build_object('expected', r.expected, 'received', r.received, 'diff', r.diff, 'tickets', r.ticket_count, 'replay', true); end if;
  end if;
  if p_received is null or p_received < 0 then raise exception 'Saisissez le montant reçu.'; end if;
  select name into w from public.staff where id = p_waitress and bar_id = c.bid;
  if w is null then raise exception 'Serveuse introuvable.'; end if;
  select coalesce(sum(coalesce(received, total)), 0), count(*) into exp, n
  from public.tickets where bar_id = c.bid and waitress_id = p_waitress and status = 'cashed' and pay_method = 'cash'
    and (p_tickets is null or id = any(p_tickets));
  if n = 0 then raise exception 'Aucune espèce à recevoir de %.', w; end if;
  update public.tickets set status = 'paid', paid_at = now(), updated_at = now()
  where bar_id = c.bid and waitress_id = p_waitress and status = 'cashed' and pay_method = 'cash'
    and (p_tickets is null or id = any(p_tickets));
  d := gb_private.current_day(c.bid, c.sid);
  insert into public.remittances(id, bar_id, day_id, waitress_id, expected, received, ticket_count, created_by)
  values (coalesce(p_id, gen_random_uuid()), c.bid, d, p_waitress, exp, p_received, n, c.sid);
  perform gb_private.log(c.bid, c.sid, 'versement', jsonb_build_object('serveuse', w, 'attendu', exp, 'recu', p_received, 'ecart', p_received - exp, 'tickets', n));
  return jsonb_build_object('expected', exp, 'received', p_received, 'diff', p_received - exp, 'tickets', n);
end $function$
;

-- public.gb_report_request() · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_report_request()
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; today date; mon date; r public.weekly_reports; nid uuid;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_manager(c.srole);
  perform gb_private.need_tier(c.bid, 2, 'Le bilan intelligent de la semaine');
  today := gb_private.biz_date();
  mon := date_trunc('week', today)::date;
  if not exists (select 1 from public.service_days where bar_id = c.bid and business_date between mon and today) then
    mon := mon - 7; today := mon + 6;
  end if;
  select * into r from public.weekly_reports where bar_id = c.bid and week_start = mon;
  if found and r.created_at > now() - interval '30 minutes' and r.status <> 'echec' then
    if r.status = 'en_attente' then return r.id; end if;
    raise exception 'Le bilan a été préparé il y a moins de 30 minutes : il est déjà à jour.';
  end if;
  insert into public.weekly_reports(bar_id, week_start, week_end, stats, requested_by)
  values (c.bid, mon, today, gb_private.week_stats(c.bid, mon, today), c.sid)
  on conflict (bar_id, week_start) do update set week_end = excluded.week_end, stats = excluded.stats, summary = null, source = null, model = null,
    status = 'en_attente', error = null, attempts = 0, locked_at = null, requested_by = excluded.requested_by, created_at = now(), ready_at = null
  returning id into nid;
  perform gb_private.log(c.bid, c.sid, 'bilan_demande', jsonb_build_object('semaine', mon));
  perform gb_private.report_kick(nid);
  return nid;
end $function$
;

-- public.gb_resa_save(p_id uuid, p_day date, p_hour text, p_name text, p_phone text, p_people integer, p_table text, p_min integer, p_note text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_resa_save(p_id uuid, p_day date, p_hour text, p_name text, p_phone text, p_people integer, p_table text, p_min integer, p_note text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; nid uuid;
begin
  select * into c from gb_private.ctx();
  if c.srole not in ('caisse', 'pdg', 'directeur') then raise exception 'Les réservations sont gérées par la caisse et la direction.'; end if;
  perform gb_private.need_opt(c.bid, 'f_vip', 'Les réservations');
  if p_day is null or p_day < gb_private.biz_date() then raise exception 'Choisissez une date à venir.'; end if;
  if length(trim(coalesce(p_name, ''))) < 2 then raise exception 'Indiquez le nom du client.'; end if;
  if p_id is null then
    insert into public.reservations(bar_id, day, hour, name, phone, people, table_label, min_spend, note, created_by)
    values (c.bid, p_day, nullif(p_hour, ''), trim(p_name), nullif(trim(coalesce(p_phone, '')), ''), p_people, nullif(trim(coalesce(p_table, '')), ''), coalesce(p_min, 0), nullif(trim(coalesce(p_note, '')), ''), c.sid)
    returning id into nid;
  else
    update public.reservations set day = p_day, hour = nullif(p_hour, ''), name = trim(p_name), phone = nullif(trim(coalesce(p_phone, '')), ''), people = p_people,
      table_label = nullif(trim(coalesce(p_table, '')), ''), min_spend = coalesce(p_min, 0), note = nullif(trim(coalesce(p_note, '')), '')
    where id = p_id and bar_id = c.bid returning id into nid;
    if nid is null then raise exception 'Réservation introuvable.'; end if;
  end if;
  perform gb_private.log(c.bid, c.sid, 'reservation', jsonb_build_object('client', trim(p_name), 'date', p_day, 'table', p_table, 'minimum', p_min));
  return nid;
end $function$
;

-- public.gb_resa_status(p_id uuid, p_status text, p_ticket uuid) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_resa_status(p_id uuid, p_status text, p_ticket uuid DEFAULT NULL::uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; r public.reservations;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_opt(c.bid, 'f_vip', 'Les réservations');
  select * into r from public.reservations where id = p_id and bar_id = c.bid for update; if not found then raise exception 'Réservation introuvable.'; end if;
  if p_status not in ('prevue', 'arrivee', 'terminee', 'annulee', 'absente') then raise exception 'Statut inconnu.'; end if;
  if c.srole = 'serveuse' then
    if p_status <> 'arrivee' or p_ticket is null then raise exception 'La serveuse ouvre seulement le ticket de la table réservée.'; end if;
    if not exists (select 1 from public.tickets where id = p_ticket and bar_id = c.bid and waitress_id = c.sid) then raise exception 'Ticket introuvable.'; end if;
  elsif c.srole not in ('caisse', 'pdg', 'directeur') then raise exception 'Action non autorisée.'; end if;
  if p_ticket is not null and not exists (select 1 from public.tickets where id = p_ticket and bar_id = c.bid) then raise exception 'Ticket introuvable.'; end if;
  update public.reservations set status = p_status, ticket_id = coalesce(p_ticket, ticket_id) where id = r.id;
  perform gb_private.log(c.bid, c.sid, 'reservation_' || p_status, jsonb_build_object('client', r.name, 'table', r.table_label));
end $function$
;

-- public.gb_revenue() · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_revenue()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; m date := date_trunc('month', gb_private.biz_date())::date;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_pdg(c.srole);
  return jsonb_build_object(
    'months', coalesce((select jsonb_agg(x order by x.month desc) from (
        select to_char(date_trunc('month', d.business_date), 'YYYY-MM') as month,
               sum(t.total) filter (where t.status in ('cashed','paid')) as total,
               sum(t.total) filter (where t.status = 'paid') as paid,
               count(*) filter (where t.status in ('cashed','paid')) as tickets
        from public.tickets t join public.service_days d on d.id = t.day_id
        where t.bar_id = c.bid and d.business_date >= (m - interval '11 months')
        group by 1) x), '[]'::jsonb),
    'days', coalesce((select jsonb_agg(y order by y.day desc) from (
        select d.business_date as day, sum(t.total) filter (where t.status in ('cashed','paid')) as total,
               count(*) filter (where t.status in ('cashed','paid')) as tickets
        from public.tickets t join public.service_days d on d.id = t.day_id
        where t.bar_id = c.bid and d.business_date >= m group by 1) y), '[]'::jsonb),
    'waitresses', coalesce((select jsonb_agg(z order by z.total desc) from (
        select s.name, coalesce(sum(t.total) filter (where t.status in ('cashed','paid')), 0) as total,
               count(*) filter (where t.status in ('cashed','paid')) as tickets
        from public.tickets t join public.service_days d on d.id = t.day_id join public.staff s on s.id = t.waitress_id
        where t.bar_id = c.bid and d.business_date >= m group by s.name) z), '[]'::jsonb),
    'products', coalesce((select jsonb_agg(w order by w.qty desc) from (
        select p.name, sum(i.qty) as qty, sum(i.qty * i.unit_price) as total
        from public.ticket_items i join public.tickets t on t.id = i.ticket_id join public.service_days d on d.id = t.day_id
        join public.products p on p.id = i.product_id
        where t.bar_id = c.bid and d.business_date >= m and t.status in ('cashed','paid') group by p.name) w), '[]'::jsonb)
  );
end $function$
;

-- public.gb_salary_set(p_staff uuid, p_salary integer) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_salary_set(p_staff uuid, p_salary integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_pdg(c.srole); perform gb_private.need_tier(c.bid, 2, 'La paie');
  if coalesce(p_salary, -1) < 0 then raise exception 'Indiquez un salaire valide.'; end if;
  if not exists (select 1 from public.staff where id = p_staff and bar_id = c.bid) then raise exception 'Membre introuvable.'; end if;
  insert into public.staff_salaries(staff_id, bar_id, salary) values (p_staff, c.bid, p_salary)
  on conflict (staff_id) do update set salary = excluded.salary, updated_at = now();
end $function$
;

-- public.gb_shift_bulk(p_from date, p_items jsonb, p_cfg jsonb) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_shift_bulk(p_from date, p_items jsonb, p_cfg jsonb DEFAULT NULL::jsonb)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; it jsonb; k text; dy date; n int := 0;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_manager(c.srole);
  if extract(isodow from p_from) <> 1 then raise exception 'La semaine doit commencer un lundi.'; end if;
  if jsonb_typeof(coalesce(p_items, '[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(p_items, '[]'::jsonb)) > 400 then raise exception 'Planning invalide.'; end if;
  if exists (select 1 from jsonb_array_elements(p_items) x where not exists (select 1 from public.staff s where s.id = (x->>'s')::uuid and s.bar_id = c.bid and s.active)) then
    raise exception 'Un employé du planning est introuvable.'; end if;
  delete from public.shifts where bar_id = c.bid and day between p_from and p_from + 6
    and staff_id in (select distinct (x->>'s')::uuid from jsonb_array_elements(p_items) x);
  for it in select * from jsonb_array_elements(p_items) loop
    k := it->>'k'; dy := (it->>'d')::date;
    if dy < p_from or dy > p_from + 6 then raise exception 'Jour hors de la semaine.'; end if;
    if k not in ('travail', 'repos') then raise exception 'Type de planning inconnu.'; end if;
    if k = 'travail' and (it->>'a' is null or it->>'b' is null) then raise exception 'Horaire incomplet.'; end if;
    insert into public.shifts(bar_id, staff_id, day, kind, start_time, end_time, note, updated_by)
    values (c.bid, (it->>'s')::uuid, dy, k, case when k = 'travail' then (it->>'a')::time end, case when k = 'travail' then (it->>'b')::time end,
            nullif(left(trim(coalesce(it->>'n', '')), 120), ''), c.sid)
    on conflict (staff_id, day) do update set kind = excluded.kind, start_time = excluded.start_time, end_time = excluded.end_time,
      note = excluded.note, updated_by = excluded.updated_by, updated_at = now();
    n := n + 1;
  end loop;
  if p_cfg is not null and jsonb_typeof(p_cfg) = 'object' and length(p_cfg::text) < 4000 then update public.bars set plan_cfg = p_cfg where id = c.bid; end if;
  perform gb_private.log(c.bid, c.sid, 'planning_auto', jsonb_build_object('semaine', p_from, 'creneaux', n));
  return n;
end $function$
;

-- public.gb_shift_copy_week(p_from date, p_to date) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_shift_copy_week(p_from date, p_to date)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; n int;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_manager(c.srole);
  delete from public.shifts where bar_id = c.bid and day >= p_to and day < p_to + 7;
  insert into public.shifts(bar_id, staff_id, day, kind, start_time, end_time, note, updated_by)
  select bar_id, staff_id, day + (p_to - p_from), kind, start_time, end_time, note, c.sid
  from public.shifts sh where sh.bar_id = c.bid and sh.day >= p_from and sh.day < p_from + 7
    and exists (select 1 from public.staff st where st.id = sh.staff_id and st.active);
  get diagnostics n = row_count;
  perform gb_private.log(c.bid, c.sid, 'planning_copie', jsonb_build_object('de', p_from, 'vers', p_to, 'creneaux', n));
  return n;
end $function$
;

-- public.gb_shift_set(p_staff uuid, p_day date, p_kind text, p_start time without time zone, p_end time without time zone, p_note text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_shift_set(p_staff uuid, p_day date, p_kind text, p_start time without time zone, p_end time without time zone, p_note text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; s public.staff;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_manager(c.srole);
  select * into s from public.staff where id = p_staff and bar_id = c.bid and active;
  if not found then raise exception 'Membre introuvable.'; end if;
  if p_kind = 'aucun' then delete from public.shifts where staff_id = p_staff and day = p_day; return; end if;
  if p_kind not in ('travail','repos') then raise exception 'Type de planning inconnu.'; end if;
  if p_kind = 'travail' and (p_start is null or p_end is null) then raise exception 'Indiquez l''heure de début et de fin.'; end if;
  insert into public.shifts(bar_id, staff_id, day, kind, start_time, end_time, note, updated_by)
  values (c.bid, p_staff, p_day, p_kind, case when p_kind = 'travail' then p_start end, case when p_kind = 'travail' then p_end end, nullif(trim(coalesce(p_note, '')), ''), c.sid)
  on conflict (staff_id, day) do update set kind = excluded.kind, start_time = excluded.start_time, end_time = excluded.end_time,
    note = excluded.note, updated_by = excluded.updated_by, updated_at = now();
end $function$
;

-- public.gb_staff_head(p_staff uuid, p_on boolean) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_staff_head(p_staff uuid, p_on boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; s public.staff;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_manager(c.srole);
  select * into s from public.staff where id = p_staff and bar_id = c.bid and active;
  if not found then raise exception 'Membre introuvable.'; end if;
  if coalesce(p_on, false) and s.role <> 'serveuse' then raise exception 'Seule une serveuse peut être cheffe de salle.'; end if;
  update public.staff set head = coalesce(p_on, false) where id = p_staff;
  perform gb_private.log(c.bid, c.sid, 'cheffe_de_salle', jsonb_build_object('nom', s.name, 'active', coalesce(p_on, false)));
end $function$
;

-- public.gb_staff_set_pin(p_staff uuid, p_pin text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_staff_set_pin(p_staff uuid, p_pin text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; s public.staff;
begin
  select * into c from gb_private.ctx();
  select * into s from public.staff where id = p_staff and bar_id = c.bid;
  if not found then raise exception 'Membre introuvable.'; end if;
  if p_staff <> c.sid then
    perform gb_private.need_manager(c.srole);
    if c.srole = 'directeur' and s.role in ('pdg','directeur') then raise exception 'Seul le PDG peut changer le PIN d''un directeur.'; end if;
    if s.role = 'pdg' then raise exception 'Le PIN du PDG ne peut être changé que par lui-même.'; end if;
  end if;
  perform gb_private.check_pin_format(p_pin);
  insert into gb_private.staff_pins(staff_id, pin_hash) values (p_staff, extensions.crypt(p_pin, extensions.gen_salt('bf')))
  on conflict (staff_id) do update set pin_hash = excluded.pin_hash, failed_attempts = 0, locked_until = null;
  perform gb_private.log(c.bid, c.sid, 'pin_change', jsonb_build_object('membre', s.name));
end $function$
;

-- public.gb_staff_stats(p_month text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_staff_stats(p_month text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; m0 date; m1 date;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_manager(c.srole);
  m0 := to_date(coalesce(p_month, to_char(gb_private.biz_date(), 'YYYY-MM')) || '-01', 'YYYY-MM-DD'); m1 := (m0 + interval '1 month')::date;
  return coalesce((select jsonb_agg(x order by x.role, x.name) from (
    select s.id, s.name, s.role, s.active,
      (select count(*) from public.shifts sh where sh.staff_id = s.id and sh.kind = 'travail' and sh.day >= m0 and sh.day < m1) as jours_prevus,
      (select count(*) from public.attendance a where a.staff_id = s.id and a.day >= m0 and a.day < m1 and a.status in ('present','retard')) as presents,
      (select count(*) from public.attendance a where a.staff_id = s.id and a.day >= m0 and a.day < m1 and a.status = 'retard') as retards,
      (select coalesce(sum(late_minutes), 0) from public.attendance a where a.staff_id = s.id and a.day >= m0 and a.day < m1) as minutes_retard,
      (select count(*) from public.attendance a where a.staff_id = s.id and a.day >= m0 and a.day < m1 and a.status = 'absent') as absences,
      (select count(*) from public.attendance a where a.staff_id = s.id and a.day >= m0 and a.day < m1 and a.status = 'permission') as permissions,
      (select count(*) from public.tickets t join public.service_days d on d.id = t.day_id where t.waitress_id = s.id and t.status in ('cashed','paid') and d.business_date >= m0 and d.business_date < m1) as tickets,
      (select coalesce(sum(t.total), 0) from public.tickets t join public.service_days d on d.id = t.day_id where t.waitress_id = s.id and t.status in ('cashed','paid') and d.business_date >= m0 and d.business_date < m1) as ventes,
      (select coalesce(sum(r.diff), 0) from public.remittances r join public.service_days d on d.id = r.day_id where r.waitress_id = s.id and d.business_date >= m0 and d.business_date < m1) as ecart_caisse
    from public.staff s where s.bar_id = c.bid) x), '[]'::jsonb);
end $function$
;

-- public.gb_staff_update(p_staff uuid, p_name text, p_role text, p_active boolean) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_staff_update(p_staff uuid, p_name text, p_role text, p_active boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; s public.staff; busy int; nr text;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_manager(c.srole);
  select * into s from public.staff where id = p_staff and bar_id = c.bid for update;
  if not found then raise exception 'Membre introuvable.'; end if;
  nr := coalesce(p_role, s.role);
  if p_staff = c.sid and (coalesce(p_active, true) = false or nr <> s.role) then raise exception 'Vous ne pouvez ni changer votre propre rôle ni vous désactiver.'; end if;
  if c.srole = 'directeur' and p_staff <> c.sid and (s.role in ('pdg','directeur') or nr in ('pdg','directeur')) then raise exception 'Seul le PDG peut gérer un directeur.'; end if;
  if s.role = 'pdg' and p_staff <> c.sid then raise exception 'Le compte du PDG ne peut être modifié que par lui-même.'; end if;
  if nr = 'pdg' and s.role <> 'pdg' then raise exception 'Il ne peut y avoir qu''un seul PDG.'; end if;
  if coalesce(p_active, s.active) and (not s.active or nr <> s.role) then perform gb_private.check_staff_limit(c.bid, nr, p_staff); end if;
  if coalesce(p_active, true) = false and s.active then
    select count(*) into busy from public.tickets where waitress_id = p_staff and status in ('draft','sent','cashed');
    if busy > 0 then raise exception '% a encore % ticket(s) non soldé(s).', s.name, busy; end if;
    if exists (select 1 from public.holdings where waitress_id = p_staff and qty <> 0) then raise exception 'Reprenez d''abord les bouteilles en main de %.', s.name; end if;
  end if;
  update public.staff set name = coalesce(nullif(trim(p_name), ''), name), role = nr, active = coalesce(p_active, active) where id = p_staff;
  perform gb_private.log(c.bid, c.sid, 'equipe_modifiee', jsonb_build_object('membre', s.name, 'nom', coalesce(nullif(trim(p_name), ''), s.name), 'role', nr, 'actif', coalesce(p_active, s.active)));
exception when unique_violation then raise exception 'Ce nom est déjà utilisé dans l''équipe.';
end $function$
;

-- public.gb_sub_request(p_plan text, p_months integer, p_method text, p_reference text, p_proof text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_sub_request(p_plan text, p_months integer, p_method text, p_reference text, p_proof text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; price int; total int; v_id uuid; b public.bars; trial timestamptz;
begin
  perform set_config('gb.allow_blocked', '1', true);
  select * into c from gb_private.ctx(); perform gb_private.need_pdg(c.srole);
  perform set_config('gb.allow_blocked', '', true);
  select * into b from public.bars where id = c.bid;
  if b.suspended then raise exception 'Ce bar est suspendu par BISMO Agency. Contactez BISMO Agency.'; end if;
  price := case when p_plan in ('bar', 'resto', 'lounge') then gb_private.plan_price(p_plan) end;
  if price is null then raise exception 'Formule inconnue.'; end if;
  if p_months not in (1, 3, 6, 12) then raise exception 'Durée invalide.'; end if;
  if p_method not in ('orange', 'mtn') then raise exception 'Mode de paiement inconnu.'; end if;
  if length(trim(coalesce(p_reference, ''))) < 4 and p_proof is null then raise exception 'Collez la référence du SMS ou ajoutez la capture du SMS.'; end if;
  if exists (select 1 from public.subscriptions where bar_id = c.bid and status = 'en_attente') then raise exception 'Un paiement est déjà en cours de vérification.'; end if;
  if p_proof is not null and (storage.foldername(p_proof))[1] <> c.bid::text then raise exception 'Capture invalide.'; end if;
  total := price * case when p_months = 12 then 10 else p_months end;
  insert into public.subscriptions(bar_id, plan, months, amount, method, reference, proof_path, pay_ref, requested_by)
  values (c.bid, p_plan, p_months, total, p_method, coalesce(nullif(trim(p_reference), ''), '(capture jointe)'), p_proof, 'GB-' || b.code, c.sid) returning subscriptions.id into v_id;
  trial := now() + interval '72 hours';
  update public.bars set plan_trial_until = trial, trial_plan = p_plan where id = c.bid;
  perform gb_private.log(c.bid, c.sid, 'abonnement_demande', jsonb_build_object('formule', p_plan, 'mois', p_months, 'montant', total));
  return jsonb_build_object('id', v_id, 'amount', total, 'trial_until', trial);
end $function$
;

-- public.gb_ticket_cash(p_ticket uuid, p_method text, p_received integer) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_ticket_cash(p_ticket uuid, p_method text, p_received integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; t public.tickets; r int; owner_role text; d uuid;
begin
  select * into c from gb_private.ctx();
  select * into t from public.tickets where id = p_ticket and bar_id = c.bid for update;
  if not found then raise exception 'Ticket introuvable.'; end if;
  if c.srole <> 'caisse' and t.waitress_id <> c.sid then raise exception 'Ce ticket appartient à une autre serveuse.'; end if;
  if t.status in ('cashed','paid') then return; end if;
  if t.status = 'draft' and t.total > 0 then
    select role into owner_role from public.staff where id = t.waitress_id;
    if owner_role = 'caisse' then t.status := 'sent'; update public.tickets set status = 'sent', sent_at = now() where id = p_ticket;
      perform gb_private.kitchen_send(p_ticket, c.sid); end if;
  end if;
  if t.status <> 'sent' then raise exception 'Envoyez d''abord la commande à la caisse.'; end if;
  if t.cancel_requested then raise exception 'Une annulation est en attente sur ce ticket.'; end if;
  if p_method not in ('cash','momo') then raise exception 'Mode de paiement inconnu.'; end if;
  if p_method = 'cash' then
    r := coalesce(p_received, t.total);
    if r < t.total then raise exception 'Le montant reçu (% FCFA) est inférieur au total (% FCFA).', r, t.total; end if;
    if r > t.total + 100000 then raise exception 'Montant reçu invraisemblable.'; end if;
  else
    r := t.total;
  end if;
  select role into owner_role from public.staff where id = t.waitress_id;
  update public.tickets set status = case when owner_role = 'caisse' then 'paid' else 'cashed' end,
    pay_method = p_method, received = r, change_due = r - t.total,
    change_status = case when r > t.total then 'pending' else 'none' end,
    cashed_at = now(), paid_at = case when owner_role = 'caisse' then now() end, updated_at = now()
  where id = p_ticket;
  if owner_role = 'caisse' and p_method = 'cash' then
    d := gb_private.current_day(c.bid, c.sid);
    insert into public.remittances(bar_id, day_id, waitress_id, expected, received, ticket_count, created_by)
    values (c.bid, d, t.waitress_id, r, r, 1, c.sid);
  end if;
end $function$
;

-- public.gb_ticket_create(p_id uuid, p_client text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_ticket_create(p_id uuid, p_client text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; n int; d uuid; ex public.tickets;
begin
  select * into c from gb_private.ctx();
  p_client := nullif(trim(p_client), '');
  if p_client is null then raise exception 'Indiquez le nom du client ou un repère de table.'; end if;
  p_id := coalesce(p_id, gen_random_uuid());
  select * into ex from public.tickets where id = p_id;
  if found then
    if ex.waitress_id <> c.sid then raise exception 'Conflit de ticket.'; end if;
    return p_id;
  end if;
  d := gb_private.current_day(c.bid, c.sid);
  update public.bars set next_ticket = next_ticket + 1 where id = c.bid returning next_ticket - 1 into n;
  insert into public.tickets(id, bar_id, day_id, number, waitress_id, client_label)
  values (p_id, c.bid, d, n, c.sid, left(p_client, 40));
  return p_id;
end $function$
;

-- public.gb_ticket_credit(p_ticket uuid, p_client uuid) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_ticket_credit(p_ticket uuid, p_client uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; t public.tickets; k public.credit_clients;
begin
  select * into c from gb_private.ctx();
  perform gb_private.need_opt(c.bid, 'f_ardoise', 'L''ardoise');
  select * into t from public.tickets where id = p_ticket and bar_id = c.bid for update;
  if not found then raise exception 'Ticket introuvable.'; end if;
  if t.waitress_id <> c.sid then raise exception 'Ce ticket appartient à une autre serveuse.'; end if;
  if t.status <> 'sent' then raise exception 'Envoyez d''abord la commande à la caisse.'; end if;
  if t.cancel_requested then raise exception 'Une annulation est en attente sur ce ticket.'; end if;
  if t.total <= 0 then raise exception 'Ticket vide.'; end if;
  select * into k from public.credit_clients where id = p_client and bar_id = c.bid and active;
  if not found then raise exception 'Ce client n''a pas d''ardoise ouverte.'; end if;
  update public.tickets set status = 'cashed', pay_method = 'credit', credit_client = k.id, received = t.total, change_due = 0, change_status = 'none',
    cashed_at = now(), updated_at = now() where id = p_ticket;
end $function$
;

-- public.gb_ticket_delete(p_ticket uuid) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_ticket_delete(p_ticket uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; t public.tickets;
begin
  select * into c from gb_private.ctx();
  select * into t from public.tickets where id = p_ticket and bar_id = c.bid for update;
  if not found then raise exception 'Ticket introuvable.'; end if;
  if t.status = 'cancelled' then return 'cancelled'; end if;
  if c.srole in ('caisse','pdg') then
    perform gb_private.cancel_ticket(p_ticket, c.sid); return 'cancelled';
  end if;
  if t.waitress_id <> c.sid then raise exception 'Ce ticket appartient à une autre serveuse.'; end if;
  if t.status = 'draft' then
    perform gb_private.cancel_ticket(p_ticket, c.sid); return 'cancelled';
  elsif t.status = 'sent' then
    update public.tickets set cancel_requested = true, updated_at = now() where id = p_ticket;
    perform gb_private.log(c.bid, c.sid, 'annulation_demandee', jsonb_build_object('ticket', t.number, 'client', t.client_label, 'total', t.total));
    return 'requested';
  else
    raise exception 'Ticket déjà encaissé : seule la caisse peut le supprimer.';
  end if;
end $function$
;

-- public.gb_ticket_reject_cancel(p_ticket uuid) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_ticket_reject_cancel(p_ticket uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; t public.tickets;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_caisse(c.srole);
  update public.tickets set cancel_requested = false, updated_at = now() where id = p_ticket and bar_id = c.bid returning * into t;
  if t.id is not null then
    perform gb_private.log(c.bid, c.sid, 'annulation_refusee', jsonb_build_object('ticket', t.number, 'client', t.client_label));
  end if;
end $function$
;

-- public.gb_ticket_reopen(p_ticket uuid) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_ticket_reopen(p_ticket uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; t public.tickets;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_caisse(c.srole);
  select * into t from public.tickets where id = p_ticket and bar_id = c.bid for update;
  if not found then raise exception 'Ticket introuvable.'; end if;
  if t.status in ('cashed', 'paid') then raise exception 'Commande déjà payée : elle est close. Pour une nouvelle consommation, même à la même table, la serveuse ouvre un nouveau ticket. Erreur de saisie : supprimez le ticket (trace au journal) et refaites-le.'; end if;
  raise exception 'Seul un ticket encaissé pouvait être rouvert : cette fonction n''est plus utilisée.';
end $function$
;

-- public.gb_ticket_send(p_ticket uuid) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_ticket_send(p_ticket uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; t public.tickets;
begin
  select * into c from gb_private.ctx();
  select * into t from public.tickets where id = p_ticket and bar_id = c.bid for update;
  if not found then raise exception 'Ticket introuvable.'; end if;
  if c.srole <> 'caisse' and t.waitress_id <> c.sid then raise exception 'Ce ticket appartient à une autre serveuse.'; end if;
  if t.status <> 'draft' then return; end if;
  if t.total <= 0 then raise exception 'Ajoutez au moins une boisson avant d''envoyer.'; end if;
  update public.tickets set status = 'sent', sent_at = now(), updated_at = now() where id = p_ticket;
  perform gb_private.kitchen_send(p_ticket, c.sid);
end $function$
;

-- public.gb_ticket_served(p_ticket uuid) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_ticket_served(p_ticket uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; t public.tickets;
begin
  select * into c from gb_private.ctx();
  select * into t from public.tickets where id = p_ticket and bar_id = c.bid for update;
  if not found then raise exception 'Ticket introuvable.'; end if;
  if t.waitress_id <> c.sid then raise exception 'Seule la serveuse du ticket confirme le service.'; end if;
  if t.status not in ('sent','cashed','paid') then raise exception 'Envoyez d''abord la commande à la caisse.'; end if;
  update public.tickets set served_at = coalesce(served_at, now()), updated_at = now() where id = p_ticket;
end $function$
;

-- public.gb_ticket_set_qty(p_ticket uuid, p_product uuid, p_qty integer) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_ticket_set_qty(p_ticket uuid, p_product uuid, p_qty integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; t public.tickets; p public.products; cur int; d int; owner_role text; dish boolean;
begin
  select * into c from gb_private.ctx();
  select * into t from public.tickets where id = p_ticket and bar_id = c.bid for update;
  if not found then raise exception 'Ticket introuvable.'; end if;
  if t.waitress_id <> c.sid then
    if c.srole = 'caisse' then raise exception 'La caisse ne peut pas modifier la commande d''une serveuse. Seule la serveuse corrige sa commande.'; end if;
    raise exception 'Ce ticket appartient à une autre serveuse.';
  end if;
  if t.status not in ('draft','sent') then raise exception 'Ticket déjà encaissé : il est verrouillé.'; end if;
  p_qty := greatest(0, coalesce(p_qty, 0));
  if p_qty > 200 then raise exception 'Quantité trop élevée.'; end if;
  select * into p from public.products where id = p_product and bar_id = c.bid;
  if not found then raise exception 'Produit introuvable.'; end if;
  select qty into cur from public.ticket_items where ticket_id = p_ticket and product_id = p_product;
  cur := coalesce(cur, 0); d := p_qty - cur;
  if d = 0 then return; end if;
  if cur = 0 and not p.active then raise exception 'Ce produit n''est plus disponible.'; end if;
  dish := gb_private.is_dish(p_product);
  if dish and t.status = 'sent' and d < 0 then perform gb_private.kitchen_reduce(p_ticket, p_product, -d, c.sid); end if;
  if p_qty = 0 then
    delete from public.ticket_items where ticket_id = p_ticket and product_id = p_product;
  elsif cur = 0 then
    insert into public.ticket_items(ticket_id, product_id, bar_id, qty, unit_price) values (p_ticket, p_product, c.bid, p_qty, gb_private.price_now(c.bid, p_product));
  else
    update public.ticket_items set qty = p_qty where ticket_id = p_ticket and product_id = p_product;
  end if;
  if dish then
    if t.status = 'sent' and d > 0 then perform gb_private.kitchen_take(p_ticket, p_product, d, c.sid); end if;
  else
    select role into owner_role from public.staff where id = t.waitress_id;
    if owner_role = 'caisse' then
      update public.products set stock = stock - d where id = p_product;
    else
      insert into public.holdings(bar_id, waitress_id, product_id, qty) values (c.bid, t.waitress_id, p_product, -d)
      on conflict (waitress_id, product_id) do update set qty = public.holdings.qty - d;
    end if;
  end if;
  update public.tickets set
    total = (select coalesce(sum(qty * unit_price), 0) from public.ticket_items where ticket_id = p_ticket),
    corrections = corrections + case when t.status = 'sent' and d < 0 then 1 else 0 end,
    updated_at = now()
  where id = p_ticket;
  if t.status = 'sent' then
    perform gb_private.log(c.bid, c.sid, 'ticket_modifie',
      jsonb_build_object('ticket', t.number, 'client', t.client_label, 'produit', p.name, 'variation', d));
  end if;
end $function$
;

-- public.gb_ticket_transfer(p_ticket uuid, p_to uuid) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_ticket_transfer(p_ticket uuid, p_to uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; t public.tickets; d public.staff; f text;
begin
  select * into c from gb_private.ctx();
  select * into t from public.tickets where id = p_ticket and bar_id = c.bid for update;
  if not found then raise exception 'Ticket introuvable.'; end if;
  if t.status not in ('draft', 'sent') then raise exception 'Cette table est déjà encaissée : la serveuse verse d''abord l''argent à la caisse.'; end if;
  select * into d from public.staff where id = p_to and bar_id = c.bid and active and role = 'serveuse';
  if not found then raise exception 'Serveuse introuvable.'; end if;
  if d.id = t.waitress_id then raise exception 'Cette table est déjà à %.', d.name; end if;
  if not (c.srole in ('caisse', 'directeur', 'pdg') or gb_private.is_head() or t.waitress_id = c.sid) then
    raise exception 'Seules la cheffe de salle, la caisse ou la serveuse de la table peuvent la confier.'; end if;
  select name into f from public.staff where id = t.waitress_id;
  update public.tickets set waitress_id = p_to, updated_at = now() where id = p_ticket;
  update public.kitchen_orders set waitress_id = p_to where ticket_id = p_ticket and status in ('attente', 'prep', 'pret');
  perform gb_private.log(c.bid, c.sid, 'table_transferee', jsonb_build_object('ticket', t.number, 'client', t.client_label, 'de', f, 'vers', d.name));
end $function$
;

-- public.gb_vigilance(p_days integer) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_vigilance(p_days integer DEFAULT 14)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; td date := gb_private.biz_date();
begin
  select * into c from gb_private.ctx(); perform gb_private.need_manager(c.srole); perform gb_private.need_tier(c.bid, 2, 'Le contrôle anti-vol');
  p_days := least(greatest(coalesce(p_days, 14), 1), 60);
  return gb_private.vigilance(c.bid, td - p_days + 1, td);
end $function$
;

-- public.gb_voucher_check(p_code text) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_voucher_check(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; v jsonb; k text := upper(trim(p_code));
begin
  select * into c from gb_private.ctx(); perform gb_private.need_caisse(c.srole);
  if k ~ '^B-?[0-9]+$' then k := 'B-' || lpad(regexp_replace(k, '[^0-9]', '', 'g'), 4, '0'); end if;
  select to_jsonb(x) || jsonb_build_object('waitress_name', s.name) into v
  from public.vouchers x left join public.staff s on s.id = x.waitress_id
  where x.bar_id = c.bid and (x.code = k or x.number = k);
  perform gb_private.log(c.bid, c.sid, 'bon_verifie', jsonb_build_object('code', k, 'trouve', v is not null));
  return v;
end $function$
;

-- public.gb_voucher_issue(p_ticket uuid) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_voucher_issue(p_ticket uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; t public.tickets; v public.vouchers; n int; k text;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_caisse(c.srole);
  select * into t from public.tickets where id = p_ticket and bar_id = c.bid for update;
  if not found then raise exception 'Ticket introuvable.'; end if;
  if t.status <> 'paid' or t.change_status <> 'pending' then raise exception 'Validez d''abord le versement de la serveuse.'; end if;
  update public.bars set next_voucher = next_voucher + 1 where id = c.bid returning next_voucher - 1 into n;
  loop
    k := gb_private.rand_code(4) || '-' || gb_private.rand_code(4);
    exit when not exists (select 1 from public.vouchers where code = k);
  end loop;
  insert into public.vouchers(bar_id, number, code, amount, client_label, waitress_id, ticket_id, issued_by)
  values (c.bid, 'B-' || lpad(n::text, 4, '0'), k, t.change_due, t.client_label, t.waitress_id, t.id, c.sid) returning * into v;
  update public.tickets set change_status = 'voucher', voucher_id = v.id, updated_at = now() where id = p_ticket;
  perform gb_private.log(c.bid, c.sid, 'bon_emis', jsonb_build_object('bon', v.number, 'montant', v.amount, 'client', v.client_label));
  return to_jsonb(v);
end $function$
;

-- public.gb_voucher_use(p_voucher uuid) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_voucher_use(p_voucher uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; v public.vouchers;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_caisse(c.srole);
  update public.vouchers set status = 'used', used_at = now(), used_by = c.sid
  where id = p_voucher and bar_id = c.bid and status = 'active' returning * into v;
  if v.id is null then raise exception 'Ce bon n''est plus valable.'; end if;
  perform gb_private.log(c.bid, c.sid, 'bon_utilise', jsonb_build_object('bon', v.number, 'montant', v.amount));
end $function$
;

-- public.gb_wa_link_start() · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_wa_link_start()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; k text; num text;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_manager(c.srole); perform gb_private.need_tier(c.bid, 2, 'L''agent WhatsApp');
  select gb_private.wa_phone(whatsapp) into num from public.platform_config where id = 1 and wa_on;
  if num is null then raise exception 'Le WhatsApp de GesCo n''est pas encore en service.'; end if;
  delete from public.wa_link_codes where staff_id = c.sid or expires_at < now();
  loop
    k := lpad((floor(random() * 1000000))::int::text, 6, '0');
    exit when not exists (select 1 from public.wa_link_codes where code = k);
  end loop;
  insert into public.wa_link_codes(code, staff_id, expires_at) values (k, c.sid, now() + interval '30 minutes');
  return jsonb_build_object('code', k, 'texte', 'GESCO ' || k, 'numero', num, 'expire', now() + interval '30 minutes');
end $function$
;

-- public.gb_wa_settings(p_notify boolean, p_unlink boolean) · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_wa_settings(p_notify boolean DEFAULT NULL::boolean, p_unlink boolean DEFAULT false)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_manager(c.srole);
  if p_unlink then
    delete from public.wa_links where staff_id = c.sid;
    perform gb_private.log(c.bid, c.sid, 'whatsapp_delie', '{}'::jsonb);
  elsif p_notify is not null then
    update public.wa_links set notify = p_notify where staff_id = c.sid;
  end if;
end $function$
;

-- public.gb_wa_status() · exécutable par : authenticated
CREATE OR REPLACE FUNCTION public.gb_wa_status()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; l public.wa_links; pc public.platform_config;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_manager(c.srole);
  select * into l from public.wa_links where staff_id = c.sid;
  select * into pc from public.platform_config where id = 1;
  return jsonb_build_object('actif', coalesce(pc.wa_on, false) and gb_private.wa_phone(pc.whatsapp) is not null,
    'formule', coalesce(gb_private.plan_tier(c.bid), 9) >= 2,
    'lie', l.phone is not null, 'numero', case when l.phone is not null then '+' || left(l.phone, 3) || ' ••• ' || right(l.phone, 4) end,
    'alertes', coalesce(l.notify, true), 'depuis', l.linked_at, 'numero_gesco', gb_private.wa_phone(pc.whatsapp));
end $function$
;

-- ── Déclencheurs ──
CREATE TRIGGER bars_keep_prev_until BEFORE UPDATE OF plan_until ON public.bars FOR EACH ROW EXECUTE FUNCTION gb_private.bars_keep_prev_until();
CREATE TRIGGER bars_tier_guard BEFORE UPDATE OF plan, plan_until, plan_trial_until, trial_plan, kitchen_on ON public.bars FOR EACH ROW EXECUTE FUNCTION gb_private.bars_tier_guard();
CREATE TRIGGER push_handover AFTER INSERT ON public.cash_handovers FOR EACH ROW EXECUTE FUNCTION gb_private.push_handover();
CREATE TRIGGER push_kitchen AFTER INSERT OR UPDATE ON public.kitchen_orders FOR EACH ROW EXECUTE FUNCTION gb_private.push_kitchen();
CREATE TRIGGER push_leave AFTER INSERT ON public.leave_requests FOR EACH ROW EXECUTE FUNCTION gb_private.push_leave();
CREATE TRIGGER po_empties_out AFTER UPDATE OF status ON public.purchase_orders FOR EACH ROW EXECUTE FUNCTION gb_private.po_empties_out();
CREATE TRIGGER push_dayclose AFTER UPDATE ON public.service_days FOR EACH ROW EXECUTE FUNCTION gb_private.push_dayclose();
CREATE CONSTRAINT TRIGGER subscriptions_invoice AFTER INSERT OR UPDATE OF status ON public.subscriptions DEFERRABLE INITIALLY DEFERRED FOR EACH ROW WHEN ((new.status = 'validee'::text)) EXECUTE FUNCTION gb_private.invoice_create();
CREATE TRIGGER push_tickets AFTER UPDATE ON public.tickets FOR EACH ROW EXECUTE FUNCTION gb_private.push_tickets();

-- ── Tâches planifiées (pg_cron) ──
-- gesco-bilan-lundi : « 15 5 * * 1 » → select gb_private.report_weekly()
-- gesco-bilan-reprise : « */15 * * * * » → select gb_private.report_retry()
-- gesco-bons-menage : « 40 3 * * * » → select gb_private.bl_cleanup()
-- gesco-factures-reprise : « */10 * * * * » → select gb_private.invoice_retry()
-- gesco-ia-etat : « 23 */6 * * * » → select gb_private.ai_kick()
-- gesco-rappel-versement : « */5 * * * * » → select gb_private.remit_reminders()
-- gesco-wa-abonnement : « 10 8 * * * » → select gb_private.wa_subscription()
-- gesco-wa-alertes : « 40 6 * * * » → select gb_private.wa_morning()
-- gesco-wa-menage : « 50 3 * * * » → select gb_private.wa_cleanup()
-- gesco-wa-reprise : « */20 * * * * » → select gb_private.wa_kick() where exists (select 1 from public.wa_outbox where status = 'en_attente' and attempts < 3 and created_at > now() - interval '2 days')

-- ── Stockage (compartiments) ──
-- bons : privé, 4194304 octets max, types image/jpeg, image/png, image/webp
-- factures : privé, 2097152 octets max, types application/pdf, image/png
-- kyc : privé, 5242880 octets max, types image/jpeg, image/png, image/webp, application/pdf
-- preuves : privé, 5242880 octets max, types image/jpeg, image/png, image/webp, application/pdf
-- produits : public, 2097152 octets max, types image/webp, image/jpeg, image/png
