-- 044b · Interrupteur de l'agent WhatsApp : « Relier mon WhatsApp » n'apparaît dans GesCo qu'une fois le numéro branché
-- chez Meta (platform_config.wa_on, mis à vrai par BISMO Agency). Avant, un PDG enverrait son code dans le vide.
alter table public.platform_config add column if not exists wa_on boolean not null default false;
comment on column public.platform_config.wa_on is 'Agent WhatsApp en service (numéro branché chez Meta) : affiche « Relier mon WhatsApp » dans GesCo.';

create or replace function public.gb_wa_status()
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare c record; l public.wa_links; pc public.platform_config;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_manager(c.srole);
  select * into l from public.wa_links where staff_id = c.sid;
  select * into pc from public.platform_config where id = 1;
  return jsonb_build_object('actif', coalesce(pc.wa_on, false) and gb_private.wa_phone(pc.whatsapp) is not null,
    'lie', l.phone is not null, 'numero', case when l.phone is not null then '+' || left(l.phone, 3) || ' ••• ' || right(l.phone, 4) end,
    'alertes', coalesce(l.notify, true), 'depuis', l.linked_at, 'numero_gesco', gb_private.wa_phone(pc.whatsapp));
end $$;
revoke all on function public.gb_wa_status() from public, anon;
grant execute on function public.gb_wa_status() to authenticated;

create or replace function public.gb_wa_link_start()
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c record; k text; num text;
begin
  select * into c from gb_private.ctx(); perform gb_private.need_manager(c.srole);
  select gb_private.wa_phone(whatsapp) into num from public.platform_config where id = 1 and wa_on;
  if num is null then raise exception 'Le WhatsApp de GesCo n''est pas encore en service.'; end if;
  delete from public.wa_link_codes where staff_id = c.sid or expires_at < now();
  loop
    k := lpad((floor(random() * 1000000))::int::text, 6, '0');
    exit when not exists (select 1 from public.wa_link_codes where code = k);
  end loop;
  insert into public.wa_link_codes(code, staff_id, expires_at) values (k, c.sid, now() + interval '30 minutes');
  return jsonb_build_object('code', k, 'texte', 'GESCO ' || k, 'numero', num, 'expire', now() + interval '30 minutes');
end $$;
revoke all on function public.gb_wa_link_start() from public, anon;
grant execute on function public.gb_wa_link_start() to authenticated;
