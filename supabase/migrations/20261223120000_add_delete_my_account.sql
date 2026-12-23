-- Lets a signed-in person delete their own account and everything only they
-- use. Households with other members are kept, without this person's name on
-- anything. Returns the photo addresses that nothing uses any more, so the app
-- can remove the files.
create or replace function public.delete_my_account()
returns text[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  my_households uuid[];
  photos text[];
begin
  if me is null then
    raise exception 'Not authenticated';
  end if;

  select coalesce(array_agg(m.household_id), '{}') into my_households
  from public.household_members m
  where m.user_id = me
    and not exists (
      select 1 from public.household_members other
      where other.household_id = m.household_id and other.user_id <> me
    );

  select array_agg(distinct p.image_url) into photos
  from (
    select image_url from public.recipes where household_id = any(my_households)
    union all
    select image_url from public.household_recipe_photos where household_id = any(my_households)
  ) p
  where p.image_url is not null;

  -- A shared household left without an owner passes to its longest-standing member.
  update public.household_members m set role = 'owner'
  where m.id in (
    select distinct on (other.household_id) other.id
    from public.household_members mine
    join public.household_members other
      on other.household_id = mine.household_id and other.user_id <> me
    where mine.user_id = me
      and mine.role = 'owner'
      and not exists (
        select 1 from public.household_members o
        where o.household_id = mine.household_id and o.user_id <> me and o.role = 'owner'
      )
    order by other.household_id, other.created_at
  );

  update public.community_recipe_reports set reporter_user_id = null where reporter_user_id = me;
  update public.community_recipe_reports set reporter_household_id = null
    where reporter_household_id = any(my_households);
  delete from public.households where id = any(my_households);

  update public.recipes set created_by = null where created_by = me;
  update public.pantry_items set created_by = null where created_by = me;
  update public.pantry_stock_history set created_by = null where created_by = me;
  update public.meal_plan_entries set created_by = null where created_by = me;
  update public.meal_batches set created_by = null where created_by = me;
  update public.receipt_scans set created_by = null where created_by = me;
  -- Removes the profile, memberships, ratings and notification settings too.
  delete from auth.users where id = me;

  return coalesce(
    (
      select array_agg(url) from unnest(photos) as url
      where not exists (select 1 from public.recipes r where r.image_url = url)
        and not exists (select 1 from public.household_recipe_photos h where h.image_url = url)
    ),
    '{}'
  );
end;
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
