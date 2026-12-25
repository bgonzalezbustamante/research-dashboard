-- Public figures suite for Winter Spruce rc.7: availability without sick
-- periods and the public coffee average.
--
-- Run the whole file in the Supabase SQL editor after the migration
-- refine_public_availability_and_coffee_average. It needs no test accounts and
-- no placeholders: it adds synthetic records dated 2001, reads both functions
-- as an anonymous visitor, and always ends with ROLLBACK, so nothing it writes
-- persists and no real record is changed.
-- A failed assertion raises an exception naming the check; success ends with
-- a single row: 'rc.7 public figures suite passed'.

begin;

-- Setup (as the database owner) -------------------------------------------------------

do $$
declare
  v_owner_id uuid;
  v_label_id uuid := gen_random_uuid();
  v_worked_log_id uuid := gen_random_uuid();
begin
  select dm.owner_id
    into v_owner_id
  from public.dashboard_members dm
  where dm.role = 'owner'
    and dm.user_id = dm.owner_id
  limit 1;

  if v_owner_id is null then
    raise exception 'Precondition: no Dashboard Owner found';
  end if;

  if exists (
    select 1
    from public.daily_logs dl
    where dl.owner_id = v_owner_id
      and dl.log_date between '2001-01-01' and '2001-12-31'
  ) then
    raise exception 'Precondition: 2001 already has daily logs';
  end if;

  -- One day with an hour of work and four coffees, one day with only three.
  insert into public.activity_labels (id, owner_id, name)
  values (v_label_id, v_owner_id, 'rc.7 QA figures label');

  insert into public.daily_logs (id, owner_id, log_date, coffee_count)
  values
    (v_worked_log_id, v_owner_id, '2001-01-02', 4),
    (gen_random_uuid(), v_owner_id, '2001-01-03', 3);

  insert into public.work_sessions (
    daily_log_id,
    activity_label_id,
    start_time,
    end_time,
    place
  )
  values (v_worked_log_id, v_label_id, '09:00', '10:00', 'QA');

  insert into public.planning_blocked_events (
    owner_id,
    event_type,
    start_date,
    end_date,
    notes
  )
  values
    (v_owner_id, 'sick', '2001-03-05', '2001-03-06', 'rc.7 QA private note'),
    (v_owner_id, 'administrative', '2001-04-02', '2001-04-03', null),
    (v_owner_id, 'summer_holiday', '2001-07-02', '2001-07-04', null),
    (v_owner_id, 'winter_holiday', '2001-12-30', '2002-01-02', null);
end;
$$;

-- Both functions keep their grants: anonymous visitors only ----------------------------

do $$
begin
  if not has_function_privilege('anon', 'public.list_public_availability(integer)', 'execute')
     or not has_function_privilege('anon', 'public.get_public_work_analytics(integer)', 'execute') then
    raise exception 'Anonymous visitors must be able to call both functions';
  end if;

  if has_function_privilege('authenticated', 'public.list_public_availability(integer)', 'execute')
     or has_function_privilege('authenticated', 'public.get_public_work_analytics(integer)', 'execute') then
    raise exception 'Signed-in users must not gain access to the public functions';
  end if;
end;
$$;

-- As an anonymous visitor ---------------------------------------------------------------

set local role anon;

do $$
declare
  v_ranges text;
  v_analytics jsonb;
  v_day jsonb;
begin
  select string_agg(
      concat_ws(' ', a.type, a.start_date, a.end_date, a.label),
      ', '
      order by a.start_date
    )
    into v_ranges
  from public.list_public_availability(2001) a;

  if v_ranges is distinct from
     'summer_holiday 2001-07-02 2001-07-04 Summer holiday, '
     || 'winter_holiday 2001-12-30 2001-12-31 Winter holiday' then
    raise exception 'Availability must list holidays only, got: %', v_ranges;
  end if;

  if exists (
    select 1
    from generate_series(
      2000,
      extract(year from now())::integer + 1
    ) as y(year)
    cross join lateral public.list_public_availability(y.year) a
    where a.type not in ('trip', 'winter_holiday', 'summer_holiday')
       or a.type is null
  ) then
    raise exception 'Availability returns a type other than trips and holidays';
  end if;

  v_analytics := public.get_public_work_analytics(2001);

  if (v_analytics ->> 'average_coffees_per_working_day')::numeric <> 4 then
    raise exception 'The coffee average must cover days with work only, got: %',
      v_analytics ->> 'average_coffees_per_working_day';
  end if;

  if (v_analytics ->> 'average_net_minutes_per_working_day')::integer <> 60 then
    raise exception 'The net-minutes average changed, got: %',
      v_analytics ->> 'average_net_minutes_per_working_day';
  end if;

  select d.value
    into v_day
  from jsonb_array_elements(v_analytics -> 'days') d
  where d.value ->> 'date' = '2001-01-03';

  if (v_day ->> 'coffee_count')::integer is distinct from 3
     or jsonb_array_length(v_analytics -> 'days') <> 365 then
    raise exception 'Daily coffee counts must stay as recorded, got: %', v_day;
  end if;
end;
$$;

reset role;

select 'rc.7 public figures suite passed' as result;

rollback;
