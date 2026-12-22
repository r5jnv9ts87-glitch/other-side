-- Applied via Supabase migration member_public_profiles. Reference only.
create table public.member_profiles (
 user_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
 handle text not null unique check (handle ~ '^[a-z0-9_]{3,24}$'),
 display_name text not null check (char_length(btrim(display_name)) between 1 and 48),
 bio text not null default '' check (char_length(bio) <= 320)
);
alter table public.member_profiles enable row level security;
revoke all on public.member_profiles from anon,authenticated;
grant select on public.member_profiles to anon,authenticated;
grant insert (user_id,handle,display_name,bio), update (handle,display_name,bio),delete on public.member_profiles to authenticated;
create policy "Public profile read" on public.member_profiles for select to anon,authenticated using (true);
create policy "Own profile insert" on public.member_profiles for insert to authenticated with check ((select auth.uid())=user_id);
create policy "Own profile update" on public.member_profiles for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy "Own profile delete" on public.member_profiles for delete to authenticated using ((select auth.uid())=user_id);
