-- ============================================================
-- Lux Connect — Supabase Schema
-- Run this in the Supabase SQL Editor (once, in order)
-- ============================================================

-- Enable UUID generation
create extension if not exists "uuid-ossp";


-- ============================================================
-- TABLES
-- ============================================================

create table public.profiles (
  id         uuid primary key references auth.users on delete cascade,
  email      text not null,
  role       text not null default 'host'
               check (role in ('admin', 'leader', 'host', 'kids_volunteer', 'parent')),
  created_at timestamptz not null default now()
);

create table public.videos (
  id         uuid primary key default uuid_generate_v4(),
  title      text not null,
  url        text not null,
  category   text not null
               check (category in ('Sermon', 'Worship', 'Kids', 'Streaming', 'Training', 'Testimony')),
  thumbnail  text,
  featured   boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.announcements (
  id         uuid primary key default uuid_generate_v4(),
  title      text not null,
  body       text not null,
  pinned     boolean not null default false,
  audience   text not null default 'all'
               check (audience in ('all', 'admin', 'leader', 'host', 'kids_volunteer', 'parent')),
  created_at timestamptz not null default now()
);

create table public.small_groups (
  id           uuid primary key default uuid_generate_v4(),
  name         text not null,
  leader       text not null,
  schedule     text,
  location     text,
  description  text,
  discord_link text,
  category     text
);

create table public.pathways (
  id          uuid primary key default uuid_generate_v4(),
  name        text not null,
  description text
);

create table public.pathway_steps (
  id          uuid primary key default uuid_generate_v4(),
  pathway_id  uuid not null references public.pathways on delete cascade,
  title       text not null,
  description text,
  "order"     integer not null default 0
);

create index on public.pathway_steps (pathway_id, "order");

create table public.user_progress (
  id           uuid primary key default uuid_generate_v4(),
  user_id      uuid not null references auth.users on delete cascade,
  step_id      uuid not null references public.pathway_steps on delete cascade,
  completed_at timestamptz not null default now(),
  unique (user_id, step_id)
);

create table public.reactions (
  id       uuid primary key default uuid_generate_v4(),
  user_id  uuid not null references auth.users on delete cascade,
  video_id uuid not null references public.videos on delete cascade,
  type     text not null check (type in ('like', 'love', 'fire', 'pray')),
  unique (user_id, video_id, type)
);

create table public.comments (
  id         uuid primary key default uuid_generate_v4(),
  user_id    uuid not null references auth.users on delete cascade,
  video_id   uuid not null references public.videos on delete cascade,
  body       text not null,
  created_at timestamptz not null default now()
);

create table public.discord_servers (
  id           uuid primary key default uuid_generate_v4(),
  name         text not null,
  category     text not null,
  member_count integer,
  invite_link  text not null
);


-- ============================================================
-- AUTO-CREATE PROFILE ON SIGN-UP
-- ============================================================

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, role)
  values (new.id, new.email, 'host');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();


-- ============================================================
-- HELPER — get current user role without recursive RLS
-- ============================================================

create or replace function public.get_my_role()
returns text language sql security definer stable set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;


-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table public.profiles        enable row level security;
alter table public.videos          enable row level security;
alter table public.announcements   enable row level security;
alter table public.small_groups    enable row level security;
alter table public.pathways        enable row level security;
alter table public.pathway_steps   enable row level security;
alter table public.user_progress   enable row level security;
alter table public.reactions       enable row level security;
alter table public.comments        enable row level security;
alter table public.discord_servers enable row level security;


-- profiles
create policy "profiles_own_select"
  on public.profiles for select
  using (auth.uid() = id);

create policy "profiles_admin_select"
  on public.profiles for select
  using (public.get_my_role() = 'admin');

create policy "profiles_admin_update"
  on public.profiles for update
  using (public.get_my_role() = 'admin');

-- videos
create policy "videos_auth_select"
  on public.videos for select to authenticated
  using (true);

create policy "videos_admin_all"
  on public.videos for all
  using (public.get_my_role() = 'admin');

-- announcements
create policy "announcements_auth_select"
  on public.announcements for select to authenticated
  using (true);

create policy "announcements_admin_all"
  on public.announcements for all
  using (public.get_my_role() = 'admin');

-- small_groups
create policy "small_groups_auth_select"
  on public.small_groups for select to authenticated
  using (true);

create policy "small_groups_admin_all"
  on public.small_groups for all
  using (public.get_my_role() = 'admin');

-- pathways
create policy "pathways_auth_select"
  on public.pathways for select to authenticated
  using (true);

create policy "pathways_admin_all"
  on public.pathways for all
  using (public.get_my_role() = 'admin');

-- pathway_steps
create policy "pathway_steps_auth_select"
  on public.pathway_steps for select to authenticated
  using (true);

create policy "pathway_steps_admin_all"
  on public.pathway_steps for all
  using (public.get_my_role() = 'admin');

-- user_progress
create policy "user_progress_own_select"
  on public.user_progress for select
  using (auth.uid() = user_id);

create policy "user_progress_own_insert"
  on public.user_progress for insert
  with check (auth.uid() = user_id);

create policy "user_progress_own_delete"
  on public.user_progress for delete
  using (auth.uid() = user_id);

create policy "user_progress_admin_select"
  on public.user_progress for select
  using (public.get_my_role() = 'admin');

-- reactions
create policy "reactions_auth_select"
  on public.reactions for select to authenticated
  using (true);

create policy "reactions_own_all"
  on public.reactions for all
  using (auth.uid() = user_id);

-- comments
create policy "comments_auth_select"
  on public.comments for select to authenticated
  using (true);

create policy "comments_own_insert"
  on public.comments for insert
  with check (auth.uid() = user_id);

create policy "comments_own_delete"
  on public.comments for delete
  using (auth.uid() = user_id);

create policy "comments_admin_delete"
  on public.comments for delete
  using (public.get_my_role() = 'admin');

-- discord_servers
create policy "discord_auth_select"
  on public.discord_servers for select to authenticated
  using (true);

create policy "discord_admin_all"
  on public.discord_servers for all
  using (public.get_my_role() = 'admin');


-- ============================================================
-- SEED — four default pathways (optional, delete if not needed)
-- ============================================================

insert into public.pathways (name, description) values
  ('Discipleship',  'Core spiritual growth track for all church members.'),
  ('Volunteer',     'Onboarding and training for general church volunteers.'),
  ('Kids',          'Volunteer training for the Lux Kids ministry team.'),
  ('Streaming',     'Technical training for the livestream and production team.');
