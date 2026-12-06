-- 040 · Bilan intelligent de la semaine pour le PDG
-- Chaque lundi matin (ou à la demande), la base calcule les chiffres exacts de la semaine ; la fonction edge
-- gesco-rapport les fait commenter par l'IA (sans jamais inventer un chiffre), puis le PDG est prévenu.
-- Règle d'or : TOUS les chiffres viennent d'ici. L'IA ne fait que les expliquer et proposer quoi faire.
-- Réservé aux formules Snack-Restaurant et Lounge (et à l'essai / la bêta).

create table if not exists public.weekly_reports (
  id uuid primary key default gen_random_uuid(),
  bar_id uuid not null references public.bars(id) on delete cascade,
  week_start date not null,                 -- lundi
  week_end date not null,                   -- dimanche, ou aujourd'hui pour un bilan demandé en cours de semaine
  stats jsonb not null,                     -- chiffres calculés par gb_private.week_stats (source de vérité)
  summary jsonb,                            -- commentaire : { resume, points_forts[], alertes[], actions[] }
  source text,                              -- 'ia' (commentaire vérifié) ou 'calcul' (texte automatique sans IA)
  model text,
  status text not null default 'en_attente' check (status in ('en_attente', 'pret', 'echec')),
  error text,
  attempts int not null default 0,
  locked_at timestamptz,
  requested_by uuid references public.staff(id) on delete set null,
  created_at timestamptz not null default now(),
  ready_at timestamptz,
  unique (bar_id, week_start)
);
comment on table public.weekly_reports is 'Bilans de la semaine du PDG : chiffres exacts (stats) + commentaire de l''IA (summary).';
create index if not exists weekly_reports_requested_by_idx on public.weekly_reports (requested_by);
alter table public.weekly_reports enable row level security;
drop policy if exists weekly_reports_read on public.weekly_reports;
create policy weekly_reports_read on public.weekly_reports for select to authenticated
  using (bar_id = (select gb_private.bar()) and (select gb_private.is_manager()));
revoke all on public.weekly_reports from anon;
grant select on public.weekly_reports to authenticated;

-- Calcul du réapprovisionnement (rythme de vente sur 14 jours, verres au détail, ingrédients des plats, bouteilles chez les
-- serveuses), sorti de gb_reappro pour servir aussi au bilan : l'écran Stock et le bilan proposent les mêmes quantités.
create or replace function gb_private.reappro(p_bar uuid, p_days integer)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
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
end $$;
revoke all on function gb_private.reappro(uuid, integer) from public, anon, authenticated;

create or replace function public.gb_reappro(p_days integer default 7)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c record;
begin
  select * into c from gb_private.ctx();
  if c.srole not in ('caisse', 'pdg', 'directeur') then raise exception 'Action réservée à la caisse et à la direction.'; end if;
  return gb_private.reappro(c.bid, p_days);
end $$;

-- Marge brute : seulement si les prix d'achat sont renseignés pour au moins 60 % des ventes et donnent une marge positive
-- (sinon les prix d'achat saisis sont probablement incomplets ou faux, et le chiffre tromperait le PDG).

-- Évolution en % (arrondie), null si la période de comparaison est vide
create or replace function gb_private.pct(a numeric, b numeric) returns int
language sql immutable set search_path = '' as $$ select case when coalesce(b, 0) > 0 then round((coalesce(a, 0) - b) * 100.0 / b)::int end $$;

-- Les chiffres de la semaine : ventes, jours, produits, stock à commander, serveuses, caisse, dépenses, cuisine, ardoise, alertes
create or replace function gb_private.week_stats(p_bar uuid, p_from date, p_to date)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  ndays int := p_to - p_from + 1;
  pf date := p_from - 7; pt date := p_to - 7;
  v jsonb; jours jsonb; top jsonb; baisse jsonb; cmd jsonb; srv jsonb; caisse jsonb; dep jsonb; cui jsonb; ard jsonb; lng jsonb; al jsonb := '[]'::jsonb;
  tot int; tot_p int; nt int; nt_p int; plats int; marge int; cout_ok boolean; best jsonb; worst jsonb; x record;
begin
  -- Ventes (tickets encaissés ou payés), semaine et semaine précédente sur le même nombre de jours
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

  -- Jour par jour
  select coalesce(jsonb_agg(jsonb_build_object('date', g.d::date, 'jour', (array['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'])[extract(dow from g.d)::int + 1],
      'total', coalesce(s.total, 0)) order by g.d), '[]'::jsonb)
    into jours
  from generate_series(p_from, p_to, interval '1 day') g(d)
  left join (select d.business_date, sum(t.total)::int total from public.tickets t join public.service_days d on d.id = t.day_id
             where d.bar_id = p_bar and d.business_date between p_from and p_to and t.status in ('cashed', 'paid') group by 1) s on s.business_date = g.d::date;
  select e.value into best from jsonb_array_elements(jours) e order by (e.value->>'total')::int desc limit 1;
  select e.value into worst from jsonb_array_elements(jours) e where (e.value->>'total')::int > 0 order by (e.value->>'total')::int asc limit 1;
  if worst = best then worst := null; end if;

  -- Produits : les plus vendus, ceux qui baissent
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

  -- Stock : ce qu'il faut commander maintenant (même calcul que l'écran Stock → Réapprovisionnement, sur 7 jours de vente)
  select coalesce(jsonb_agg(jsonb_build_object('nom', p.name, 'stock', (ra.i->>'stock')::int, 'chez_serveuses', round((ra.i->>'en_main')::numeric)::int,
           'jours_restants', floor((ra.i->>'jours')::numeric)::int, 'conseil_qte', (ra.i->>'conseil')::int, 'rupture', (ra.i->>'dispo')::numeric <= 0)
           order by (ra.i->>'dispo')::numeric <= 0 desc, (ra.i->>'jours')::numeric nulls last), '[]'::jsonb)
    into cmd
  from (select e.value as i from jsonb_array_elements(gb_private.reappro(p_bar, 7)->'items') e
        where (e.value->>'conseil')::int > 0 or (e.value->>'dispo')::numeric <= 0
        order by (e.value->>'dispo')::numeric <= 0 desc, (e.value->>'jours')::numeric nulls last limit 8) ra
  join public.products p on p.id = (ra.i->>'id')::uuid;

  -- Serveuses : ventes, écarts de versement, versements en retard (plus de 45 min), corrections, annulations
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

  -- Caisse : écarts de versement et de clôture
  select jsonb_build_object(
      'ecart_versements', coalesce((select sum(r.diff) from public.remittances r join public.service_days d on d.id = r.day_id where d.bar_id = p_bar and d.business_date between p_from and p_to and r.ticket_count > 0), 0),
      'ecart_clotures', coalesce(sum(d.counted_cash - d.expected_cash) filter (where d.status = 'closed'), 0),
      'journees', count(*), 'journees_cloturees', count(*) filter (where d.status = 'closed'))
    into caisse from public.service_days d where d.bar_id = p_bar and d.business_date between p_from and p_to;

  -- Dépenses
  select jsonb_build_object('total', coalesce(sum(e.amount), 0), 'n', count(*),
      'principales', coalesce((select jsonb_agg(jsonb_build_object('libelle', l, 'montant', m) order by m desc) from
        (select coalesce(nullif(e2.label, ''), e2.category) l, sum(e2.amount)::int m from public.expenses e2 where e2.bar_id = p_bar and e2.day between p_from and p_to group by 1 order by 2 desc limit 3) y), '[]'::jsonb))
    into dep from public.expenses e where e.bar_id = p_bar and e.day between p_from and p_to;

  -- Cuisine (si utilisée) : plats, pertes, temps de préparation
  select case when count(*) = 0 then null else jsonb_build_object('bons', count(*),
      'pertes_n', count(*) filter (where k.status in ('perte', 'personnel')),
      'pertes_valeur', coalesce(sum(k.qty * coalesce(p.cost, 0)) filter (where k.status in ('perte', 'personnel')), 0),
      'attente_moy_min', round(avg(extract(epoch from (k.ready_at - k.created_at)) / 60) filter (where k.ready_at is not null))::int) end
    into cui from public.kitchen_orders k join public.products p on p.id = k.product_id
    join public.tickets t on t.id = k.ticket_id join public.service_days d on d.id = t.day_id
   where k.bar_id = p_bar and d.business_date between p_from and p_to;

  -- Ardoise (crédit clients)
  select jsonb_build_object(
      'encours', coalesce(sum(case when m.kind = 'remboursement' then -m.amount else m.amount end), 0),
      'nouvelles_dettes', coalesce(sum(m.amount) filter (where m.kind <> 'remboursement' and d.business_date between p_from and p_to), 0),
      'remboursements', coalesce(sum(m.amount) filter (where m.kind = 'remboursement' and d.business_date between p_from and p_to), 0))
    into ard from public.credit_moves m left join public.service_days d on d.id = m.day_id where m.bar_id = p_bar;
  if (ard->>'encours')::int = 0 and (ard->>'nouvelles_dettes')::int = 0 then ard := null; end if;

  -- Lounge : entrées à la porte
  select case when count(*) = 0 then null else jsonb_build_object('entrees', coalesce(sum(e.qty), 0), 'montant', coalesce(sum(e.total), 0)) end
    into lng from public.door_entries e join public.service_days d on d.id = e.day_id where d.bar_id = p_bar and d.business_date between p_from and p_to;

  -- Alertes calculées (le commentaire de l'IA s'appuie dessus ; elle n'en invente pas d'autres chiffres)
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
end $$;
revoke all on function gb_private.week_stats(uuid, date, date) from public, anon, authenticated;
revoke all on function gb_private.pct(numeric, numeric) from public, anon;

-- Appel de la fonction edge qui rédige le commentaire
create or replace function gb_private.report_kick(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare sec text;
begin
  select hook_secret into sec from gb_private.push_config where id = 1;
  perform net.http_post(url := 'https://tkiuepleshsvptranoik.supabase.co/functions/v1/gesco-rapport',
    body := jsonb_build_object('id', p_id), headers := jsonb_build_object('Content-Type', 'application/json', 'x-hook', sec), timeout_milliseconds := 60000);
exception when others then null;
end $$;
revoke all on function gb_private.report_kick(uuid) from public, anon, authenticated;

-- Le PDG (ou le directeur) demande le bilan de la semaine en cours, sans attendre lundi
create or replace function public.gb_report_request()
returns uuid
language plpgsql security definer set search_path = '' as $$
declare c record; today date; mon date; r public.weekly_reports; nid uuid;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_manager(c.srole);
  perform gb_private.need_tier(c.bid, 2, 'Le bilan intelligent de la semaine');
  today := gb_private.biz_date();
  mon := date_trunc('week', today)::date;
  if not exists (select 1 from public.service_days where bar_id = c.bid and business_date between mon and today) then
    mon := mon - 7; today := mon + 6;   -- lundi sans activité encore : bilan de la semaine passée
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
end $$;
revoke all on function public.gb_report_request() from public, anon;
grant execute on function public.gb_report_request() to authenticated;

-- Chaque lundi : bilan de la semaine écoulée pour chaque bar actif qui y a droit et qui a travaillé
create or replace function gb_private.report_weekly() returns int
language plpgsql security definer set search_path = '' as $$
declare b record; mon date := date_trunc('week', gb_private.biz_date())::date - 7; nid uuid; n int := 0;
begin
  for b in select id from public.bars where gb_private.bar_block(id) is null and coalesce(gb_private.plan_tier(id), 9) >= 2
           and exists (select 1 from public.service_days d where d.bar_id = bars.id and d.business_date between mon and mon + 6) loop
    insert into public.weekly_reports(bar_id, week_start, week_end, stats)
    values (b.id, mon, mon + 6, gb_private.week_stats(b.id, mon, mon + 6))
    on conflict (bar_id, week_start) do update set week_end = excluded.week_end, stats = excluded.stats, summary = null, source = null, model = null,
      status = 'en_attente', error = null, attempts = 0, locked_at = null, created_at = now(), ready_at = null
      where public.weekly_reports.week_end < excluded.week_end   -- un bilan partiel demandé en semaine est remplacé par la semaine complète
    returning id into nid;
    if nid is not null then perform gb_private.report_kick(nid); n := n + 1; end if;
    nid := null;
  end loop;
  return n;
end $$;
revoke all on function gb_private.report_weekly() from public, anon, authenticated;

-- Reprise : un bilan resté en attente (fonction injoignable…) est relancé, 3 essais au plus
create or replace function gb_private.report_retry() returns void
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  for r in select id from public.weekly_reports where status = 'en_attente' and attempts < 3
             and coalesce(locked_at, created_at) < now() - interval '10 minutes' limit 20 loop
    perform gb_private.report_kick(r.id);
  end loop;
  update public.weekly_reports set status = 'echec', error = coalesce(error, 'Commentaire non rédigé après 3 essais.')
   where status = 'en_attente' and attempts >= 3 and coalesce(locked_at, created_at) < now() - interval '10 minutes';
end $$;
revoke all on function gb_private.report_retry() from public, anon, authenticated;

-- Fonction edge : prendre un bilan à rédiger (verrou de 5 minutes) avec ce qu'il faut pour prévenir le PDG
create or replace function public.gb_admin_report_claim(p_id uuid)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r public.weekly_reports; b public.bars; mails text[]; pdg text;
begin
  update public.weekly_reports set locked_at = now(), attempts = attempts + 1
   where id = p_id and status = 'en_attente' and (locked_at is null or locked_at < now() - interval '5 minutes')
  returning * into r;
  if not found then return null; end if;
  select * into b from public.bars where id = r.bar_id;
  select st.name, array_remove(array[nullif(lower(trim(u.email)), ''), nullif(lower(trim(b.opts->>'billing_email')), '')], null)
    into pdg, mails
  from public.staff st left join auth.users u on u.id = st.user_id where st.bar_id = b.id and st.role = 'pdg' and st.active order by st.created_at limit 1;
  return jsonb_build_object('id', r.id, 'bar_id', r.bar_id, 'week_start', r.week_start, 'week_end', r.week_end, 'stats', r.stats,
    'pdg', pdg, 'email_to', coalesce(to_jsonb(array(select distinct x from unnest(mails) x)), '[]'::jsonb), 'partiel', r.week_end - r.week_start < 6);
end $$;
revoke all on function public.gb_admin_report_claim(uuid) from public, anon, authenticated;

-- Fonction edge : enregistrer le commentaire (ou l'échec) et prévenir le PDG et les directeurs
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
end $$;
revoke all on function public.gb_admin_report_done(uuid, jsonb, text, text, text) from public, anon, authenticated;

-- Tâches planifiées : lundi 6 h 15 à Douala (5 h 15 UTC), reprise toutes les 15 minutes
select cron.unschedule(jobid) from cron.job where jobname in ('gesco-bilan-lundi', 'gesco-bilan-reprise');
select cron.schedule('gesco-bilan-lundi', '15 5 * * 1', 'select gb_private.report_weekly()');
select cron.schedule('gesco-bilan-reprise', '*/15 * * * *', 'select gb_private.report_retry()');
