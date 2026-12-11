-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Then: insert into admins values ('YOUR-EMAIL@example.com');   (this is your creator account)

create table places (
  id text primary key,
  data jsonb not null,                       -- same shape as an entry in places.js
  status text not null default 'pending',    -- pending | approved | rejected
  owner_email text,
  feature_requested boolean not null default false,
  created_at timestamptz not null default now()
);
create table events (
  id bigint generated always as identity primary key,
  visitor text not null,                     -- random id per browser, no personal info
  place_id text,
  type text not null,                        -- ping, page_*, view, card_click, directions_click, ...
  ts timestamptz not null default now()
);
create index on events (ts);
create index on events (place_id, type);
create table admins (email text primary key);

alter table places enable row level security;
alter table events enable row level security;
alter table admins enable row level security;

create function is_admin() returns boolean language sql security definer stable set search_path = public as
$$ select exists (select 1 from admins where lower(email) = lower(auth.jwt() ->> 'email')) $$;

create policy "read approved, own or admin" on places for select
  using (status = 'approved' or lower(owner_email) = lower(auth.jwt() ->> 'email') or is_admin());
create policy "owners submit" on places for insert to authenticated
  with check ((status = 'pending' and lower(owner_email) = lower(auth.jwt() ->> 'email')) or is_admin());
create policy "admin edits" on places for update using (is_admin()) with check (is_admin());
create policy "admin deletes" on places for delete using (is_admin());
create policy "anyone logs events" on events for insert with check (true);
create policy "admin reads events" on events for select using (is_admin());

create function admin_stats() returns json language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'not allowed'; end if;
  return json_build_object(
    'active_now', (select count(distinct visitor) from events where ts > now() - interval '2 minutes'),
    'day',   (select count(distinct visitor) from events where ts > now() - interval '1 day'),
    'week',  (select count(distinct visitor) from events where ts > now() - interval '7 days'),
    'month', (select count(distinct visitor) from events where ts > now() - interval '30 days'),
    'year',  (select count(distinct visitor) from events where ts > now() - interval '365 days'),
    'by_place', (select coalesce(json_agg(r), '[]'::json) from (
        select place_id,
               count(*) filter (where type = 'view') as views,
               count(*) filter (where type = 'card_click') as card_clicks,
               count(*) filter (where type in ('directions_click','link_click','share','wishlist_save','been_mark','walkthrough_play')) as actions
        from events where place_id is not null group by place_id order by 2 desc) r)
  );
end $$;

insert into storage.buckets (id, name, public) values ('photos', 'photos', true);
create policy "signed-in upload photos" on storage.objects for insert to authenticated with check (bucket_id = 'photos');
