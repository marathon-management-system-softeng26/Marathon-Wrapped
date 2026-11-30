-- Demonstration data for HERO-10K-002 (synthetic runner). NOT a real race record.
-- Adds a labeled demo result and links the registration to runner-a@demo.marathon.test.
-- Safe to run twice. Nothing else is changed. The mockup source link is what makes the app label it "Demo result".
do $$
declare
  target uuid; target_event bigint; demo_run uuid; demo_user uuid; owner_id uuid;
begin
  select r.id, r.event_id into strict target, target_event
    from public.runners r where r.bib_number='HERO-10K-002' and r.source_kind='legacy';
  -- Reuse the mock import run that already carries the other demo results.
  select o.published_run_id into strict demo_run from public.official_race_results o
    where o.event_id=target_event and o.source_uid='mock-HERO-10K-001';
  select u.id into strict demo_user from auth.users u where u.email='runner-a@demo.marathon.test';

  select a.user_id into owner_id from public.runner_access a where a.runner_id=target;
  if owner_id is not null and owner_id<>demo_user then
    raise exception 'HERO-10K-002 is already linked to another account; nothing changed';
  end if;

  insert into public.official_race_results(runner_id,event_id,bib,name,distance,gender,division,status,
      finish_time_ms,net_time_ms,overall_rank,division_rank,gender_rank,source_uid,source_url,published_run_id,mock_splits)
    select r.id,r.event_id,r.bib_number,r.name,'10K',r.gender,'10K','finished',
      3540000,3522000,2,2,1,'mock-HERO-10K-002','https://results.scorenow.co.id/mockup',demo_run,
      '[{"kilometer":1,"distanceMeters":1000,"splitSeconds":365.692,"elapsedSeconds":365.692},{"kilometer":2,"distanceMeters":2000,"splitSeconds":369.242,"elapsedSeconds":734.934},{"kilometer":3,"distanceMeters":3000,"splitSeconds":372.792,"elapsedSeconds":1107.726},{"kilometer":4,"distanceMeters":4000,"splitSeconds":337.288,"elapsedSeconds":1445.014},{"kilometer":5,"distanceMeters":5000,"splitSeconds":340.839,"elapsedSeconds":1785.853},{"kilometer":6,"distanceMeters":6000,"splitSeconds":344.389,"elapsedSeconds":2130.242},{"kilometer":7,"distanceMeters":7000,"splitSeconds":347.94,"elapsedSeconds":2478.182},{"kilometer":8,"distanceMeters":8000,"splitSeconds":351.49,"elapsedSeconds":2829.672},{"kilometer":9,"distanceMeters":9000,"splitSeconds":355.04,"elapsedSeconds":3184.712},{"kilometer":10,"distanceMeters":10000,"splitSeconds":337.288,"elapsedSeconds":3522}]'::jsonb
    from public.runners r where r.id=target
    on conflict (runner_id) do nothing;

  insert into public.runner_access(user_id,runner_id) values (demo_user,target)
    on conflict (runner_id) do nothing;
end $$;
