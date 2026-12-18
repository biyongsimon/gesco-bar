-- Tests des règles du serveur GesCo Bar, sur la vraie base, dans une transaction ANNULÉE à la fin :
-- un bar d'essai complet est créé, testé, puis tout disparaît (rien n'est envoyé, aucune donnée ne reste).
-- Lancement : psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f tests/serveur.sql   → doit finir par « TESTS_SERVEUR_OK ».
begin;

create function pg_temp.ok(c boolean, m text) returns void language plpgsql as $$
begin if c is not true then raise exception 'ECHEC : %', m; end if; raise notice '  ✔ %', m; end $$;
-- Exécute une requête et renvoie le message d'erreur (ou 'OK')
create function pg_temp.err(q text) returns text language plpgsql as $$
begin execute q; return 'OK'; exception when others then return sqlerrm; end $$;
create function pg_temp.as_user(u uuid) returns void language plpgsql as $$
begin perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true); end $$;

do $$
declare
  u_pdg uuid := gen_random_uuid(); u_srv uuid := gen_random_uuid(); u_cai uuid := gen_random_uuid(); u_cui uuid := gen_random_uuid();
  bar uuid; s_srv uuid; s_cai uuid; s_cui uuid; biere uuid; plat uuid; t1 uuid := gen_random_uuid(); t2 uuid := gen_random_uuid(); t3 uuid := gen_random_uuid(); t4 uuid := gen_random_uuid(); cl uuid; pk uuid; vb uuid;
  st text; total int; ko uuid; r jsonb; e text;
  t5 uuid := gen_random_uuid(); t6 uuid := gen_random_uuid(); rid uuid := gen_random_uuid(); did uuid := gen_random_uuid(); bl uuid; u_pdg2 uuid := gen_random_uuid(); bar2 uuid;
