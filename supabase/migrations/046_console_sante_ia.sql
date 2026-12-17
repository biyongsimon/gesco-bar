-- 046 · Console éditeur (v4.38) : état de l'IA, répartition par formule et conversion des essais, santé de chaque bar

-- ── État de l'IA : vérifié toutes les 6 h par la fonction gesco-ia (une question d'un mot au modèle le moins cher) ──
create table if not exists gb_private.ai_health (
  id int primary key default 1 check (id = 1),
  status text not null default 'inconnu' check (status in ('inconnu', 'ok', 'credit', 'cle', 'absente', 'surcharge', 'erreur')),
  detail text,
  checked_at timestamptz,
  changed_at timestamptz,
  last_ok_at timestamptz
);
insert into gb_private.ai_health(id) values (1) on conflict do nothing;

create or replace function public.gb_admin_ai_health(p_status text, p_detail text) returns void
language plpgsql security definer set search_path = '' as $$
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
end $$;
revoke all on function public.gb_admin_ai_health(text, text) from public, anon, authenticated;

create or replace function gb_private.ai_kick() returns void
language plpgsql security definer set search_path = '' as $$
declare sec text;
begin
  select hook_secret into sec from gb_private.push_config where id = 1;
  perform net.http_post(url := 'https://tkiuepleshsvptranoik.supabase.co/functions/v1/gesco-ia',
    body := jsonb_build_object('action', 'check'), headers := jsonb_build_object('Content-Type', 'application/json', 'x-hook', sec), timeout_milliseconds := 20000);
exception when others then null;
end $$;
revoke all on function gb_private.ai_kick() from public, anon, authenticated;

do $$ begin
  if exists (select 1 from cron.job where jobname = 'gesco-ia-etat') then perform cron.unschedule('gesco-ia-etat'); end if;
  perform cron.schedule('gesco-ia-etat', '23 */6 * * *', 'select gb_private.ai_kick()');
end $$;

-- Console : état de l'IA et ce qui l'a utilisée ce mois-ci (nombre d'appels ; la facture réelle est dans la Claude Console)
create or replace function public.gb_pf_ai() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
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
end $$;
revoke all on function public.gb_pf_ai() from public, anon;
grant execute on function public.gb_pf_ai() to authenticated;

create or replace function public.gb_pf_ai_check() returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform gb_private.need_admin();
  perform gb_private.ai_kick();
end $$;
revoke all on function public.gb_pf_ai_check() from public, anon;
grant execute on function public.gb_pf_ai_check() to authenticated;

-- ── Santé d'un bar : utilise-t-il vraiment GesCo ? (7 derniers jours, ou depuis l'inscription) ──
create or replace function gb_private.bar_health(p_bar uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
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
end $$;
revoke all on function gb_private.bar_health(uuid) from public, anon, authenticated;

create or replace function public.gb_pf_bars() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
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
end $$;
revoke all on function public.gb_pf_bars() from public, anon;
grant execute on function public.gb_pf_bars() to authenticated;

-- ── Répartition par formule et conversion des essais (ajoutées à la vue d'ensemble) ──
create or replace function public.gb_pf_plans() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare conv int; fin int;
begin
  perform gb_private.need_admin();
  -- convertis : bars qui ont payé au moins une fois ; essais perdus : essai terminé sans aucun paiement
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
end $$;
revoke all on function public.gb_pf_plans() from public, anon;
grant execute on function public.gb_pf_plans() to authenticated;
