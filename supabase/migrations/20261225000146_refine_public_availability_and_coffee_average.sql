-- Public figures: availability without sick periods, coffee average per day worked.
--
-- 1. list_public_availability(year) returns only conference trips and Winter
--    and Summer holidays. Sick periods stay in the Dashboard; until now they
--    were published as generic "unavailable" ranges. The public timelines show
--    those days like any other day.
-- 2. In get_public_work_analytics(year), the coffee average counts only the
--    coffees of days with work sessions, as the day count already did. Daily
--    coffee counts do not change.
--
-- Both bodies are the latest definitions (20261124122508) with only those
-- changes. Signatures and fields stay the same, and create or replace keeps
-- the grants. No table or row changes.

create or replace function public.get_public_work_analytics(p_year integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_current_year integer :=
    extract(year from (now() at time zone 'Europe/Amsterdam'))::integer;
  v_result jsonb;
begin
  if p_year < 2000
     or p_year > v_current_year then
    raise exception 'Year must be between 2000 and %', v_current_year
      using errcode = '22023';
  end if;

  with dashboard_owner as (
    select dm.owner_id
    from public.dashboard_members dm
    where dm.role = 'owner'
      and dm.owner_id = dm.user_id
    limit 1
  ),
  year_logs as (
    select
      dl.id,
      dl.log_date,
      dl.coffee_count
    from public.daily_logs dl
    join dashboard_owner owner
      on owner.owner_id = dl.owner_id
    where dl.log_date >= make_date(p_year, 1, 1)
      and dl.log_date < make_date(p_year + 1, 1, 1)
  ),
  daily_work as (
    select
      yl.id,
      yl.log_date,
      yl.coffee_count,
      count(ws.id) as session_count,
      coalesce(
        sum(
          case
            when ws.id is null
              or al.is_break then 0
            else (
              extract(
                epoch from (
                  ws.end_time -
                  ws.start_time
                )
              ) / 60
            )::integer
          end
        ),
        0
      )::integer as net_minutes
    from year_logs yl
    left join public.work_sessions ws
      on ws.daily_log_id = yl.id
    left join public.activity_labels al
      on al.id = ws.activity_label_id
    group by
      yl.id,
      yl.log_date,
      yl.coffee_count
  ),
  summary as (
    select
      coalesce(
        sum(dw.net_minutes),
        0
      )::integer as net_minutes,
      coalesce(
        sum(dw.coffee_count) filter (
          where dw.session_count > 0
        ),
        0
      )::integer as working_day_coffee_count,
      count(*) filter (
        where dw.session_count > 0
      )::integer as working_days
    from daily_work dw
  ),
  calendar_days as (
    select
      day::date as date
    from generate_series(
      make_date(p_year, 1, 1)::timestamp,
      make_date(p_year, 12, 31)::timestamp,
      interval '1 day'
    ) as day
  )
  select jsonb_build_object(
    'year',
    p_year,
    'average_net_minutes_per_working_day',
    case
      when s.working_days > 0 then
        round(
          s.net_minutes::numeric /
          s.working_days
        )::integer
      else 0
    end,
    'average_coffees_per_working_day',
    case
      when s.working_days > 0 then
        round(
          s.working_day_coffee_count::numeric /
          s.working_days,
          2
        )
      else 0::numeric
    end,
    'days',
    (
      select jsonb_agg(
        jsonb_build_object(
          'date',
          cd.date,
          'net_minutes',
          coalesce(
            dw.net_minutes,
            0
          ),
          'coffee_count',
          coalesce(
            dw.coffee_count,
            0
          )
        )
        order by cd.date
      )
      from calendar_days cd
      left join daily_work dw
        on dw.log_date = cd.date
    )
  )
  into v_result
  from summary s;

  return v_result;
end;
$$;

create or replace function public.list_public_availability(
  p_year integer
)
returns table (
  type text,
  start_date date,
  end_date date,
  label text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_year_start date;
  v_year_end date;
  v_current_year integer;
begin
  v_current_year :=
    extract(
      year from (now() at time zone 'Europe/Amsterdam')
    )::integer;

  if p_year < 2000
     or p_year > v_current_year + 5 then
    raise exception
      'Year must be between 2000 and five years after the current calendar year';
  end if;

  v_year_start :=
    make_date(
      p_year,
      1,
      1
    );

  v_year_end :=
    make_date(
      p_year,
      12,
      31
    );

  return query
  with dashboard_owner as (
    select dm.owner_id
    from public.dashboard_members dm
    where dm.role = 'owner'
      and dm.owner_id = dm.user_id
    limit 1
  ),
  conference_events as (
    select
      cp.owner_id,
      cp.event_name,
      cp.event_short_name,
      cp.start_date,
      cp.end_date,
      bool_or(
        cp.personal_attendance
      ) as personal_attendance,
      bool_or(
        cp.involves_trip
      ) as involves_trip
    from public.conference_presentations cp
    join dashboard_owner owner
      on owner.owner_id = cp.owner_id
    group by
      cp.owner_id,
      cp.event_name,
      cp.event_short_name,
      cp.start_date,
      cp.end_date
  ),
  public_ranges as (
    select
      'trip'::text as type,
      greatest(
        ce.start_date - 1,
        v_year_start
      ) as start_date,
      least(
        ce.end_date + 1,
        v_year_end
      ) as end_date,
      ce.event_short_name as label
    from conference_events ce
    where ce.personal_attendance
      and ce.involves_trip
      and ce.start_date - 1 <= v_year_end
      and ce.end_date + 1 >= v_year_start

    union all

    select
      case pbe.event_type
        when 'winter_holiday'
          then 'winter_holiday'
        when 'summer_holiday'
          then 'summer_holiday'
      end as type,
      greatest(
        pbe.start_date,
        v_year_start
      ) as start_date,
      least(
        pbe.end_date,
        v_year_end
      ) as end_date,
      case pbe.event_type
        when 'winter_holiday'
          then 'Winter holiday'
        when 'summer_holiday'
          then 'Summer holiday'
      end as label
    from public.planning_blocked_events pbe
    join dashboard_owner owner
      on owner.owner_id = pbe.owner_id
    where pbe.event_type in (
        'winter_holiday',
        'summer_holiday'
      )
      and pbe.start_date <= v_year_end
      and pbe.end_date >= v_year_start
  )
  select distinct
    public_ranges.type,
    public_ranges.start_date,
    public_ranges.end_date,
    public_ranges.label
  from public_ranges
  order by
    public_ranges.start_date asc,
    public_ranges.end_date asc,
    public_ranges.type asc,
    public_ranges.label asc;
end;
$$;

notify pgrst, 'reload schema';
