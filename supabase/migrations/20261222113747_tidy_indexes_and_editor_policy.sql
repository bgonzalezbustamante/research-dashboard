-- Winter Spruce rc.7: two small findings of the database advisors.
--
-- 1. conference_presentations had two identical indexes on paper_id. The one
--    kept from the table's earlier name (paper_presentations) goes.
-- 2. The Website Editor assignments policy evaluated auth.uid() once per row.
--    Wrapped in a select, it is evaluated once per query. Who can see which
--    rows does not change.

drop index public.paper_presentations_paper_id_idx;

alter policy "Editors and owners can view Website Editor assignments"
  on public.paper_website_editors
  using (
    user_id = (select auth.uid())
    or private.can_edit_paper(paper_id)
  );