begin
  -- Bar d'essai : PDG, serveuse, caissière, cuisinier
  insert into auth.users(id, email, aud, role) values
    (u_pdg, u_pdg || '@test.gesco', 'authenticated', 'authenticated'), (u_srv, u_srv || '@test.gesco', 'authenticated', 'authenticated'),
    (u_cai, u_cai || '@test.gesco', 'authenticated', 'authenticated'), (u_cui, u_cui || '@test.gesco', 'authenticated', 'authenticated');
  perform public.gb_admin_create_bar(u_pdg, 'Bar des tests', 'Yaoundé', 'PDG Test', '1234');
  select s.bar_id into bar from public.staff s where s.user_id = u_pdg;
  perform pg_temp.ok(bar is not null, 'création d''un bar avec son PDG');
  update public.bars set plan = 'lounge', plan_until = current_date + 30, kitchen_on = true, suspended = false where id = bar;
  s_srv := public.gb_admin_add_staff(u_pdg, u_srv, 'Serveuse Test', 'serveuse', '1111');
  s_cai := public.gb_admin_add_staff(u_pdg, u_cai, 'Caisse Test', 'caisse', '2222');
  s_cui := public.gb_admin_add_staff(u_pdg, u_cui, 'Cuisine Test', 'cuisine', '3333');
  insert into public.products(bar_id, name, category, price, stock) values (bar, 'Bière test', 'Bières', 600, 100) returning id into biere;
  insert into public.products(bar_id, name, category, price, stock, unit) values (bar, 'Plat test', 'Cuisine', 3000, 50, 'plat') returning id into plat;

  -- Ticket : la serveuse envoie, encaisse en espèces, la caisse reçoit le versement
  perform pg_temp.as_user(u_srv);
  perform public.gb_ticket_create(t1, 'Table test');
  perform public.gb_ticket_set_qty(t1, biere, 2);
  perform public.gb_ticket_send(t1);
  select status, tickets.total into st, total from public.tickets where id = t1;
  perform pg_temp.ok(st = 'sent' and total = 1200, 'la serveuse envoie la commande (2 × 600 = 1 200 FCFA)');
  perform public.gb_ticket_cash(t1, 'cash', 2000);
  perform pg_temp.ok((select status from public.tickets where id = t1) = 'cashed', 'la serveuse encaisse en espèces');
  perform pg_temp.as_user(u_cai);
  perform public.gb_remit(s_srv, 1200);
  perform pg_temp.ok((select status from public.tickets where id = t1) = 'paid', 'la caisse reçoit le versement : ticket payé');

  -- Commande payée = close
  e := pg_temp.err(format('select public.gb_ticket_reopen(%L)', t1));
  perform pg_temp.ok(e like 'Commande déjà payée%', 'une commande payée ne se rouvre pas');
  perform pg_temp.as_user(u_srv);
  e := pg_temp.err(format('select public.gb_ticket_set_qty(%L, %L, 3)', t1, biere));
  perform pg_temp.ok(e <> 'OK', 'on ne peut rien ajouter à une commande payée');

  -- La serveuse ne voit pas l'argent des autres : la caisse ne modifie pas la commande d'une serveuse
  perform pg_temp.as_user(u_cai);
  e := pg_temp.err(format('select public.gb_ticket_set_qty(%L, %L, 1)', t1, biere));
  perform pg_temp.ok(e <> 'OK', 'la caisse ne modifie jamais la commande d''une serveuse');

  -- Cuisine : seul le cuisinier fait avancer les bons
  perform pg_temp.as_user(u_srv);
  perform public.gb_ticket_create(t2, 'Table cuisine');
  perform public.gb_ticket_set_qty(t2, plat, 1);
  perform public.gb_ticket_send(t2);
  select id into ko from public.kitchen_orders where ticket_id = t2;
  perform pg_temp.ok(ko is not null, 'un plat envoyé crée un bon en cuisine');
  perform pg_temp.as_user(u_cai);
  e := pg_temp.err(format('select public.gb_kitchen_step(%L, %L)', ko, 'pret'));
  perform pg_temp.ok(e like 'Seule la cuisine%', 'la caisse ne peut pas marquer un plat prêt');
  perform pg_temp.as_user(u_pdg);
  e := pg_temp.err(format('select public.gb_kitchen_step(%L, %L)', ko, 'prep'));
  perform pg_temp.ok(e like 'Seule la cuisine%', 'le PDG ne peut pas faire avancer un bon');
  perform pg_temp.as_user(u_cui);
  perform public.gb_kitchen_step(ko, 'prep'); perform public.gb_kitchen_step(ko, 'pret');
  perform pg_temp.ok((select status from public.kitchen_orders where id = ko) = 'pret', 'le cuisinier commence puis termine le plat');
  e := pg_temp.err(format('select public.gb_kitchen_step(%L, %L)', ko, 'servi'));
  perform pg_temp.ok(e <> 'OK', 'le cuisinier ne confirme pas le retrait à la place de la serveuse');
  perform pg_temp.as_user(u_srv);
  perform public.gb_kitchen_step(ko, 'servi');
  perform pg_temp.ok((select status from public.kitchen_orders where id = ko) = 'servi', 'la serveuse de la table confirme le retrait');
  e := pg_temp.err(format('select public.gb_kitchen_step(%L, %L)', ko, 'servi'));
  perform pg_temp.ok(e = 'OK', 'une étape cuisine rejouée (hors ligne) ne provoque pas d''erreur');

  -- Plats payés et courses payées avec le tiroir : la clôture retire les courses des espèces attendues
  perform public.gb_ticket_cash(t2, 'cash', 3000);
  perform pg_temp.as_user(u_cai);
  perform public.gb_remit(s_srv, 3000);
  -- Argent du marché (045) : la caissière remet 5 000, le cuisinier achète 1 500 sur cet argent, rend 3 500
  perform pg_temp.as_user(u_cui);
  e := pg_temp.err('select public.gb_market_add(''[{"a":"Tomates","m":1500}]''::jsonb, ''avance'')');
  perform pg_temp.ok(e like '%pas d''argent du marché%', 'le cuisinier ne dépense pas un argent de la caisse qu''il n''a pas reçu');
  e := pg_temp.err(format('select public.gb_market_advance(%L, 5000)', s_cui));
  perform pg_temp.ok(e like 'Seule la caissière%', 'le cuisinier ne se remet pas l''argent du tiroir');
  perform pg_temp.as_user(u_pdg);
  e := pg_temp.err('select public.gb_market_add(''[{"a":"Tomates","m":1500}]''::jsonb)');
  perform pg_temp.ok(e like '%saisies par le cuisinier%', 'le PDG ne saisit plus les courses du marché');
  perform pg_temp.as_user(u_cai);
  e := pg_temp.err('select public.gb_market_add(''[{"a":"Tomates","m":1500}]''::jsonb)');
  perform pg_temp.ok(e like '%saisies par le cuisinier%', 'la caissière ne saisit pas les courses à la place du cuisinier');
  ko := public.gb_market_advance(s_cui, 5000);
  perform pg_temp.ok((public.gb_market_list()->>'tiroir_jour')::int = 5000, 'l''argent remis au cuisinier sort du tiroir (5 000 FCFA)');
  e := pg_temp.err(format('select public.gb_market_advance(%L, 2000)', s_cui));
  perform pg_temp.ok(e like '%à solder%', 'pas de deuxième argent du marché tant que le premier n''est pas soldé');
  perform pg_temp.as_user(u_cui);
  perform public.gb_market_add('[{"a":"Tomates","q":"1 seau","m":1500}]'::jsonb);
  e := pg_temp.err('select public.gb_market_add(''[{"a":"Poulet","m":4000}]''::jsonb, ''avance'')');
  perform pg_temp.ok(e like '%dépassent%', 'les achats ne dépassent pas l''argent reçu');
  r := public.gb_market_list();
  perform pg_temp.ok(jsonb_array_length(r->'avances') = 1 and (r->'avances'->0->>'achats')::int = 1500 and (select method = 'avance' and advance_id = ko from public.expenses where bar_id = bar and label like 'Tomates%'),
    'achat rattaché à l''argent du marché (le cuisinier voit son reste)');
  perform pg_temp.as_user(u_cai);
  r := public.gb_market_advance_close(ko, 3500);
  perform pg_temp.ok((r->>'ecart')::int = 0 and (public.gb_market_list()->>'tiroir_jour')::int = 1500, 'monnaie rendue (3 500) : seules les courses (1 500) restent sorties du tiroir');
  perform pg_temp.as_user(u_cui);
  e := pg_temp.err(format('select public.gb_market_delete(%L)', (select id from public.expenses where advance_id = ko limit 1)));
  perform pg_temp.ok(e like '%déjà soldé%', 'un achat soldé avec la caissière ne peut plus être retiré');
  perform pg_temp.as_user(u_cai);
  r := public.gb_day_close(2700, false);
  perform pg_temp.ok((r->>'attendu')::int = 2700 and (r->>'ecart')::int = 0, 'espèces attendues = versements 4 200 − courses 1 500 = 2 700 FCFA');
  perform pg_temp.ok((r->'plats'->>'montant')::int = 3000 and (r->'plats'->>'qte')::int = 1 and (r->>'boissons')::int = 1200 and (r->>'depenses_caisse')::int = 1500,
    'le rapport de clôture sépare plats (3 000) et boissons (1 200)');

  -- Rappel de versement : 1er rappel à 20 min, caisse à 45, directeur à 90 (sans doublon)
  perform pg_temp.as_user(u_srv);
  perform public.gb_ticket_create(t3, 'Table rappel'); perform public.gb_ticket_set_qty(t3, biere, 1); perform public.gb_ticket_send(t3); perform public.gb_ticket_cash(t3, 'cash', 600);
  perform set_config('request.jwt.claims', '', true);
  update public.tickets set cashed_at = now() - interval '10 min' where id = t3; perform gb_private.remit_reminders();
  perform pg_temp.ok(not exists (select 1 from gb_private.remit_alerts where staff_id = s_srv), 'pas de rappel avant 20 minutes');
  update public.tickets set cashed_at = now() - interval '25 min' where id = t3; perform gb_private.remit_reminders(); perform gb_private.remit_reminders();
  perform pg_temp.ok((select level from gb_private.remit_alerts where staff_id = s_srv) = 1, 'rappel à la serveuse après 20 minutes');
  update public.tickets set cashed_at = now() - interval '95 min' where id = t3; perform gb_private.remit_reminders();
  perform pg_temp.ok((select level from gb_private.remit_alerts where staff_id = s_srv) = 3, 'directeur prévenu après 90 minutes');
  perform pg_temp.as_user(u_cai); perform public.gb_remit(s_srv, 600); perform gb_private.remit_reminders();
  perform pg_temp.ok(not exists (select 1 from gb_private.remit_alerts where staff_id = s_srv), 'le rappel s''arrête dès le versement');

  -- Hors ligne (039) : un versement ne compte que les tickets vus par la caissière, et peut être rejoué sans doublon
  perform pg_temp.as_user(u_srv);
  perform public.gb_ticket_create(t5, 'Hors ligne 1'); perform public.gb_ticket_set_qty(t5, biere, 1); perform public.gb_ticket_send(t5); perform public.gb_ticket_cash(t5, 'cash', 600);
  perform public.gb_ticket_create(t6, 'Hors ligne 2'); perform public.gb_ticket_set_qty(t6, biere, 1); perform public.gb_ticket_send(t6); perform public.gb_ticket_cash(t6, 'cash', 1000);
  perform pg_temp.as_user(u_cai);
  r := public.gb_remit(s_srv, 600, array[t5], rid);
  perform pg_temp.ok((r->>'expected')::int = 600 and (select status from public.tickets where id = t6) = 'cashed', 'le versement ne prend que les tickets vus par la caissière');
  r := public.gb_remit(s_srv, 600, array[t5], rid);
  perform pg_temp.ok((r->>'replay')::boolean and (select count(*) from public.remittances where id = rid) = 1, 'un versement rejoué n''est compté qu''une fois');
  perform public.gb_remit(s_srv, 1000, array[t6], gen_random_uuid());
  perform public.gb_change_given(t6); perform public.gb_change_given(t6);
  perform pg_temp.ok((select change_status from public.tickets where id = t6) = 'given', 'la monnaie remise rejouée ne provoque pas d''erreur');
  e := pg_temp.err('select public.gb_bar_opts(''{"remit_r1":5}'')');
  perform pg_temp.ok(e like 'Seul le PDG%', 'seul le PDG règle les rappels');
  perform pg_temp.as_user(u_pdg);
  e := pg_temp.err('select public.gb_bar_opts(''{"remit_r2":10}'')');
  perform pg_temp.ok(e like 'Les délais%', 'les délais doivent aller croissant');
  -- Logo des documents : chemin du bar uniquement, PDG uniquement
  e := pg_temp.err('select public.gb_bar_logo(''autre-bar/logo-1.png'')');
  perform pg_temp.ok(e = 'Fichier non valide.', 'un logo hors du dossier du bar est refusé');
  perform public.gb_bar_logo(bar || '/logo-1.png');
  perform pg_temp.ok((select logo_path from public.bars where id = bar) = bar || '/logo-1.png', 'le PDG enregistre le logo du bar');

  -- Ardoise : option activée par le PDG, la serveuse demande, la caisse valide dans le plafond, remboursement dans le tiroir
  perform public.gb_bar_opts('{"f_ardoise": true}');
  cl := public.gb_credit_client_save(null, 'Client test', '690000000', 1000);
  perform pg_temp.as_user(u_srv);
  e := pg_temp.err(format('select public.gb_credit_client_save(null, %L, null, 999999)', 'Moi'));
  perform pg_temp.ok(e <> 'OK', 'une serveuse ne peut pas ouvrir une ardoise');
  perform public.gb_ticket_create(t4, 'Table ardoise'); perform public.gb_ticket_set_qty(t4, biere, 3); perform public.gb_ticket_send(t4);
  perform public.gb_ticket_credit(t4, cl);
  e := pg_temp.err(format('select public.gb_credit_validate(%L, true)', t4));
  perform pg_temp.ok(e <> 'OK', 'la serveuse ne valide pas sa propre ardoise');
  perform pg_temp.as_user(u_cai);
  e := pg_temp.err(format('select public.gb_credit_validate(%L, true)', t4));
  perform pg_temp.ok(e like 'Plafond dépassé%', 'au-delà du plafond, la caisse ne peut pas valider');
  perform pg_temp.as_user(u_pdg); r := public.gb_credit_validate(t4, true);
  perform pg_temp.ok((r->>'balance')::int = 1800, 'le PDG valide au-delà du plafond (1 800 FCFA dus)');
  perform pg_temp.as_user(u_cai); r := public.gb_credit_repay(cl, 800, 'cash');
  perform pg_temp.ok((r->>'balance')::int = 1000 and exists (select 1 from public.remittances where waitress_id = s_cai and received = 800), 'remboursement en espèces enregistré dans le tiroir');

  -- Emballages : comptage puis vides rendus avec le bon de commande
  perform pg_temp.as_user(u_pdg); perform public.gb_bar_opts('{"f_vides": true}');
  insert into public.products(bar_id, name, category, price, stock) values (bar, 'Bière consignée', 'Bières', 650, 100) returning id into vb;
  pk := public.gb_pack_save(null, 'Casier test', 100, 12, array[vb]);
  perform public.gb_pack_move(pk, 'comptage', 30);
  -- (dans la transaction de test, tout a la même heure : le comptage est daté d'une minute plus tôt)
  update public.packaging_moves set created_at = now() - interval '1 minute' where packaging_id = pk;
  e := pg_temp.err(format('select public.gb_pack_move(%L, ''retour'', 500)', pk));
  perform pg_temp.ok(e like 'Il n''y a que%', 'on ne rend pas plus de vides qu''on en a');
  r := public.gb_po_create('Dépôt test', '690000000', jsonb_build_array(jsonb_build_object('p', vb, 'q', 12)));
  perform public.gb_po_empties((r->>'id')::uuid, jsonb_build_array(jsonb_build_object('k', pk, 'q', 12)));
  perform public.gb_po_receive((r->>'id')::uuid, null);
  perform pg_temp.ok(gb_private.pack_theo(pk) = 18, 'les vides rendus avec le bon sont retirés à la livraison (30 - 12 = 18)');

  -- Lounge : prix de nuit, entrées à la porte (espèces dans le tiroir), bouteille gardée
  perform pg_temp.as_user(u_pdg);
  perform public.gb_bar_opts(jsonb_build_object('f_nuit', true, 'f_porte', true, 'f_garde', true, 'f_vip', true,
    'nuit_debut', to_char((now() at time zone 'Africa/Douala') - interval '1 minute', 'HH24:MI')));
  perform public.gb_product_night(biere, 900);
  perform pg_temp.ok(gb_private.price_now(bar, biere) = 900 or to_char(now() at time zone 'Africa/Douala', 'HH24:MI') between '06:00' and '06:01', 'le prix de nuit s''applique à partir de l''heure choisie');
  perform pg_temp.as_user(u_cai);
  r := public.gb_door_sell('Entrée', 2000, 2, 'cash');
  perform pg_temp.ok((r->>'total')::int = 4000 and exists (select 1 from public.remittances where waitress_id = s_cai and received = 4000), 'les entrées en espèces entrent dans le tiroir');
  perform public.gb_door_cancel((r->>'id')::uuid);
  perform pg_temp.ok(not exists (select 1 from public.door_entries where id = (r->>'id')::uuid), 'une entrée se corrige dans les 15 minutes');
  perform public.gb_door_sell('Entrée', 2000, 1, 'cash', did); r := public.gb_door_sell('Entrée', 2000, 1, 'cash', did);
  perform pg_temp.ok((r->>'replay')::boolean and (select count(*) from public.door_entries where id = did) = 1, 'une entrée vendue hors ligne et rejouée n''est comptée qu''une fois');
  perform pg_temp.as_user(u_srv);
  e := pg_temp.err(format('select public.gb_door_sell(''Entrée'', 0, 50, ''cash'')'));
  perform pg_temp.ok(e <> 'OK', 'une serveuse ne vend pas d''entrées');

  -- Formules : chaque type d'établissement n'a que ses fonctions, et le serveur l'applique
  update public.bars set plan = 'bar' where id = bar;
  perform pg_temp.ok((select not kitchen_on from public.bars where id = bar), 'en passant à Snack-Bar, le module Cuisine se coupe');
  perform pg_temp.as_user(u_pdg);
  e := pg_temp.err('select public.gb_kitchen_toggle(true)');
  perform pg_temp.ok(e like '%Snack-Restaurant%', 'Snack-Bar : pas de module Cuisine');
  e := pg_temp.err('select public.gb_accounting(null)');
  perform pg_temp.ok(e like '%Snack-Restaurant%', 'Snack-Bar : pas de compta du mois');
  e := pg_temp.err(format('select public.gb_salary_set(%L, 50000)', s_srv));
  perform pg_temp.ok(e like '%Snack-Restaurant%', 'Snack-Bar : pas de paie');
  e := pg_temp.err('select public.gb_bar_opts(''{"f_print": true}'')');
  perform pg_temp.ok(e like '%Snack-Restaurant%', 'Snack-Bar : l''imprimante ne s''active pas');
  e := pg_temp.err('select public.gb_bar_opts(''{"f_ardoise": true}'')');
  perform pg_temp.ok(e = 'OK', 'Snack-Bar : l''ardoise reste disponible');
  e := pg_temp.err(format('select public.gb_admin_add_staff(%L, %L, ''Caisse 2'', ''caisse'', ''5555'')', u_pdg, gen_random_uuid()));
  perform pg_temp.ok(e like '%Snack-Bar comprend 1 caisse%', 'Snack-Bar : une seule caisse');
  e := pg_temp.err(format('select public.gb_admin_add_staff(%L, %L, ''Dir'', ''directeur'', ''5555'')', u_pdg, gen_random_uuid()));
  perform pg_temp.ok(e like '%directeur%', 'Snack-Bar : pas de directeur');
  update public.bars set plan = 'resto' where id = bar;
  perform public.gb_kitchen_toggle(true);
  perform pg_temp.ok((select kitchen_on from public.bars where id = bar), 'Snack-Restaurant : le module Cuisine s''active');
  e := pg_temp.err('select public.gb_bar_opts(''{"f_print": true}'')');
  perform pg_temp.ok(e = 'OK', 'Snack-Restaurant : l''imprimante s''active');
  e := pg_temp.err('select public.gb_bar_opts(''{"f_vip": true}'')');
  perform pg_temp.ok(e like '%Lounge%', 'Snack-Restaurant : pas de réservations VIP');
  e := pg_temp.err('select gb_private.need_opt(' || quote_literal(bar) || '::uuid, ''f_porte'', ''La porte'')');
  perform pg_temp.ok(e like '%Lounge%', 'une option de Lounge déjà cochée reste fermée avec Snack-Restaurant');
  update public.bars set plan = 'lounge' where id = bar;
  e := pg_temp.err('select gb_private.need_opt(' || quote_literal(bar) || '::uuid, ''f_porte'', ''La porte'')');
  perform pg_temp.ok(e = 'OK', 'Lounge : toutes les options');

  -- Abonnement : prix de test caché (1 mois, petit montant) puis effacé après paiement
  update public.bars set sub_test_price = 200 where id = bar;
  r := public.gb_admin_sub_push_start(u_pdg, 'resto', 12, 'mtn', '670000000');
  perform pg_temp.ok((r->>'amount')::int = 200, 'le prix de test remplace le prix normal (200 FCFA)');
  perform pg_temp.ok((select months from public.subscriptions where id = (r->>'id')::uuid) = 1, 'le prix de test donne 1 mois seulement');
  perform public.gb_admin_sub_push_done((r->>'id')::uuid, true, 'REF-TEST', null);
  perform pg_temp.ok((select sub_test_price is null and plan = 'resto' from public.bars where id = bar), 'après paiement réussi, le prix de test disparaît');
  -- Reçu automatique : créé en fin de transaction (on force ici le déclenchement), au nom du bar, pour le mail du PDG
  set constraints all immediate;
  perform pg_temp.ok(exists (select 1 from public.invoices i where i.subscription_id = (r->>'id')::uuid and i.number like 'TEST-%' and i.is_test
    and i.period_to = (select plan_until from public.bars where id = bar) and i.client->>'bar' = 'Bar des tests' and i.payer->>'role' = 'pdg'
    and i.email_to = array[lower(u_pdg::text || '@test.gesco')]), 'le paiement validé crée le reçu (période, client, payeur, destinataire)');
  perform pg_temp.as_user(u_srv);
  execute 'set local role authenticated';
  select count(*) into total from public.invoices;
  execute 'reset role';
  perform pg_temp.ok(total = 0, 'une serveuse ne voit pas les reçus d''abonnement');

  -- Bilan de la semaine (040) : chiffres calculés par la base, réservé à la direction, formule Snack-Restaurant au moins
  perform pg_temp.as_user(u_pdg);
  rid := public.gb_report_request();
  perform pg_temp.ok((select status = 'en_attente' and (stats->'ventes'->>'total')::int > 0 and jsonb_array_length(stats->'serveuses') >= 1
    and stats->'periode'->>'du' = date_trunc('week', gb_private.biz_date())::date::text from public.weekly_reports where id = rid),
    'le PDG demande le bilan : ventes de la semaine, serveuses et période calculées par la base');
  perform pg_temp.ok(public.gb_report_request() = rid, 'un bilan en préparation n''est pas recréé (pas de double appel à l''IA)');
  perform pg_temp.as_user(u_srv);
  e := pg_temp.err('select public.gb_report_request()');
  perform pg_temp.ok(e <> 'OK', 'une serveuse ne demande pas le bilan');
  execute 'set local role authenticated';
  select count(*) into total from public.weekly_reports;
  execute 'reset role';
  perform pg_temp.ok(total = 0, 'une serveuse ne lit pas le bilan de la semaine');
  update public.bars set plan = 'bar' where id = bar;
  perform pg_temp.as_user(u_pdg);
  e := pg_temp.err('select public.gb_report_request()');
  perform pg_temp.ok(e like '%Snack-Restaurant%', 'en Snack-Bar, le bilan intelligent est refusé');
  -- Formules (045) : anti-vol, plusieurs établissements, bon en photo, WhatsApp à partir de Snack-Restaurant
  perform pg_temp.ok(pg_temp.err('select public.gb_vigilance(7)') like '%anti-vol%Snack-Restaurant%'
    and pg_temp.err('select public.gb_group_overview()') like '%plusieurs établissements%Snack-Restaurant%'
    and pg_temp.err(format('select public.gb_admin_group_target(%L, %L)', u_pdg, bar)) like '%Snack-Restaurant%',
    'en Snack-Bar : contrôle anti-vol et vue plusieurs établissements refusés');
  perform pg_temp.as_user(u_cai);
  perform pg_temp.ok(pg_temp.err('select public.gb_bl_start()') like '%photo%Snack-Restaurant%', 'en Snack-Bar : bon de livraison en photo refusé');
  perform pg_temp.as_user(u_srv);
  perform pg_temp.ok(pg_temp.err('select public.gb_sub_request(''resto'', 1, ''orange'', ''TEST1234'')') <> 'OK', 'une serveuse ne paie pas l''abonnement');
  update public.bars set plan = 'resto' where id = bar;

  -- Bon de livraison en photo (041) : la lecture prépare, seule la validation de la caisse touche au stock, une seule fois
  perform pg_temp.as_user(u_cai);
  r := public.gb_bl_start(); bl := (r->>'id')::uuid;
  perform pg_temp.ok(bl is not null and (r->'produits')::text like '%Bière test%' and (r->'produits')::text not like '%Plat test%',
    'la caisse prépare la lecture d''un bon : produits du bar, sans les plats');
  e := pg_temp.err(format('select public.gb_bl_apply(%L, '''', %L)', bl, jsonb_build_array(jsonb_build_object('p', biere, 'q', 5))));
  perform pg_temp.ok(e like '%pas pu être lu%', 'un bon pas encore lu ne touche pas au stock');
  perform public.gb_admin_bl_done(bl, 'lu', '{"fournisseur": "Dépôt test", "lignes": []}'::jsonb, null, 'test', null);
  select stock into total from public.products where id = biere;
  r := public.gb_bl_apply(bl, 'Dépôt test', jsonb_build_array(jsonb_build_object('p', biere, 'q', 24, 'c', 450), jsonb_build_object('p', biere, 'q', 0)));
  perform pg_temp.ok((r->>'produits')::int = 1 and (r->>'montant')::int = 24 * 450
    and (select stock from public.products where id = biere) = total + 24 and (select cost from public.products where id = biere) = 450
    and exists (select 1 from public.stock_moves where bar_id = bar and product_id = biere and kind = 'appro' and qty = 24 and unit_cost = 450)
    and (select status = 'applique' and supplier = 'Dépôt test' from public.delivery_scans where id = bl)
    and exists (select 1 from public.audit_log where bar_id = bar and action = 'livraison_photo' and details->>'scan' = bl::text),
    'bon validé : stock, prix d''achat, mouvement, journal (avec la photo) mis à jour');
  e := pg_temp.err(format('select public.gb_bl_apply(%L, '''', %L)', bl, jsonb_build_array(jsonb_build_object('p', biere, 'q', 24))));
  perform pg_temp.ok(e like '%déjà ajouté%' and (select stock from public.products where id = biere) = total + 24, 'le même bon ne peut pas être ajouté deux fois');
  bl := (public.gb_bl_start()->>'id')::uuid;
  perform public.gb_admin_bl_done(bl, 'lu', '{"lignes": []}'::jsonb, null, 'test', null);
  e := pg_temp.err(format('select public.gb_bl_apply(%L, '''', %L)', bl, jsonb_build_array(jsonb_build_object('p', gen_random_uuid(), 'q', 3))));
  perform pg_temp.ok(e like '%introuvable%', 'un produit d''un autre bar est refusé');
  perform pg_temp.as_user(u_srv);
  e := pg_temp.err('select public.gb_bl_start()');
  perform pg_temp.ok(e like '%caisse%', 'une serveuse ne fait pas lire de bon de livraison');
  e := pg_temp.err(format('select public.gb_bl_apply(%L, '''', %L)', bl, jsonb_build_array(jsonb_build_object('p', biere, 'q', 3))));
  perform pg_temp.ok(e like '%caisse%', 'une serveuse ne valide pas de bon de livraison');
  execute 'set local role authenticated';
  select count(*) into total from public.delivery_scans;
  execute 'reset role';
  perform pg_temp.ok(total = 0, 'une serveuse ne voit pas les bons photographiés');
  perform pg_temp.as_user(u_pdg);
  execute 'set local role authenticated';
  select count(*) into total from public.delivery_scans;
  execute 'reset role';
  perform pg_temp.ok(total = 2, 'le PDG voit les bons photographiés de son bar');

  -- Contrôle (042) : faits par serveuse et anomalies, réservés à la direction
  insert into public.tickets(bar_id, day_id, number, waitress_id, client_label, status, total, created_at)
    values (bar, (select day_id from public.tickets where id = t1), 99999, s_srv, 'Jamais envoyée', 'draft', 600, now() - interval '3 hours');
  perform pg_temp.as_user(u_pdg);
  r := public.gb_vigilance(14);
  perform pg_temp.ok((r->'periode'->>'jours')::int = 14 and jsonb_typeof(r->'anomalies') = 'array'
    and exists (select 1 from jsonb_array_elements(r->'serveuses') s where s->>'nom' = 'Serveuse Test' and (s->>'tickets')::int >= 1
                and (s->>'brouillons')::int = 1 and (s->>'brouillons_montant')::int = 600),
    'le PDG voit le contrôle : ventes et commande jamais envoyée de la serveuse');
  perform pg_temp.as_user(u_srv);
  e := pg_temp.err('select public.gb_vigilance(14)');
  perform pg_temp.ok(e like '%directeur ou au PDG%', 'une serveuse ne voit pas le contrôle');
  perform pg_temp.as_user(u_cai);
  e := pg_temp.err('select public.gb_vigilance(14)');
  perform pg_temp.ok(e like '%directeur ou au PDG%', 'la caisse ne voit pas le contrôle');
  delete from public.tickets where number = 99999 and bar_id = bar;

  -- Plusieurs établissements (043) : création depuis le groupe, entrée dans l'autre bar, cloisonnement
  perform pg_temp.as_user(u_pdg);
  r := public.gb_group_overview();
  perform pg_temp.ok(r->'groupe' = 'null'::jsonb and jsonb_array_length(r->'bars') = 1 and (r->'bars'->0->>'id')::uuid = bar, 'PDG sans groupe : son seul établissement');
  insert into auth.users(id, email, aud, role) values (u_pdg2, u_pdg2 || '@staff.gescobar.app', 'authenticated', 'authenticated');
  r := public.gb_admin_group_new_bar(u_pdg, u_pdg2, 'Deuxième bar', 'Douala', '5678'); bar2 := (r->>'bar_id')::uuid;
  perform pg_temp.ok((select group_id is not null from public.bars where id = bar) and (select group_id from public.bars where id = bar) = (select group_id from public.bars where id = bar2)
    and (select owner_user = u_pdg and opts->>'billing_email' = lower(u_pdg || '@test.gesco') from public.bars where id = bar2)
    and exists (select 1 from public.staff where bar_id = bar2 and user_id = u_pdg2 and role = 'pdg' and name = 'PDG Test'),
    'nouvel établissement : même groupe, reçus vers le vrai patron, PDG du même nom');
  perform pg_temp.ok(gb_private.real_mail(u_pdg2 || '@staff.gescobar.app') is null and gb_private.real_mail(' A@B.CM ') = 'a@b.cm', 'adresses créées par GesCo jamais utilisées pour le courrier');
  r := public.gb_group_overview();
  perform pg_temp.ok(jsonb_array_length(r->'bars') = 2 and (r->'bars'->0->>'id')::uuid = bar and r->'bars'->1->>'nom' = 'Deuxième bar' and (r->'bars'->0->>'aujourdhui')::int >= 0,
    'vue d''ensemble : les deux établissements, le bar courant en premier');
  r := public.gb_admin_group_target(u_pdg, bar2);
  perform pg_temp.ok((r->>'user_id')::uuid = u_pdg2, 'passage dans l''autre établissement : compte PDG de ce bar');
  e := pg_temp.err(format('select public.gb_admin_group_target(%L, %L)', u_pdg, bar));
  perform pg_temp.ok(e like '%déjà dans cet%', 'pas de passage vers le bar où l''on est');
  e := pg_temp.err(format('select public.gb_admin_group_target(%L, %L)', u_srv, bar2));
  perform pg_temp.ok(e like '%Réservé au PDG%', 'une serveuse ne passe pas dans un autre établissement');
  e := pg_temp.err(format('select public.gb_admin_group_link(%L, %L)', u_cai, bar2));
  perform pg_temp.ok(e like '%Réservé au PDG%', 'la caisse ne relie pas d''établissement');
  perform pg_temp.as_user(u_pdg2);
  execute 'set local role authenticated';
  select count(*) into total from public.tickets;
  execute 'reset role';
  perform pg_temp.ok(total = 0 and public.gb_vigilance(7)->'serveuses' = '[]'::jsonb, 'dans le deuxième bar : aucune donnée du premier');
  perform pg_temp.as_user(u_srv);
  e := pg_temp.err('select public.gb_group_overview()');
  perform pg_temp.ok(e like '%Réservé au PDG%', 'une serveuse ne voit pas la vue d''ensemble');

  -- WhatsApp (044) : liaison par code envoyé depuis le téléphone, doublons ignorés, réponse manuelle = agent en pause
  update public.platform_config set wa_on = false where id = 1;
  perform pg_temp.as_user(u_pdg);
  e := pg_temp.err('select public.gb_wa_link_start()');
  perform pg_temp.ok(e like '%pas encore en service%' and public.gb_wa_status()->>'actif' = 'false', 'agent éteint : pas de code de liaison, carte cachée');
  update public.platform_config set wa_on = true, whatsapp = coalesce(nullif(whatsapp, ''), '237673383951') where id = 1;
  perform pg_temp.as_user(u_srv);
  e := pg_temp.err('select public.gb_wa_link_start()');
  perform pg_temp.ok(e <> 'OK', 'une serveuse ne relie pas de WhatsApp');
  perform pg_temp.as_user(u_pdg);
  r := public.gb_wa_link_start();
  st := r->>'texte';
  perform pg_temp.ok(st ~ '^GESCO [0-9]{6}$' and public.gb_wa_status()->>'actif' = 'true', 'agent allumé : code de liaison « GESCO 123456 »');
  r := public.gb_admin_wa_inbound('+237 699 00 00 01', 'Patron', 'wamid.test1', 'text', 'gesco 000000');
  perform pg_temp.ok(r->>'liaison' = 'invalide' or st = 'GESCO 000000', 'un mauvais code ne relie rien');
  r := public.gb_admin_wa_inbound('+237 699 00 00 01', 'Patron', 'wamid.test2', 'text', st);
  perform pg_temp.ok(r->>'liaison' = 'ok' and r->'qui'->>'role' = 'pdg' and (r->'qui'->>'bar_id')::uuid = bar, 'le bon code relie ce WhatsApp au PDG du bar');
  r := public.gb_admin_wa_inbound('+237 699 00 00 01', 'Patron', 'wamid.test2', 'text', st);
  perform pg_temp.ok((r->>'doublon')::boolean, 'un message reçu deux fois (renvoi de Meta) n''est traité qu''une fois');
  perform pg_temp.ok(public.gb_wa_status()->>'lie' = 'true' and not exists (select 1 from public.wa_link_codes where code = right(st, 6)), 'PDG relié, code effacé');
  r := public.gb_admin_wa_snapshot((select id from public.staff where user_id = u_pdg));
  perform pg_temp.ok(r is not null and r::text like '%Bar des tests%', 'l''agent lit les chiffres du bar du PDG relié');
  perform public.gb_admin_wa_echo('237699000001', 'wamid.test3', 'Je vous réponds moi-même');
  r := public.gb_admin_wa_inbound('237699000001', 'Patron', 'wamid.test4', 'text', 'ventes ?');
  perform pg_temp.ok((r->'contact'->>'pause')::boolean, 'BISMO répond depuis son téléphone : l''agent se met en pause');
  r := public.gb_admin_wa_inbound('237677000002', 'Inconnu', 'wamid.test5', 'text', 'Bonjour, c''est combien ?');
  perform pg_temp.ok(r->'qui' = 'null'::jsonb or r->'qui' is null, 'un numéro inconnu n''a accès à aucun bar');
  perform public.gb_wa_settings(p_unlink => true);
  perform pg_temp.ok(public.gb_wa_status()->>'lie' = 'false', 'le PDG délie son WhatsApp');

  -- Suspension : tout est bloqué, sauf la demande de réactivation du PDG
  update public.bars set suspended = true, suspend_reason = 'Test de suspension' where id = bar;
  perform pg_temp.as_user(u_srv);
  e := pg_temp.err(format('select public.gb_ticket_create(%L, %L)', gen_random_uuid(), 'Bloqué'));
  perform pg_temp.ok(e like 'ACCES_BLOQUE%', 'un bar suspendu ne peut plus créer de ticket');
  e := pg_temp.err('select public.gb_reactivation_send(''Svp'')');
  perform pg_temp.ok(e <> 'OK', 'une serveuse ne peut pas demander la réactivation');
  perform pg_temp.as_user(u_pdg);
  perform public.gb_reactivation_send('Nous avons payé', array[bar || '/reactivation-1-0.jpg'], '690000000');
  r := public.gb_reactivation_state();
  perform pg_temp.ok(r->>'reason' = 'Test de suspension' and r->'thread'->>'status' = 'transmis', 'le PDG envoie la demande de réactivation avec une preuve');
  e := pg_temp.err('select public.gb_reactivation_send(''x'', array[''autre-bar/reactivation-1-0.jpg''])');
  perform pg_temp.ok(e = 'Fichier non valide.', 'une preuve d''un autre bar est refusée');

  -- Console éditeur (046) : santé des bars, formules, état de l'IA réservés à l'éditeur
  perform pg_temp.as_user(u_pdg);
  perform pg_temp.ok(pg_temp.err('select public.gb_pf_ai()') <> 'OK' and pg_temp.err('select public.gb_pf_plans()') <> 'OK' and pg_temp.err('select public.gb_pf_ai_check()') <> 'OK',
    'un PDG ne voit ni l''état de l''IA ni la répartition des formules de la plateforme');
  r := gb_private.bar_health(bar);
  perform pg_temp.ok((r->>'score')::int between 0 and 100 and r->>'niveau' in ('nouveau', 'bon', 'moyen', 'faible') and jsonb_typeof(r->'conseils') = 'array'
    and (r->>'serveuses')::int >= 1, 'santé du bar : score sur 100, niveau et conseils');
  perform public.gb_admin_ai_health('ok', 'test');
  perform public.gb_admin_ai_health('credit', 'Your credit balance is too low');
  perform pg_temp.ok((select status = 'credit' and last_ok_at is not null and changed_at >= checked_at - interval '1 second' from gb_private.ai_health),
    'état de l''IA : crédit épuisé enregistré, dernier bon fonctionnement gardé');
  perform pg_temp.ok(pg_temp.err('select public.gb_admin_ai_health(''bizarre'', null)') like '%inconnu%', 'statut IA inconnu refusé');

  -- Isolation : un membre ne voit que son bar
  perform pg_temp.as_user(u_srv);
  execute 'set local role authenticated';
  select count(*) into total from public.bars;
  execute 'reset role';
  perform pg_temp.ok(total = 1, 'chaque compte ne voit que son propre bar (règles d''accès de la base)');
end $$;

-- Menu du jour : composé par le cuisinier seul, portions décomptées, plat épuisé bloqué
do $$
declare
  u_pdg uuid := gen_random_uuid(); u_srv uuid := gen_random_uuid(); u_cui uuid := gen_random_uuid();
  bar uuid; s_srv uuid; s_cui uuid; nd uuid; om uuid; pz uuid; t1 uuid := gen_random_uuid(); t2 uuid := gen_random_uuid(); e text; r jsonb; n int;
begin
  insert into auth.users(id, email, aud, role) values (u_pdg, u_pdg || '@test.gesco', 'authenticated', 'authenticated'),
    (u_srv, u_srv || '@test.gesco', 'authenticated', 'authenticated'), (u_cui, u_cui || '@test.gesco', 'authenticated', 'authenticated');
  perform public.gb_admin_create_bar(u_pdg, 'Bar du menu', 'Douala', 'PDG Menu', '1234');
  select s.bar_id into bar from public.staff s where s.user_id = u_pdg;
  update public.bars set plan = 'resto', plan_until = current_date + 30, kitchen_on = true, suspended = false where id = bar;
  s_srv := public.gb_admin_add_staff(u_pdg, u_srv, 'Serveuse Menu', 'serveuse', '1111');
  s_cui := public.gb_admin_add_staff(u_pdg, u_cui, 'Cuisine Menu', 'cuisine', '3333');
  insert into public.products(bar_id, name, category, price, stock, unit) values (bar, 'Ndolé', 'Cuisine', 3500, 0, 'plat') returning id into nd;
  insert into public.products(bar_id, name, category, price, stock, unit) values (bar, 'Omelette spaghetti', 'Cuisine', 1000, 0, 'plat') returning id into om;
  insert into public.products(bar_id, name, category, price, stock, unit) values (bar, 'Pizza', 'Cuisine', 5000, 0, 'plat') returning id into pz;

  -- Sans menu posé : tout plat se commande comme avant
  perform pg_temp.as_user(u_srv);
  perform public.gb_ticket_create(t1, 'Table menu');
  perform public.gb_ticket_set_qty(t1, pz, 1);
  perform pg_temp.ok((select qty from public.ticket_items where ticket_id = t1 and product_id = pz) = 1, 'sans menu du jour, tous les plats restent commandables');
  e := pg_temp.err(format('select public.gb_menu_set(%L, %L, 3, false)', nd, '{midi}'));
  perform pg_temp.ok(e like '%Seul le cuisinier%', 'une serveuse ne peut pas composer le menu du jour');
  perform pg_temp.as_user(u_pdg);
  e := pg_temp.err(format('select public.gb_menu_set(%L, %L, 3, false)', nd, '{midi}'));
  perform pg_temp.ok(e like '%Seul le cuisinier%', 'le PDG ne compose pas le menu : c''est le cuisinier');

  -- Le cuisinier pose le menu : Ndolé 3 portions (midi, soir), omelette sans limite (matin)
  perform pg_temp.as_user(u_cui);
  perform public.gb_menu_set(nd, '{soir,midi,midi}', 3, false);
  perform public.gb_menu_set(om, '{matin}', null, false);
  select services into r from (select to_jsonb(services) services from public.daily_menu where product_id = nd) x;
  perform pg_temp.ok(r = '["midi", "soir"]'::jsonb, 'services du plat rangés et sans doublon');
  e := pg_temp.err(format('select public.gb_menu_set(%L, %L, null, false)', gen_random_uuid(), '{midi}'));
  perform pg_temp.ok(e like '%introuvable%', 'un plat d''un autre bar ou inexistant est refusé');

  perform pg_temp.as_user(u_srv);
  e := pg_temp.err(format('select public.gb_ticket_set_qty(%L, %L, 2)', t1, pz));
  perform pg_temp.ok(e like '%pas au menu du jour%', 'un plat absent du menu du jour ne se commande plus');
  perform public.gb_ticket_set_qty(t1, nd, 2);
  e := pg_temp.err(format('select public.gb_ticket_set_qty(%L, %L, 4)', t1, nd));
  perform pg_temp.ok(e like '%Il ne reste que 1 portion(s)%', 'on ne commande pas plus de portions qu''il n''en reste');
  perform public.gb_ticket_create(t2, 'Table 2');
  perform public.gb_ticket_set_qty(t2, nd, 1);
  r := public.gb_menu_today();
  perform pg_temp.ok((select (x ->> 'used')::int from jsonb_array_elements(r -> 'items') x where x ->> 'product_id' = nd::text) = 3, 'les portions commandées sont décomptées');
  perform pg_temp.ok((select sold_out_at is not null from public.daily_menu where product_id = nd), 'l''heure d''épuisement est notée à la dernière portion');
  perform public.gb_ticket_set_qty(t2, nd, 0);
  perform public.gb_ticket_set_qty(t2, nd, 1);
  e := pg_temp.err(format('select public.gb_ticket_set_qty(%L, %L, 2)', t2, nd));
  perform pg_temp.ok(e like '%épuisé%', 'plat épuisé : plus aucune portion ne se commande');
  perform public.gb_ticket_set_qty(t1, om, 5);
  perform pg_temp.ok((select qty from public.ticket_items where ticket_id = t1 and product_id = om) = 5, 'sans nombre de portions, le plat se commande sans limite');

  -- Épuisé à la main puis remis en vente ; le journal garde la trace
  perform pg_temp.as_user(u_cui);
  perform public.gb_menu_set(om, '{matin}', null, true);
  perform pg_temp.as_user(u_srv);
  e := pg_temp.err(format('select public.gb_ticket_set_qty(%L, %L, 6)', t1, om));
  perform pg_temp.ok(e like '%épuisé%', 'un plat marqué épuisé par la cuisine est bloqué');
  perform pg_temp.as_user(u_cui);
  perform public.gb_menu_set(om, '{matin}', null, false);
  perform public.gb_menu_set(nd, '{midi,soir}', 5, false);
  perform pg_temp.ok((select sold_out_at is null from public.daily_menu where product_id = nd), 'des portions ajoutées remettent le plat en vente');
  perform pg_temp.ok((select count(*) from public.audit_log where bar_id = bar and action in ('menu_epuise', 'menu_remis')) = 2, 'épuisé et remis en vente sont notés au journal');

  -- Heures des services, bilan, reprise d'un jour précédent, retrait et vidage
  e := pg_temp.err('select public.gb_menu_hours(12, 11, 17)');
  perform pg_temp.ok(e like '%Heures invalides%', 'heures des services incohérentes refusées');
  perform public.gb_menu_hours(7, 12, 18);
  perform pg_temp.ok((public.gb_menu_today() -> 'hours') = '[7, 12, 18]'::jsonb, 'heures des services enregistrées');
  perform pg_temp.ok(jsonb_array_length(public.gb_menu_stats(7)) = 2, 'bilan du menu lisible par la cuisine');
  update public.daily_menu set day = day - 1 where bar_id = bar;
  n := public.gb_menu_copy(gb_private.biz_date() - 1);
  perform pg_temp.ok(n = 2 and (select count(*) from public.daily_menu where bar_id = bar and day = gb_private.biz_date()) = 2, 'le menu d''hier se reprend en un geste');
  perform public.gb_menu_set(om, '{}', null, false);
  perform pg_temp.ok(not exists (select 1 from public.daily_menu where product_id = om and day = gb_private.biz_date()), 'un plat sans service est retiré du menu');
  perform public.gb_menu_clear();
  perform pg_temp.as_user(u_srv);
  perform public.gb_ticket_set_qty(t1, pz, 2);
  perform pg_temp.ok((select qty from public.ticket_items where ticket_id = t1 and product_id = pz) = 2, 'menu vidé : tous les plats redeviennent commandables');
  e := pg_temp.err('select public.gb_menu_stats(7)');
  perform pg_temp.ok(e like '%Réservé%', 'le bilan du menu est réservé à la cuisine et à la direction');
end $$;

-- Droits du visiteur non connecté (rôle anon) : aucune table, aucune fonction sauf le signalement d'erreur
do $$
declare n int;
begin
  select count(*) into n from pg_class c join pg_namespace s on s.oid = c.relnamespace
   where s.nspname = 'public' and c.relkind = 'r' and has_table_privilege('anon', c.oid, 'select,insert,update,delete');
  perform pg_temp.ok(n = 0, 'le visiteur non connecté n''a accès à aucune table');
  select count(*) into n from pg_proc p join pg_namespace s on s.oid = p.pronamespace
   where s.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute') and p.proname <> 'gb_log_error';
  perform pg_temp.ok(n = 0, 'le visiteur non connecté ne peut appeler aucune fonction (sauf le signalement d''erreur)');
  select count(*) into n from pg_class c join pg_namespace s on s.oid = c.relnamespace
   where s.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity;
  perform pg_temp.ok(n = 0, 'toutes les tables ont les règles d''accès par ligne (RLS) activées');
  select count(*) into n from pg_proc p join pg_namespace s on s.oid = p.pronamespace
   where s.nspname in ('public', 'gb_private') and p.prosecdef and not coalesce(p.proconfig::text like '%search_path%', false);
  perform pg_temp.ok(n = 0, 'toutes les fonctions à droits élevés ont un search_path fixé');
end $$;

-- Tout est annulé : aucune donnée de test ne reste
do $$ begin raise exception 'TESTS_SERVEUR_OK'; end $$;
