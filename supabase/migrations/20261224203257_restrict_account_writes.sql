-- Row rules let people change any column of their own profile and household,
-- including is_admin and the paid plan, and add themselves to any household.
-- Allow only what the app's settings change. New columns are read-only to
-- users until they're granted here. Sign-up, joining by invite code, billing
-- and account deletion don't rely on these grants.

revoke insert, update, delete, truncate on public.profiles from anon, authenticated;
grant update (display_name, dietary_preference, disliked_ingredients, units, avatar_url, avatar_emoji, avatar_bg)
  on public.profiles to authenticated;
drop policy "user can upsert own profile" on public.profiles;

revoke insert, update, delete, truncate on public.households from anon, authenticated;
grant update (name, region, cooking_machine, default_supermarket, household_size)
  on public.households to authenticated;
drop policy "authenticated can create household" on public.households;

-- Joining goes through join_household_by_code, which checks the invite code.
revoke insert, update, truncate on public.household_members from anon, authenticated;
revoke delete on public.household_members from anon;
drop policy "user can join as self" on public.household_members;

-- Recipe photos could be replaced or deleted by anyone signed in.
alter policy "authenticated update recipe images" on storage.objects
  using (bucket_id = 'recipe-images' and owner_id = (select auth.uid())::text);
alter policy "authenticated delete recipe images" on storage.objects
  using (bucket_id = 'recipe-images' and owner_id = (select auth.uid())::text);
