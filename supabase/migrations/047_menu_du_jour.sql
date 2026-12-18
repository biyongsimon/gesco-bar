-- 047 · Menu du jour
-- Le cuisinier compose chaque jour le menu (petit-déjeuner, déjeuner, soir) parmi les plats de la carte,
-- avec un nombre de portions facultatif. Tant qu'aucun menu n'est posé pour la journée, tous les plats
-- restent commandables comme avant. Dès qu'un menu existe : seuls ses plats se commandent, une portion
-- se décompte à chaque plat ajouté sur un ticket, et le plat passe « épuisé » à zéro.

create table if not exists public.daily_menu (
  id uuid primary key default gen_random_uuid(),
  bar_id uuid not null references public.bars(id) on delete cascade,
  day date not null,
  product_id uuid not null references public.products(id) on delete cascade,
  services text[] not null default '{matin,midi,soir}',
  portions int,
  epuise boolean not null default false,
  sold_out_at timestamptz,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.staff(id) on delete set null,
  unique (bar_id, day, product_id),
  constraint daily_menu_services check (cardinality(services) between 1 and 3 and services <@ array['matin', 'midi', 'soir']::text[]),
  constraint daily_menu_portions check (portions is null or portions between 0 and 2000)
);
create index if not exists daily_menu_bar_day on public.daily_menu(bar_id, day desc);
alter table public.daily_menu enable row level security;
drop policy if exists dm_read on public.daily_menu;
create policy dm_read on public.daily_menu for select to authenticated using (bar_id = (select gb_private.bar()));
revoke insert, update, delete on public.daily_menu from anon, authenticated;
do $$ begin alter publication supabase_realtime add table public.daily_menu; exception when others then null; end $$;

-- Début et fin de la journée de travail (06:00 → 06:00, heure de Douala), comme gb_private.biz_date()
create or replace function gb_private.menu_used(p_bar uuid, p_product uuid, p_day date) returns int
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(ti.qty), 0)::int
  from public.ticket_items ti join public.tickets t on t.id = ti.ticket_id
  where t.bar_id = p_bar and ti.product_id = p_product and t.status <> 'cancelled'
    and t.created_at >= ((p_day + time '06:00') at time zone 'Africa/Douala')
    and t.created_at < (((p_day + 1) + time '06:00') at time zone 'Africa/Douala')
$$;
revoke all on function gb_private.menu_used(uuid, uuid, date) from public, anon, authenticated;

