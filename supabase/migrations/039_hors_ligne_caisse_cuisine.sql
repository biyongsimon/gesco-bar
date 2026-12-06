-- 039 · Caisse et cuisine hors ligne : gestes rejouables sans doublon
-- La caisse et la cuisine peuvent désormais travailler sans réseau, comme les serveuses : le geste est appliqué
-- tout de suite sur l'appareil, gardé, puis envoyé au retour du réseau. Un même geste peut donc arriver deux fois
-- (réponse perdue puis nouvel essai) : chaque fonction ci-dessous le reconnaît et ne le compte qu'une fois.

-- 1. Versement d'une serveuse
--    p_tickets : les tickets que la caissière avait sous les yeux. Seuls ceux-là passent « payé » : un ticket encaissé
--    entre-temps par la serveuse (sur son téléphone hors ligne) n'est pas compté dans un versement qu'il n'a pas vu.
--    p_id : identifiant du versement créé par l'appareil ; s'il existe déjà, le résultat d'origine est renvoyé.
drop function if exists public.gb_remit(uuid, integer);
create or replace function public.gb_remit(p_waitress uuid, p_received integer, p_tickets uuid[] default null, p_id uuid default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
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
end $$;
revoke all on function public.gb_remit(uuid, integer, uuid[], uuid) from public, anon;
grant execute on function public.gb_remit(uuid, integer, uuid[], uuid) to authenticated;

-- 2. Monnaie remise : déjà remise = rien à faire (au lieu d'une erreur)
create or replace function public.gb_change_given(p_ticket uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare c record; t public.tickets;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_caisse(c.srole);
  if exists (select 1 from public.tickets where id = p_ticket and bar_id = c.bid and change_status = 'given') then return; end if;
  update public.tickets set change_status = 'given', updated_at = now()
  where id = p_ticket and bar_id = c.bid and change_status = 'pending' and status = 'paid' returning * into t;
  if t.id is null then raise exception 'Validez d''abord le versement de la serveuse.'; end if;
  perform gb_private.log(c.bid, c.sid, 'monnaie_remise', jsonb_build_object('ticket', t.number, 'client', t.client_label, 'montant', t.change_due));
end $$;

-- 3. Étapes d'un bon cuisine : demander l'étape où le bon se trouve déjà ne change rien (heures conservées)
create or replace function public.gb_kitchen_step(p_id uuid, p_status text)
returns void
language plpgsql security definer set search_path = '' as $$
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
end $$;

-- 4. Sort d'un plat annulé : même décision déjà prise = rien à faire
create or replace function public.gb_kitchen_decide(p_id uuid, p_choice text, p_note text default null)
returns void
language plpgsql security definer set search_path = '' as $$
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
end $$;

-- 5. Entrées à la porte (lounge) : identifiant créé par l'appareil, une vente rejouée n'est comptée qu'une fois
drop function if exists public.gb_door_sell(text, integer, integer, text);
create or replace function public.gb_door_sell(p_label text, p_price integer, p_qty integer, p_method text default 'cash', p_id uuid default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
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
end $$;
revoke all on function public.gb_door_sell(text, integer, integer, text, uuid) from public, anon;
grant execute on function public.gb_door_sell(text, integer, integer, text, uuid) to authenticated;
