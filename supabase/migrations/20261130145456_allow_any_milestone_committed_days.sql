-- A capacity-bearing milestone may commit any whole number of days from 1 to
-- 15, not only 5, 10 or 15. The rule only widens, so every stored row passes.
-- The other milestone capacity rules (target date, FlowSavvy) are unchanged.

alter table public.paper_milestones
  drop constraint paper_milestones_committed_days_check,
  add constraint paper_milestones_committed_days_check
    check (
      committed_days is null
      or committed_days between 1 and 15
    );
