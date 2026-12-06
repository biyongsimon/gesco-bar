-- 043 · Plusieurs établissements pour un même patron.
-- Chaque bar garde tout ce qu'il a (équipe, stock, caisse, abonnement) et son propre compte PDG : rien ne change
-- dans les règles d'accès (un compte = un bar). Un « groupe » relie les bars d'un même patron :
--  • vue d'ensemble de tous ses bars (gb_group_overview) ;
--  • passage d'un bar à l'autre sans mot de passe (fonction gesco-groupe, gb_admin_group_target) ;
--  • nouvel établissement créé depuis le groupe (gb_admin_group_new_bar) : son compte PDG n'a pas d'adresse e-mail
--    réelle ; on y entre par le groupe, ou sur place avec le code du bar et le PIN du PDG ;
--  • bar existant relié avec la preuve qu'on en est le PDG (code du bar + PIN du PDG, vérifiés par gesco-groupe).
-- Les reçus et bilans d'un bar créé depuis le groupe partent vers l'adresse réelle du patron (opts.billing_email).

create table if not exists public.bar_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 60),
  owner_user uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
comment on table public.bar_groups is 'Groupe d''établissements d''un même patron (vue d''ensemble et passage d''un bar à l''autre).';
alter table public.bar_groups enable row level security;
revoke all on public.bar_groups from anon, authenticated;
alter table public.bars add column if not exists group_id uuid references public.bar_groups(id) on delete set null;
create index if not exists bars_group_idx on public.bars (group_id);

-- Adresse e-mail utilisable : les comptes créés par GesCo (…@staff.gescobar.app) ne reçoivent pas de courrier
create or replace function gb_private.real_mail(p text)
returns text
language sql immutable set search_path = '' as $$
  select case when p is null or lower(trim(p)) like '%@staff.gescobar.app' then null else nullif(lower(trim(p)), '') end
$$;

-- Chiffres clés d'un bar pour la vue d'ensemble
create or replace function gb_private.bar_summary(p_bar uuid)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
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
end $$;
revoke all on function gb_private.bar_summary(uuid) from public, anon, authenticated;

-- Vue d'ensemble (PDG) : son groupe, ou son seul bar s'il n'a pas encore de groupe
create or replace function public.gb_group_overview()
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare c record; g public.bar_groups;
begin
  select * into c from gb_private.ctx();
  if c.srole <> 'pdg' then raise exception 'Réservé au PDG.'; end if;
  select bg.* into g from public.bar_groups bg join public.bars b on b.group_id = bg.id where b.id = c.bid;
  return jsonb_build_object('groupe', case when g.id is null then null else jsonb_build_object('id', g.id, 'nom', g.name) end, 'ici', c.bid,
    'bars', coalesce((select jsonb_agg(gb_private.bar_summary(b.id) order by b.id <> c.bid, b.name)
                      from public.bars b where b.id = c.bid or (g.id is not null and b.group_id = g.id)), '[]'::jsonb));
end $$;
revoke all on function public.gb_group_overview() from public, anon;
grant execute on function public.gb_group_overview() to authenticated;

create or replace function public.gb_group_rename(p_name text)
returns void
language plpgsql security definer set search_path = '' as $$
declare c record; g uuid;
begin
  select * into c from gb_private.ctx();
  if c.srole <> 'pdg' then raise exception 'Réservé au PDG.'; end if;
  select group_id into g from public.bars where id = c.bid;
  if g is null then raise exception 'Vous n''avez pas encore de groupe.'; end if;
  if length(trim(coalesce(p_name, ''))) not between 1 and 60 then raise exception 'Nom du groupe : 1 à 60 caractères.'; end if;
  update public.bar_groups set name = trim(p_name) where id = g;
end $$;
revoke all on function public.gb_group_rename(text) from public, anon;
grant execute on function public.gb_group_rename(text) to authenticated;

-- PDG appelant (fonction serveur) : son bar et son groupe
create or replace function gb_private.group_caller(p_user uuid)
returns record
language plpgsql stable security definer set search_path = '' as $$
declare r record;
begin
  select s.id sid, s.name sname, b.id bid, b.name bname, b.group_id gid into r
  from public.staff s join public.bars b on b.id = s.bar_id where s.user_id = p_user and s.active and s.role = 'pdg';
  if r.sid is null then raise exception 'Réservé au PDG.'; end if;
  return r;
end $$;
revoke all on function gb_private.group_caller(uuid) from public, anon, authenticated;

-- Passer dans un autre bar du groupe : le compte PDG de ce bar (fonction serveur uniquement)
create or replace function public.gb_admin_group_target(p_user uuid, p_bar uuid)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me record; t public.bars; u uuid; tsid uuid;
begin
  select * into me from gb_private.group_caller(p_user) as (sid uuid, sname text, bid uuid, bname text, gid uuid);
  select * into t from public.bars where id = p_bar;
  if not found or me.gid is null or t.group_id is distinct from me.gid then raise exception 'Cet établissement ne fait pas partie de votre groupe.'; end if;
  if t.id = me.bid then raise exception 'Vous êtes déjà dans cet établissement.'; end if;
  select s.user_id, s.id into u, tsid from public.staff s where s.bar_id = t.id and s.role = 'pdg' and s.active and s.user_id is not null;
  if u is null then raise exception 'Cet établissement n''a pas de compte PDG actif.'; end if;
  perform gb_private.log(t.id, tsid, 'entree_par_groupe', jsonb_build_object('depuis', me.bname));
  return jsonb_build_object('user_id', u, 'nom', t.name);
end $$;
revoke all on function public.gb_admin_group_target(uuid, uuid) from public, anon, authenticated;

-- Relier un bar au groupe de l'appelant (créé au besoin) ; la preuve de propriété est vérifiée avant (fonction serveur)
create or replace function gb_private.group_attach(p_user uuid, p_bar uuid)
returns jsonb
language plpgsql security definer set search_path = '' as $$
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
end $$;
revoke all on function gb_private.group_attach(uuid, uuid) from public, anon, authenticated;

create or replace function public.gb_admin_group_link(p_user uuid, p_bar uuid)
returns jsonb
language sql security definer set search_path = '' as $$ select gb_private.group_attach(p_user, p_bar) $$;
revoke all on function public.gb_admin_group_link(uuid, uuid) from public, anon, authenticated;

-- Nouvel établissement créé depuis le groupe (fonction serveur) : compte PDG sans e-mail réelle, reçus vers le patron
create or replace function public.gb_admin_group_new_bar(p_user uuid, p_new_user uuid, p_name text, p_city text, p_pin text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me record; r jsonb; mail text;
begin
  select * into me from gb_private.group_caller(p_user) as (sid uuid, sname text, bid uuid, bname text, gid uuid);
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
end $$;
revoke all on function public.gb_admin_group_new_bar(uuid, uuid, text, text, text) from public, anon, authenticated;

-- Le PDG du bar à relier (pour vérifier son PIN) : fonction serveur
create or replace function public.gb_admin_bar_pdg(p_code text)
returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('bar_id', b.id, 'nom', b.name, 'staff_id', s.id)
  from public.bars b join public.staff s on s.bar_id = b.id and s.role = 'pdg' and s.active
  where b.code = upper(trim(p_code))
$$;
revoke all on function public.gb_admin_bar_pdg(text) from public, anon, authenticated;

-- Reçus et bilans : jamais vers une adresse créée par GesCo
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
