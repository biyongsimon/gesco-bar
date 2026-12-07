-- 045 · Chaque outil chez la bonne personne, chaque fonction dans la bonne formule (v4.37)
-- 1) Argent du marché : la caissière remet l'argent au cuisinier (sortie du tiroir), le cuisinier saisit ses achats
--    sur cet argent, la caissière reçoit la monnaie rendue (écart tracé). Le PDG et le directeur ne saisissent plus les courses.
-- 2) Stock : le directeur (gérant) gère le stock, les commandes aux fournisseurs et l'inventaire comme la caisse et le PDG.
-- 3) Abonnement : seul le PDG paie et change la formule.
-- 4) Formules : contrôle anti-vol, vue plusieurs établissements, bon de livraison en photo et agent WhatsApp
--    à partir de Snack-Restaurant.

-- ── 1. Argent du marché ──────────────────────────────────────────────────────────────────────────
create table if not exists public.market_advances (
  id uuid primary key default gen_random_uuid(),
  bar_id uuid not null references public.bars(id) on delete cascade,
  cook_id uuid not null references public.staff(id),
  amount int not null check (amount > 0 and amount <= 5000000),
  returned int check (returned >= 0),
  status text not null default 'ouverte' check (status in ('ouverte', 'soldee')),
  created_by uuid references public.staff(id),
  created_at timestamptz not null default now(),
  closed_by uuid references public.staff(id),
  closed_at timestamptz
);
comment on table public.market_advances is 'Argent du marché remis par la caissière au cuisinier (sort du tiroir), puis soldé avec la monnaie rendue.';
create index if not exists market_advances_bar_idx on public.market_advances(bar_id, status, created_at desc);
create unique index if not exists market_advances_one_open on public.market_advances(cook_id) where status = 'ouverte';
alter table public.market_advances enable row level security;

alter table public.expenses add column if not exists advance_id uuid references public.market_advances(id);
create index if not exists expenses_advance_idx on public.expenses(advance_id) where advance_id is not null;
alter table public.expenses drop constraint if exists expenses_method_check;
alter table public.expenses add constraint expenses_method_check check (method in ('cash', 'momo', 'banque', 'tiroir', 'avance'));

-- Espèces sorties du tiroir : achats payés au tiroir + argent du marché remis − monnaie rendue
create or replace function gb_private.tiroir_out(p_bar uuid, p_since timestamptz) returns int
language sql stable security definer set search_path = '' as $$
  select (coalesce((select sum(amount) from public.expenses where bar_id = p_bar and method = 'tiroir' and created_at >= p_since), 0)
        + coalesce((select sum(amount) from public.market_advances where bar_id = p_bar and created_at >= p_since), 0)
        - coalesce((select sum(returned) from public.market_advances where bar_id = p_bar and status = 'soldee' and closed_at >= p_since), 0))::int $$;
revoke all on function gb_private.tiroir_out(uuid, timestamptz) from public, anon, authenticated;

create or replace function gb_private.advance_spent(p_id uuid) returns int
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(amount), 0)::int from public.expenses where advance_id = p_id $$;
revoke all on function gb_private.advance_spent(uuid) from public, anon, authenticated;

create or replace function public.gb_market_advance(p_cook uuid, p_amount int) returns uuid
language plpgsql security definer set search_path = '' as $$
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
end $$;
revoke all on function public.gb_market_advance(uuid, int) from public, anon;
grant execute on function public.gb_market_advance(uuid, int) to authenticated;

create or replace function public.gb_market_advance_close(p_id uuid, p_returned int) returns jsonb
language plpgsql security definer set search_path = '' as $$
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
end $$;
revoke all on function public.gb_market_advance_close(uuid, int) from public, anon;
grant execute on function public.gb_market_advance_close(uuid, int) to authenticated;

-- Le cuisinier saisit ses achats : sur l'argent reçu de la caisse (« avance »), son propre argent ou Mobile Money
create or replace function public.gb_market_add(p_items jsonb, p_method text default null) returns int
language plpgsql security definer set search_path = '' as $$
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
end $$;