-- Contrôle à l'ajout d'un plat sur un ticket (appelé avant l'écriture de la ligne)
create or replace function gb_private.menu_check(p_bar uuid, p_product uuid, p_add int) returns void
language plpgsql security definer set search_path = '' as $$
declare d0 date := gb_private.biz_date(); m public.daily_menu; used int; nm text;
begin
  if coalesce(p_add, 0) <= 0 then return; end if;
  if not exists (select 1 from public.daily_menu where bar_id = p_bar and day = d0) then return; end if;
  select name into nm from public.products where id = p_product;
  select * into m from public.daily_menu where bar_id = p_bar and day = d0 and product_id = p_product for update;
  if not found then raise exception '% n''est pas au menu du jour. La cuisine peut l''ajouter dans « Menu du jour ».', nm; end if;
  if m.epuise then raise exception '% est épuisé pour aujourd''hui.', nm; end if;
  if m.portions is null then return; end if;
  used := gb_private.menu_used(p_bar, p_product, d0);
  if used >= m.portions then raise exception '% est épuisé pour aujourd''hui.', nm; end if;
  if used + p_add > m.portions then
    raise exception 'Il ne reste que % portion(s) de %.', m.portions - used, nm;
  end if;
  if used + p_add = m.portions then update public.daily_menu set sold_out_at = coalesce(sold_out_at, now()) where id = m.id; end if;
end $$;
revoke all on function gb_private.menu_check(uuid, uuid, int) from public, anon, authenticated;

-- Le menu du jour, avec les portions déjà commandées (lecture par toute l'équipe du bar)
create or replace function public.gb_menu_today() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare c record; d0 date := gb_private.biz_date();
begin
  select * into c from gb_private.ctx();
  return jsonb_build_object('day', d0, 'hours', coalesce((select b.opts -> 'menu_h' from public.bars b where b.id = c.bid), '[6, 11, 17]'::jsonb),
    'items', coalesce((select jsonb_agg(jsonb_build_object('product_id', m.product_id, 'services', m.services, 'portions', m.portions, 'epuise', m.epuise,
        'sold_out_at', m.sold_out_at, 'used', gb_private.menu_used(c.bid, m.product_id, d0), 'updated_at', m.updated_at) order by m.updated_at)
      from public.daily_menu m where m.bar_id = c.bid and m.day = d0), '[]'::jsonb));
end $$;

-- Poser, modifier ou retirer un plat du menu du jour (cuisinier seul)
create or replace function public.gb_menu_set(p_product uuid, p_services text[], p_portions int, p_epuise boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare c record; d0 date := gb_private.biz_date(); p public.products; old public.daily_menu; used int; sv text[];
begin
  select * into c from gb_private.ctx();
  if c.srole <> 'cuisine' then raise exception 'Seul le cuisinier compose le menu du jour.'; end if;
  perform gb_private.need_tier(c.bid, 2, 'Le menu du jour');
  select * into p from public.products where id = p_product and bar_id = c.bid;
  if not found then raise exception 'Plat introuvable.'; end if;
  if not gb_private.is_dish(p_product) then raise exception '% n''est pas un plat de la cuisine.', p.name; end if;
  select array_agg(distinct s order by s) into sv from unnest(coalesce(p_services, '{}'::text[])) s where s in ('matin', 'midi', 'soir');
  select * into old from public.daily_menu where bar_id = c.bid and day = d0 and product_id = p_product for update;
  if sv is null then
    delete from public.daily_menu where bar_id = c.bid and day = d0 and product_id = p_product; return;
  end if;
  if not p.active then raise exception '% est désactivé dans la carte.', p.name; end if;
  if p_portions is not null and (p_portions < 0 or p_portions > 2000) then raise exception 'Nombre de portions invalide.'; end if;
  used := gb_private.menu_used(c.bid, p_product, d0);
  insert into public.daily_menu(bar_id, day, product_id, services, portions, epuise, sold_out_at, updated_at, updated_by)
  values (c.bid, d0, p_product, sv, p_portions, coalesce(p_epuise, false),
    case when coalesce(p_epuise, false) or (p_portions is not null and used >= p_portions) then now() end, now(), c.sid)
  on conflict (bar_id, day, product_id) do update set services = excluded.services, portions = excluded.portions, epuise = excluded.epuise,
    sold_out_at = case when excluded.epuise or (excluded.portions is not null and used >= excluded.portions) then coalesce(public.daily_menu.sold_out_at, now()) else null end,
    updated_at = now(), updated_by = c.sid;
  if coalesce(p_epuise, false) <> coalesce(old.epuise, false) then
    perform gb_private.log(c.bid, c.sid, case when p_epuise then 'menu_epuise' else 'menu_remis' end, jsonb_build_object('plat', p.name));
  end if;
end $$;

-- Reprendre le menu d'un autre jour (hier, ou le même jour la semaine dernière) : remplace le menu d'aujourd'hui
create or replace function public.gb_menu_copy(p_from date) returns int
language plpgsql security definer set search_path = '' as $$
declare c record; d0 date := gb_private.biz_date(); n int;
begin
  select * into c from gb_private.ctx();
  if c.srole <> 'cuisine' then raise exception 'Seul le cuisinier compose le menu du jour.'; end if;
  perform gb_private.need_tier(c.bid, 2, 'Le menu du jour');
  if p_from is null or p_from >= d0 or p_from < d0 - 60 then raise exception 'Jour à reprendre invalide.'; end if;
  if not exists (select 1 from public.daily_menu m join public.products p on p.id = m.product_id
                 where m.bar_id = c.bid and m.day = p_from and p.active and gb_private.is_dish(p.id)) then return 0; end if;
  delete from public.daily_menu where bar_id = c.bid and day = d0;
  insert into public.daily_menu(bar_id, day, product_id, services, portions, updated_by)
  select c.bid, d0, m.product_id, m.services, m.portions, c.sid
  from public.daily_menu m join public.products p on p.id = m.product_id
  where m.bar_id = c.bid and m.day = p_from and p.active and gb_private.is_dish(p.id);
  get diagnostics n = row_count;
  perform gb_private.log(c.bid, c.sid, 'menu_repris', jsonb_build_object('du', p_from, 'plats', n));
  return n;
end $$;

-- Vider le menu du jour : tous les plats de la carte redeviennent commandables
create or replace function public.gb_menu_clear() returns void
language plpgsql security definer set search_path = '' as $$
declare c record;
begin
  select * into c from gb_private.ctx();
  if c.srole <> 'cuisine' then raise exception 'Seul le cuisinier compose le menu du jour.'; end if;
  delete from public.daily_menu where bar_id = c.bid and day = gb_private.biz_date();
end $$;

-- Heures de début du petit-déjeuner, du déjeuner et du soir (cuisinier ou PDG)
create or replace function public.gb_menu_hours(p_matin int, p_midi int, p_soir int) returns void
language plpgsql security definer set search_path = '' as $$
declare c record;
begin
  select * into c from gb_private.ctx();
  if c.srole not in ('cuisine', 'pdg') then raise exception 'Seuls le cuisinier et le PDG règlent les heures du menu.'; end if;
  if p_matin is null or p_midi is null or p_soir is null or p_matin < 0 or p_soir > 23 or not (p_matin < p_midi and p_midi < p_soir) then
    raise exception 'Heures invalides : le petit-déjeuner commence avant le déjeuner, et le déjeuner avant le soir.';
  end if;
  update public.bars set opts = coalesce(opts, '{}'::jsonb) || jsonb_build_object('menu_h', jsonb_build_array(p_matin, p_midi, p_soir)) where id = c.bid;
end $$;

-- Bilan des menus des derniers jours : portions prévues, commandées, heure d'épuisement (cuisine et direction)
create or replace function public.gb_menu_stats(p_days int) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare c record; d0 date := gb_private.biz_date(); n int := least(greatest(coalesce(p_days, 7), 1), 31);
begin
  select * into c from gb_private.ctx();
  if c.srole not in ('cuisine', 'pdg', 'directeur') then raise exception 'Réservé à la cuisine et à la direction.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('day', m.day, 'product_id', m.product_id, 'name', p.name, 'portions', m.portions, 'epuise', m.epuise,
      'sold_out_at', m.sold_out_at, 'used', gb_private.menu_used(c.bid, m.product_id, m.day), 'price', p.price) order by m.day desc, p.name)
    from public.daily_menu m join public.products p on p.id = m.product_id
    where m.bar_id = c.bid and m.day > d0 - n and m.day <= d0), '[]'::jsonb);
end $$;

revoke all on function public.gb_menu_today(), public.gb_menu_set(uuid, text[], int, boolean), public.gb_menu_copy(date), public.gb_menu_clear(),
  public.gb_menu_hours(int, int, int), public.gb_menu_stats(int) from public, anon;
grant execute on function public.gb_menu_today(), public.gb_menu_set(uuid, text[], int, boolean), public.gb_menu_copy(date), public.gb_menu_clear(),
  public.gb_menu_hours(int, int, int), public.gb_menu_stats(int) to authenticated;

-- Ajout d'un plat sur un ticket : contrôle du menu du jour et des portions restantes
create or replace function public.gb_ticket_set_qty(p_ticket uuid, p_product uuid, p_qty integer)
 returns void language plpgsql security definer set search_path to '' as $function$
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
  if dish and d > 0 then perform gb_private.menu_check(c.bid, p_product, d); end if;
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
end $function$;
