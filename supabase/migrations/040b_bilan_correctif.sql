-- 040b · Correctif de la migration 040 : dans week_stats, l'alias de sous-requête « x » entrait en conflit avec la
-- variable PL/pgSQL du même nom (erreur « record x is not assigned yet »). Alias renommé « ra ». (040 contient déjà la version corrigée.)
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
