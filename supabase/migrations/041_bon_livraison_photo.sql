-- 041 · Bon de livraison en photo.
-- La caisse (ou le PDG) photographie le bon du fournisseur ; la fonction gesco-bons le fait lire par l'IA et prépare
-- les lignes ; une personne vérifie, corrige, puis valide : seul ce dernier geste touche au stock (gb_bl_apply).
-- La photo est gardée (compartiment privé « bons ») comme justificatif, visible du PDG et du directeur.

create table if not exists public.delivery_scans (
  id uuid primary key default gen_random_uuid(),
  bar_id uuid not null references public.bars(id) on delete cascade,
  created_by uuid references public.staff(id) on delete set null,
  created_at timestamptz not null default now(),
  status text not null default 'en_cours' check (status in ('en_cours', 'lu', 'echec', 'applique')),
  photo text,
  result jsonb,
  supplier text,
  doc_ref text,
  items jsonb,
  total integer,
  po_id uuid references public.purchase_orders(id) on delete set null,
  applied_at timestamptz,
  applied_by uuid references public.staff(id) on delete set null,
  model text,
  error text
);
comment on table public.delivery_scans is 'Bons de livraison photographiés : lecture par l''IA (result), puis ce qui a été réellement ajouté au stock (items).';
create index if not exists delivery_scans_bar_idx on public.delivery_scans (bar_id, created_at desc);
alter table public.delivery_scans enable row level security;
drop policy if exists delivery_scans_read on public.delivery_scans;
create policy delivery_scans_read on public.delivery_scans for select to authenticated
  using (bar_id = (select gb_private.bar()) and (select gb_private.is_manager()));
revoke all on public.delivery_scans from anon;
grant select on public.delivery_scans to authenticated;

-- Photos : écrites par la fonction serveur seulement ; lues par le PDG et le directeur du bar
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('bons', 'bons', false, 4194304, array['image/jpeg', 'image/png', 'image/webp']) on conflict (id) do nothing;
drop policy if exists bons_read on storage.objects;
create policy bons_read on storage.objects for select to authenticated
  using (bucket_id = 'bons' and (storage.foldername(name))[1] = (select gb_private.bar())::text and (select gb_private.is_manager()));

-- Début d'une lecture : droits, limite du jour, liste des produits à reconnaître
create or replace function public.gb_bl_start()
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c record; n int; sid uuid; b public.bars;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_caisse(c.srole);
  select count(*) into n from public.delivery_scans where bar_id = c.bid and created_at > now() - interval '24 hours';
  if n >= 20 then raise exception 'Limite atteinte : 20 photos de bons par jour. Saisissez cette livraison à la main.'; end if;
  insert into public.delivery_scans(bar_id, created_by) values (c.bid, c.sid) returning id into sid;
  select * into b from public.bars where id = c.bid;
  return jsonb_build_object('id', sid, 'bar', c.bid, 'nom', b.name, 'produits', coalesce((
    select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'category', p.category, 'pack', p.pack, 'cost', p.cost) order by p.category, p.name)
    from public.products p where p.bar_id = c.bid and p.parent_id is null and p.unit <> 'plat' and not gb_private.is_dish(p.id)), '[]'::jsonb));
end $$;
revoke all on function public.gb_bl_start() from public, anon;
grant execute on function public.gb_bl_start() to authenticated;

-- Résultat de la lecture (fonction serveur uniquement)
create or replace function public.gb_admin_bl_done(p_id uuid, p_status text, p_result jsonb, p_photo text, p_model text, p_error text)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_status not in ('lu', 'echec') then raise exception 'Statut invalide.'; end if;
  update public.delivery_scans set status = p_status, result = p_result, photo = coalesce(p_photo, photo), model = p_model, error = left(p_error, 500),
    supplier = coalesce(left(p_result->>'fournisseur', 80), supplier), doc_ref = coalesce(left(p_result->>'numero', 80), doc_ref)
  where id = p_id and status = 'en_cours';
end $$;
revoke all on function public.gb_admin_bl_done(uuid, text, jsonb, text, text, text) from public, anon, authenticated;

-- Validation : ajoute au stock ce que la personne a vérifié (même calcul que gb_appro et gb_po_receive)
create or replace function public.gb_bl_apply(p_scan uuid, p_supplier text, p_items jsonb)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c record; sc public.delivery_scans; it jsonb; p public.products; q int; uc int; got jsonb := '[]'::jsonb; tot int := 0;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_caisse(c.srole);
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
end $$;
revoke all on function public.gb_bl_apply(uuid, text, jsonb) from public, anon;
grant execute on function public.gb_bl_apply(uuid, text, jsonb) to authenticated;

-- Un bon de commande reçu grâce à la photo : on garde le lien (justificatif) sans changer gb_po_receive
create or replace function public.gb_bl_link_po(p_scan uuid, p_po uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare c record;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_caisse(c.srole);
  update public.delivery_scans d set status = 'applique', po_id = po.id, items = po.items, total = po.total, applied_at = now(), applied_by = c.sid,
    supplier = coalesce(po.supplier, d.supplier)
  from public.purchase_orders po
  where d.id = p_scan and d.bar_id = c.bid and d.status = 'lu' and po.id = p_po and po.bar_id = c.bid and po.status = 'recu';
  if found then
    perform gb_private.log(c.bid, c.sid, 'bon_photo_joint', jsonb_build_object('numero', (select number from public.purchase_orders where id = p_po), 'scan', p_scan));
  end if;
end $$;
revoke all on function public.gb_bl_link_po(uuid, uuid) from public, anon;
grant execute on function public.gb_bl_link_po(uuid, uuid) to authenticated;

-- Lectures restées en cours (fonction coupée) : marquées en échec au bout d'une heure.
-- Les photos restent (justificatifs) : Supabase interdit de les effacer en SQL ; une purge passerait par l'API de stockage.
create or replace function gb_private.bl_cleanup()
returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.delivery_scans set status = 'echec', error = coalesce(error, 'lecture interrompue') where status = 'en_cours' and created_at < now() - interval '1 hour';
end $$;
revoke all on function gb_private.bl_cleanup() from public, anon, authenticated;
select cron.unschedule(jobid) from cron.job where jobname = 'gesco-bons-menage';
select cron.schedule('gesco-bons-menage', '40 3 * * *', 'select gb_private.bl_cleanup()');
