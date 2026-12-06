-- 042 · Contrôle : indicateurs de vigilance par serveuse et anomalies du bar.
-- La base ne fait que compter des faits (versements incomplets, commandes jamais envoyées, versements tardifs,
-- corrections et annulations après envoi, clôtures avec manque, tickets encaissés supprimés, inventaires, journées
-- anormalement basses). Le score de 0 à 100 et les conseils sont calculés dans l'application
-- (app/src/regles/vigilance.js, testé par tests/vigilance.mjs) : un indicateur, jamais une preuve.

create or replace function gb_private.vigilance(p_bar uuid, p_from date, p_to date)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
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
end $$;
revoke all on function gb_private.vigilance(uuid, date, date) from public, anon, authenticated;

-- Écran Contrôle (PDG et directeur) : 7, 14 ou 30 derniers jours
create or replace function public.gb_vigilance(p_days integer default 14)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare c record; td date := gb_private.biz_date();
begin
  select * into c from gb_private.ctx(); perform gb_private.need_manager(c.srole);
  p_days := least(greatest(coalesce(p_days, 14), 1), 60);
  return gb_private.vigilance(c.bid, td - p_days + 1, td);
end $$;
revoke all on function public.gb_vigilance(integer) from public, anon;
grant execute on function public.gb_vigilance(integer) to authenticated;
