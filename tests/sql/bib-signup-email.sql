begin;

-- Catches a sign-in that collects another person's pending BIB, an unconfirmed email that
-- collects its own too early, an expired reservation, and browser grants on the function.
do $$
declare
  owner_user uuid := gen_random_uuid();
  other_user uuid := gen_random_uuid();
  unconfirmed uuid := gen_random_uuid();
  mine uuid := gen_random_uuid();
  theirs uuid := gen_random_uuid();
  pending uuid := gen_random_uuid();
  stale uuid := gen_random_uuid();
  event bigint;
  category bigint;
  browser text;
begin
  insert into auth.users(id,email,email_confirmed_at) values
    (owner_user,'  Owner@Example.invalid ',clock_timestamp()),
    (other_user,'other@example.invalid',clock_timestamp()),
    (unconfirmed,'pending@example.invalid',null);
  insert into public.events(name,event_date) values ('Sign-up race','2027-08-17') returning id into event;
  insert into public.categories(event_id,name,distance_km,min_age) values (event,'5K',5,13) returning id into category;
  insert into public.runners(id,category_id,bib_number,name,date_of_birth,gender,email,phone,id_type,id_number,jersey_size)
    select id,category,bib,bib,'1990-01-01','F',bib||'@example.invalid','0','Passport',bib,'M'
    from (values (mine,'S1'),(theirs,'S2'),(pending,'S3'),(stale,'S4')) as fixture(id,bib);
  insert into public.bib_registration_tickets(ticket_hash,event_id,runner_id,state,email,expires_at,reservation_expires_at)
    select repeat(digit,64),event,runner,'reserved',email,clock_timestamp()+interval '15 minutes',clock_timestamp()+remaining
    from (values
      ('1',mine,'owner@example.invalid',interval '1 hour'),
      ('2',theirs,'other@example.invalid',interval '1 hour'),
      ('3',pending,'pending@example.invalid',interval '1 hour'),
      ('4',stale,'owner@example.invalid',interval '-1 hour')
    ) as ticket(digit,runner,email,remaining);

  assert public.finalize_bib_signup(gen_random_uuid()) = '{}', 'an absent account links nothing';
  assert public.finalize_bib_signup(unconfirmed) = '{}', 'an unconfirmed email links nothing';
  assert public.finalize_bib_signup(owner_user) = array[mine], 'only the matching, unexpired sign-up links';
  assert (select count(*) from public.runner_access where user_id=owner_user) = 1;
  assert (select state from public.bib_registration_tickets where runner_id=theirs) = 'reserved',
    'another email''s sign-up must stay pending';
  assert public.finalize_bib_signup(owner_user) = '{}', 'a second sign-in changes nothing';
  assert public.finalize_bib_signup(other_user) = array[theirs], 'the rightful account still gets its BIB';
  assert not exists(select 1 from public.runner_access where runner_id in (pending,stale));

  foreach browser in array array['anon','authenticated'] loop
    assert not has_function_privilege(browser,'public.finalize_bib_signup(uuid)','execute');
  end loop;
  assert has_function_privilege('service_role','public.finalize_bib_signup(uuid)','execute');
end $$;

rollback;
