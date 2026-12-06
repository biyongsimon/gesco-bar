-- 044 · Agent WhatsApp de GesCo, sur le numéro de BISMO Agency (coexistence avec l'application WhatsApp Business).
-- La fonction gesco-whatsapp reçoit les messages de Meta et répond :
--   • au PDG ou au directeur dont le WhatsApp est relié à GesCo : les vrais chiffres de son bar (gb_admin_wa_snapshot) ;
--   • à tout autre numéro : aide sur GesCo, présentation et prix pour les prospects, relais vers BISMO Agency.
-- Dès que BISMO Agency répond elle-même depuis son téléphone, l'agent se tait 12 h avec cette personne.
-- Envois à l'initiative de GesCo (bilan du lundi, alertes du matin, fin d'abonnement) : modèles approuvés par Meta,
-- mis en file dans wa_outbox puis envoyés par gesco-whatsapp. Messages gardés 90 jours.

-- WhatsApp relié à un membre de la direction (preuve : il envoie lui-même le code depuis ce numéro)
create table if not exists public.wa_links (
  phone text primary key check (phone ~ '^[0-9]{8,15}$'),
  staff_id uuid not null unique references public.staff(id) on delete cascade,
  bar_id uuid not null references public.bars(id) on delete cascade,
  notify boolean not null default true,
  linked_at timestamptz not null default now()
);
create table if not exists public.wa_link_codes (
  code text primary key,
  staff_id uuid not null references public.staff(id) on delete cascade,
  expires_at timestamptz not null
);
create table if not exists public.wa_contacts (
  phone text primary key,
  name text,
  last_in_at timestamptz,
  paused_until timestamptz,
  lead jsonb,
  lead_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists public.wa_messages (
  id bigint generated always as identity primary key,
  phone text not null,
  direction text not null check (direction in ('in', 'out', 'echo')),
  kind text not null default 'text',
  body text,
  wa_id text unique,
  bar_id uuid references public.bars(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists wa_messages_phone_idx on public.wa_messages (phone, id desc);
create table if not exists public.wa_outbox (
  id uuid primary key default gen_random_uuid(),
  phone text not null,
  template text not null,
  params jsonb not null default '[]'::jsonb,
  bar_id uuid references public.bars(id) on delete cascade,
  dedup text unique,
  status text not null default 'en_attente' check (status in ('en_attente', 'envoye', 'echec')),
  attempts int not null default 0,
  error text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
comment on table public.wa_links is 'WhatsApp de la direction relié à GesCo (bilan, alertes, questions sur le bar).';
comment on table public.wa_contacts is 'Personnes qui ont écrit au WhatsApp de GesCo : pause de l''agent quand BISMO Agency répond, prospects.';
comment on table public.wa_messages is 'Messages WhatsApp reçus et envoyés par l''agent (gardés 90 jours).';
comment on table public.wa_outbox is 'Messages WhatsApp à envoyer à l''initiative de GesCo (modèles approuvés par Meta).';
do $$ declare t text; begin
  foreach t in array array['wa_links', 'wa_link_codes', 'wa_contacts', 'wa_messages', 'wa_outbox'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- Numéro au format international sans « + » ; un numéro camerounais à 9 chiffres reçoit 237
create or replace function gb_private.wa_phone(p text)
returns text language sql immutable set search_path = '' as $$
  select case when d ~ '^6[0-9]{8}$' then '237' || d when d ~ '^[0-9]{8,15}$' then d end
  from (select regexp_replace(coalesce(p, ''), '\D', '', 'g') d) x
$$;

-- ── Écran Réglages (PDG, directeur) ──
create or replace function public.gb_wa_link_start()
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c record; k text; num text;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_manager(c.srole);
  delete from public.wa_link_codes where staff_id = c.sid or expires_at < now();
  loop
    k := lpad((floor(random() * 1000000))::int::text, 6, '0');
    exit when not exists (select 1 from public.wa_link_codes where code = k);
  end loop;
  insert into public.wa_link_codes(code, staff_id, expires_at) values (k, c.sid, now() + interval '30 minutes');
  select gb_private.wa_phone(whatsapp) into num from public.platform_config where id = 1;
  return jsonb_build_object('code', k, 'texte', 'GESCO ' || k, 'numero', num, 'expire', now() + interval '30 minutes');
end $$;
revoke all on function public.gb_wa_link_start() from public, anon;
grant execute on function public.gb_wa_link_start() to authenticated;

create or replace function public.gb_wa_status()
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare c record; l public.wa_links;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_manager(c.srole);
  select * into l from public.wa_links where staff_id = c.sid;
  return jsonb_build_object('lie', l.phone is not null, 'numero', case when l.phone is not null then '+' || left(l.phone, 3) || ' ••• ' || right(l.phone, 4) end,
    'alertes', coalesce(l.notify, true), 'depuis', l.linked_at,
    'numero_gesco', (select gb_private.wa_phone(whatsapp) from public.platform_config where id = 1));
end $$;
revoke all on function public.gb_wa_status() from public, anon;
grant execute on function public.gb_wa_status() to authenticated;

create or replace function public.gb_wa_settings(p_notify boolean default null, p_unlink boolean default false)
returns void
language plpgsql security definer set search_path = '' as $$
declare c record;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_manager(c.srole);
  if p_unlink then
    delete from public.wa_links where staff_id = c.sid;
    perform gb_private.log(c.bid, c.sid, 'whatsapp_delie', '{}'::jsonb);
  elsif p_notify is not null then
    update public.wa_links set notify = p_notify where staff_id = c.sid;
  end if;
end $$;
revoke all on function public.gb_wa_settings(boolean, boolean) from public, anon;
grant execute on function public.gb_wa_settings(boolean, boolean) to authenticated;

-- ── Fonction serveur gesco-whatsapp ──
-- Qui écrit ? (membre de la direction relié, ou inconnu)
create or replace function gb_private.wa_who(p_phone text)
returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('staff_id', s.id, 'nom', s.name, 'role', s.role, 'bar_id', b.id, 'bar', b.name, 'group_id', b.group_id, 'notify', l.notify)
  from public.wa_links l join public.staff s on s.id = l.staff_id and s.active join public.bars b on b.id = s.bar_id
  where l.phone = p_phone and s.role in ('pdg', 'directeur')
$$;
revoke all on function gb_private.wa_who(text) from public, anon, authenticated;

-- Message reçu : doublon ? code de liaison ? qui écrit ? l'agent doit-il se taire ?
create or replace function public.gb_admin_wa_inbound(p_phone text, p_name text, p_wa_id text, p_kind text, p_body text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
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
  -- « GESCO 123456 » : relier ce WhatsApp au membre de la direction qui a demandé le code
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
end $$;
revoke all on function public.gb_admin_wa_inbound(text, text, text, text, text) from public, anon, authenticated;

-- BISMO Agency a répondu elle-même depuis son téléphone : l'agent se tait 12 h avec cette personne
create or replace function public.gb_admin_wa_echo(p_phone text, p_wa_id text, p_body text)
returns void
language plpgsql security definer set search_path = '' as $$
declare ph text := gb_private.wa_phone(p_phone);
begin
  if ph is null then return; end if;
  insert into public.wa_messages(phone, direction, body, wa_id) values (ph, 'echo', left(p_body, 4000), p_wa_id) on conflict (wa_id) do nothing;
  insert into public.wa_contacts(phone, paused_until) values (ph, now() + interval '12 hours')
    on conflict (phone) do update set paused_until = now() + interval '12 hours';
end $$;
revoke all on function public.gb_admin_wa_echo(text, text, text) from public, anon, authenticated;

create or replace function public.gb_admin_wa_out(p_phone text, p_body text, p_wa_id text, p_pause boolean default false)
returns void
language plpgsql security definer set search_path = '' as $$
declare ph text := gb_private.wa_phone(p_phone);
begin
  insert into public.wa_messages(phone, direction, body, wa_id, bar_id) values (ph, 'out', left(p_body, 4000), p_wa_id, (gb_private.wa_who(ph)->>'bar_id')::uuid)
    on conflict (wa_id) do nothing;
  if p_pause then update public.wa_contacts set paused_until = now() + interval '12 hours' where phone = ph; end if;
end $$;
revoke all on function public.gb_admin_wa_out(text, text, text, boolean) from public, anon, authenticated;

create or replace function public.gb_admin_wa_history(p_phone text, p_n int default 12)
returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('d', direction, 't', body) order by id), '[]'::jsonb)
  from (select * from public.wa_messages where phone = gb_private.wa_phone(p_phone) and body is not null order by id desc limit least(p_n, 30)) m
$$;
revoke all on function public.gb_admin_wa_history(text, int) from public, anon, authenticated;

create or replace function public.gb_admin_wa_lead(p_phone text, p_lead jsonb)
returns void
language sql security definer set search_path = '' as $$
  update public.wa_contacts set lead = coalesce(lead, '{}'::jsonb) || p_lead, lead_at = now() where phone = gb_private.wa_phone(p_phone)
$$;
revoke all on function public.gb_admin_wa_lead(text, jsonb) from public, anon, authenticated;

-- Ce que l'agent sait du bar de la personne (et des autres bars de son groupe pour un PDG) : uniquement des chiffres de la base
create or replace function public.gb_admin_wa_snapshot(p_staff uuid)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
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
end $$;
revoke all on function public.gb_admin_wa_snapshot(uuid) from public, anon, authenticated;

-- ── Envois à l'initiative de GesCo ──
create or replace function gb_private.wa_kick()
returns void
language plpgsql security definer set search_path = '' as $$
declare sec text;
begin
  select hook_secret into sec from gb_private.push_config where id = 1;
  perform net.http_post(url := 'https://tkiuepleshsvptranoik.supabase.co/functions/v1/gesco-whatsapp',
    body := jsonb_build_object('action', 'flush'), headers := jsonb_build_object('Content-Type', 'application/json', 'x-hook', sec), timeout_milliseconds := 30000);
exception when others then null;
end $$;
revoke all on function gb_private.wa_kick() from public, anon, authenticated;

-- Met en file un modèle pour la direction reliée d'un bar (une fois par personne et par clé)
create or replace function gb_private.wa_enqueue(p_bar uuid, p_template text, p_params jsonb, p_dedup text, p_roles text[] default array['pdg', 'directeur'])
returns int
language plpgsql security definer set search_path = '' as $$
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
end $$;
revoke all on function gb_private.wa_enqueue(uuid, text, jsonb, text, text[]) from public, anon, authenticated;

create or replace function public.gb_admin_wa_claim(p_limit int default 20)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  with c as (
    select id from public.wa_outbox where status = 'en_attente' and attempts < 3 and created_at > now() - interval '2 days'
    order by created_at limit least(greatest(p_limit, 1), 50) for update skip locked),
  u as (update public.wa_outbox o set attempts = o.attempts + 1 from c where o.id = c.id returning o.id, o.phone, o.template, o.params)
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'phone', phone, 'template', template, 'params', params)), '[]'::jsonb) into r from u;
  return r;
end $$;
revoke all on function public.gb_admin_wa_claim(int) from public, anon, authenticated;

create or replace function public.gb_admin_wa_sent(p_id uuid, p_ok boolean, p_error text, p_wa_id text)
returns void
language plpgsql security definer set search_path = '' as $$
declare o public.wa_outbox;
begin
  update public.wa_outbox set status = case when p_ok then 'envoye' when attempts >= 3 then 'echec' else 'en_attente' end,
    sent_at = case when p_ok then now() end, error = left(p_error, 500)
  where id = p_id returning * into o;
  if p_ok then
    insert into public.wa_messages(phone, direction, kind, body, wa_id, bar_id) values (o.phone, 'out', 'modele', o.template || ' ' || o.params::text, p_wa_id, o.bar_id)
      on conflict (wa_id) do nothing;
  end if;
end $$;
revoke all on function public.gb_admin_wa_sent(uuid, boolean, text, text) from public, anon, authenticated;

-- Paramètre de modèle WhatsApp : une seule ligne, sans tabulation ni suite d'espaces, longueur limitée
create or replace function gb_private.wa_param(p text, p_max int default 300)
returns text language sql immutable set search_path = '' as $$
  select left(regexp_replace(regexp_replace(coalesce(p, ''), '[\r\n\t]+', ' ', 'g'), ' {2,}', ' ', 'g'), p_max)
$$;
revoke all on function gb_private.wa_param(text, int) from public, anon, authenticated;

-- Bilan de la semaine prêt → aussi sur WhatsApp
create or replace function public.gb_admin_report_done(p_id uuid, p_summary jsonb, p_source text, p_model text, p_error text)
returns void
language plpgsql security definer set search_path = '' as $$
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
  begin  -- WhatsApp en plus : jamais de quoi faire échouer le bilan
    perform gb_private.wa_enqueue(r.bar_id, 'gesco_bilan',
      jsonb_build_array((select name from public.bars where id = r.bar_id),
        gb_private.wa_param(coalesce(p_summary->>'resume', 'Le détail est dans GesCo.'), 600)),
      'bilan-' || r.bar_id || '-' || r.week_start || '-' || r.week_end);
  exception when others then null;
  end;
end $$;
revoke all on function public.gb_admin_report_done(uuid, jsonb, text, text, text) from public, anon, authenticated;

-- Alertes du matin : ce qui s'est passé hier (anomalies graves ou à vérifier, manques, commandes jamais envoyées)
create or replace function gb_private.wa_morning()
returns void
language plpgsql security definer set search_path = '' as $$
declare b record; y date := gb_private.biz_date() - 1; v jsonb; items text[]; w jsonb; a jsonb;
begin
  for b in select distinct br.id, br.name from public.bars br join public.wa_links l on l.bar_id = br.id and l.notify where not br.suspended loop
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

-- Fin d'abonnement dans 3 jours ou demain : rappel au PDG
create or replace function gb_private.wa_subscription()
returns void
language plpgsql security definer set search_path = '' as $$
declare b record; td date := gb_private.biz_date();
begin
  for b in select br.id, br.name, br.plan_until from public.bars br
           where not br.suspended and br.plan <> 'beta' and br.plan_until in (td + 3, td + 1) loop
    perform gb_private.wa_enqueue(b.id, 'gesco_abonnement',
      jsonb_build_array(b.name, to_char(b.plan_until, 'DD/MM/YYYY')), 'abo-' || b.id || '-' || b.plan_until || '-' || (b.plan_until - td), array['pdg']);
  end loop;
end $$;
revoke all on function gb_private.wa_subscription() from public, anon, authenticated;

-- Ménage : codes expirés, messages de plus de 90 jours, file de plus de 30 jours
create or replace function gb_private.wa_cleanup()
returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.wa_link_codes where expires_at < now();
  delete from public.wa_messages where created_at < now() - interval '90 days';
  delete from public.wa_outbox where created_at < now() - interval '30 days';
end $$;
revoke all on function gb_private.wa_cleanup() from public, anon, authenticated;

select cron.unschedule(jobid) from cron.job where jobname in ('gesco-wa-alertes', 'gesco-wa-abonnement', 'gesco-wa-reprise', 'gesco-wa-menage');
select cron.schedule('gesco-wa-alertes', '40 6 * * *', 'select gb_private.wa_morning()');        -- 7 h 40 à Douala
select cron.schedule('gesco-wa-abonnement', '10 8 * * *', 'select gb_private.wa_subscription()'); -- 9 h 10 à Douala
select cron.schedule('gesco-wa-reprise', '*/20 * * * *', $c$select gb_private.wa_kick() where exists (select 1 from public.wa_outbox where status = 'en_attente' and attempts < 3 and created_at > now() - interval '2 days')$c$);
select cron.schedule('gesco-wa-menage', '50 3 * * *', 'select gb_private.wa_cleanup()');