create or replace function public.gb_market_list(p_day date default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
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
end $$;

create or replace function public.gb_market_delete(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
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
end $$;

-- ── 2. Stock pour le directeur ───────────────────────────────────────────────────────────────────
create or replace function gb_private.need_stock(r text) returns void
language plpgsql set search_path = '' as $$
begin
  if r is null or r not in ('caisse', 'directeur', 'pdg') then raise exception 'Action réservée à la caisse et à la direction.' using errcode = '42501'; end if;
end $$;
revoke all on function gb_private.need_stock(text) from public, anon, authenticated;

-- ── 3 et 4. Réécritures ciblées des fonctions existantes (même corps, une vérification changée ou ajoutée) ──
do $$
declare f record; def text; nd text;
  swaps constant text[][] := array[
    -- stock : caisse, directeur, PDG
    ['gb_appro', 'gb_private.need_caisse(c.srole)', 'gb_private.need_stock(c.srole)'],
    ['gb_bl_apply', 'gb_private.need_caisse(c.srole)', 'gb_private.need_stock(c.srole)'],
    ['gb_bl_link_po', 'gb_private.need_caisse(c.srole)', 'gb_private.need_stock(c.srole)'],
    ['gb_bl_start', 'perform gb_private.need_caisse(c.srole);', 'perform gb_private.need_stock(c.srole); perform gb_private.need_tier(c.bid, 2, ''Le bon de livraison en photo'');'],
    ['gb_inventory', 'gb_private.need_caisse(c.srole)', 'gb_private.need_stock(c.srole)'],
    ['gb_open_bottle', 'gb_private.need_caisse(c.srole)', 'gb_private.need_stock(c.srole)'],
    ['gb_po_cancel', 'gb_private.need_caisse(c.srole)', 'gb_private.need_stock(c.srole)'],
    ['gb_po_create', 'gb_private.need_caisse(c.srole)', 'gb_private.need_stock(c.srole)'],
    ['gb_po_receive', 'gb_private.need_caisse(c.srole)', 'gb_private.need_stock(c.srole)'],
    ['gb_product_image', 'gb_private.need_caisse(c.srole)', 'gb_private.need_stock(c.srole)'],
    ['gb_product_night', 'gb_private.need_caisse(c.srole)', 'gb_private.need_stock(c.srole)'],
    ['gb_product_rule', 'gb_private.need_caisse(c.srole)', 'gb_private.need_stock(c.srole)'],
    ['gb_product_save', 'gb_private.need_caisse(c.srole)', 'gb_private.need_stock(c.srole)'],
    ['gb_product_set_alert', 'gb_private.need_caisse(c.srole)', 'gb_private.need_stock(c.srole)'],
    ['gb_product_set_cost', 'gb_private.need_caisse(c.srole)', 'gb_private.need_stock(c.srole)'],
    ['gb_recipe_set', 'gb_private.need_caisse(c.srole)', 'gb_private.need_stock(c.srole)'],
    -- abonnement : le PDG seul
    ['gb_sub_request', 'perform gb_private.need_manager(c.srole);', 'perform gb_private.need_pdg(c.srole);'],
    ['gb_admin_sub_push_start', 'if not found or s.role not in (''pdg'', ''directeur'') then raise exception ''Réservé au PDG et au directeur.'';',
                                'if not found or s.role <> ''pdg'' then raise exception ''Seul le PDG paie l''''abonnement du bar.'';'],
    -- formules : à partir de Snack-Restaurant
    ['gb_vigilance', 'perform gb_private.need_manager(c.srole);', 'perform gb_private.need_manager(c.srole); perform gb_private.need_tier(c.bid, 2, ''Le contrôle anti-vol'');'],
    ['gb_group_overview', 'if c.srole <> ''pdg'' then raise exception ''Réservé au PDG.''; end if;',
                          'if c.srole <> ''pdg'' then raise exception ''Réservé au PDG.''; end if; perform gb_private.need_tier(c.bid, 2, ''La vue plusieurs établissements'');'],
    ['gb_group_rename', 'if c.srole <> ''pdg'' then raise exception ''Réservé au PDG.''; end if;',
                        'if c.srole <> ''pdg'' then raise exception ''Réservé au PDG.''; end if; perform gb_private.need_tier(c.bid, 2, ''La vue plusieurs établissements'');'],
    ['gb_admin_group_new_bar', 'as (sid uuid, sname text, bid uuid, bname text, gid uuid);', 'as (sid uuid, sname text, bid uuid, bname text, gid uuid); perform gb_private.need_tier(me.bid, 2, ''La vue plusieurs établissements'');'],
    ['gb_admin_group_target', 'as (sid uuid, sname text, bid uuid, bname text, gid uuid);', 'as (sid uuid, sname text, bid uuid, bname text, gid uuid); perform gb_private.need_tier(me.bid, 2, ''La vue plusieurs établissements'');'],
    ['gb_wa_link_start', 'perform gb_private.need_manager(c.srole);', 'perform gb_private.need_manager(c.srole); perform gb_private.need_tier(c.bid, 2, ''L''''agent WhatsApp'');']
  ];
begin
  for i in 1 .. array_length(swaps, 1) loop
    select p.oid into f from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = swaps[i][1];
    if not found then raise exception '045 : fonction % introuvable', swaps[i][1]; end if;
    def := pg_get_functiondef(f.oid);
    if position(swaps[i][2] in def) = 0 then raise exception '045 : vérification attendue absente dans %', swaps[i][1]; end if;
    nd := replace(def, swaps[i][2], swaps[i][3]);
    execute nd;
  end loop;
end $$;

create or replace function public.gb_admin_group_link(p_user uuid, p_bar uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me record;
begin
  select * into me from gb_private.group_caller(p_user) as (sid uuid, sname text, bid uuid, bname text, gid uuid);
  perform gb_private.need_tier(me.bid, 2, 'La vue plusieurs établissements');
  return gb_private.group_attach(p_user, p_bar);
end $$;
revoke all on function public.gb_admin_group_link(uuid, uuid) from public, anon, authenticated;

-- WhatsApp : un bar redescendu en Snack-Bar n'a plus les réponses sur ses chiffres ni les alertes
create or replace function gb_private.wa_who(p_phone text)
returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('staff_id', s.id, 'nom', s.name, 'role', s.role, 'bar_id', b.id, 'bar', b.name, 'group_id', b.group_id, 'notify', l.notify)
  from public.wa_links l join public.staff s on s.id = l.staff_id and s.active join public.bars b on b.id = s.bar_id
  where l.phone = p_phone and s.role in ('pdg', 'directeur') and coalesce(gb_private.plan_tier(b.id), 9) >= 2
$$;
revoke all on function gb_private.wa_who(text) from public, anon, authenticated;

create or replace function gb_private.wa_morning()
returns void
language plpgsql security definer set search_path = '' as $$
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
end $$;
revoke all on function gb_private.wa_morning() from public, anon, authenticated;

create or replace function public.gb_wa_status()
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare c record; l public.wa_links; pc public.platform_config;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_manager(c.srole);
  select * into l from public.wa_links where staff_id = c.sid;
  select * into pc from public.platform_config where id = 1;
  return jsonb_build_object('actif', coalesce(pc.wa_on, false) and gb_private.wa_phone(pc.whatsapp) is not null,
    'formule', coalesce(gb_private.plan_tier(c.bid), 9) >= 2,
    'lie', l.phone is not null, 'numero', case when l.phone is not null then '+' || left(l.phone, 3) || ' ••• ' || right(l.phone, 4) end,
    'alertes', coalesce(l.notify, true), 'depuis', l.linked_at, 'numero_gesco', gb_private.wa_phone(pc.whatsapp));
end $$;
revoke all on function public.gb_wa_status() from public, anon;
grant execute on function public.gb_wa_status() to authenticated;
