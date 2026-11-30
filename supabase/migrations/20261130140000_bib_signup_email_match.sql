-- A password sign-in may only finalize the pending BIB sign-ups made with its own email.
-- The previous definition linked every reserved ticket to whichever account signed in next.
-- security definer: service_role cannot read auth.users, so the function reads it as its owner.
create or replace function public.finalize_bib_signup(p_user_id uuid)
returns uuid[] language plpgsql security definer set search_path='' as $$
declare linked uuid[] := '{}'; item record; account_email text;
begin
  select lower(btrim(u.email)) into account_email
    from auth.users u
    where u.id=p_user_id and u.email_confirmed_at is not null;
  if account_email is null or account_email='' then return linked; end if;

  for item in select * from public.bib_registration_tickets
    where state='reserved' and email=account_email and reservation_expires_at>clock_timestamp()
    order by created_at for update
  loop
    begin
      insert into public.runner_access(user_id,runner_id) values (p_user_id,item.runner_id)
        on conflict (runner_id) do nothing;
      if exists(select 1 from public.runner_access where user_id=p_user_id and runner_id=item.runner_id) then
        update public.bib_registration_tickets set state='finalized',finalized_at=clock_timestamp() where ticket_hash=item.ticket_hash;
        linked := array_append(linked,item.runner_id);
      end if;
    exception when unique_violation then null;
    end;
  end loop;
  return linked;
end $$;

revoke execute on function public.finalize_bib_signup(uuid) from public,anon,authenticated;
grant execute on function public.finalize_bib_signup(uuid) to service_role;
