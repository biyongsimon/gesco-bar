-- 037 : dès que le reçu PDF est prêt, notification au PDG (et à la personne qui a payé, si c'est le directeur),
-- qui ouvre la rubrique Abonnement. L'e-mail reste un plus : le reçu est toujours disponible dans l'application.
create or replace function public.gb_admin_invoice_done(p_id uuid, p_pdf text, p_status text, p_error text) returns void
language plpgsql security definer set search_path = '' as $$
declare i public.invoices; first_pdf boolean; who uuid[];
begin
  select * into i from public.invoices where id = p_id;
  if not found then return; end if;
  first_pdf := i.pdf_path is null and p_pdf is not null;
  update public.invoices set pdf_path = coalesce(p_pdf, pdf_path), email_status = p_status, email_error = left(p_error, 500),
    email_at = case when p_status = 'envoye' then now() else email_at end, locked_at = null where id = p_id;
  if first_pdf and i.bar_id is not null then
    select array_agg(distinct x) into who from (
      select st.id x from public.staff st where st.bar_id = i.bar_id and st.role = 'pdg' and st.active
      union select s.requested_by from public.subscriptions s where s.id = i.subscription_id and s.requested_by is not null) t;
    perform gb_private.push(i.bar_id, who, i.title || ' disponible' || case when i.is_test then ' (test)' else '' end,
      format('%s · %s, %s mois · %s. Touchez pour l''ouvrir.', i.number, i.plan_label, i.months, gb_private.fcfa(i.amount)),
      './?tab=abo', 'recu-' || i.number);
  end if;
end $$;
revoke all on function public.gb_admin_invoice_done(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.gb_admin_invoice_done(uuid, text, text, text) to service_role;
