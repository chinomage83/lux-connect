-- ============================================================
-- Lux Kids Wing — Schema Addition (idempotent — safe to re-run)
-- ============================================================


-- ============================================================
-- 1. ADD kids_team TO profiles ROLE CONSTRAINT
-- ============================================================

do $$
declare
  v_con text;
begin
  -- Drop existing role check constraint (whatever it's named)
  select conname into v_con
  from pg_constraint
  where conrelid = 'public.profiles'::regclass
    and contype  = 'c'
    and pg_get_constraintdef(oid) like '%kids_volunteer%';

  if v_con is not null then
    execute 'alter table public.profiles drop constraint ' || quote_ident(v_con);
  end if;
end;
$$;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('admin', 'leader', 'host', 'kids_volunteer', 'parent', 'kids_team'));


-- ============================================================
-- 2. TABLES
-- ============================================================

create table if not exists public.luxkids_content (
  id           uuid primary key default gen_random_uuid(),
  week_start   date not null,
  content_type text not null
                 check (content_type in ('parent_video','worship','emily','table_talks','activity','prayers')),
  title        text not null,
  url          text,
  description  text,
  posted_by    uuid references public.profiles(id) on delete set null,
  created_at   timestamptz not null default now()
);

create index if not exists luxkids_content_week_start_idx on public.luxkids_content (week_start desc);

-- Ensure unique constraints exist even if tables were created without them
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.luxkids_months'::regclass and conname = 'luxkids_months_month_year_key'
  ) then
    alter table public.luxkids_months add constraint luxkids_months_month_year_key unique (month, year);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.luxkids_checklist'::regclass and conname = 'luxkids_checklist_month_year_task_key'
  ) then
    alter table public.luxkids_checklist add constraint luxkids_checklist_month_year_task_key unique (month, year, task);
  end if;
end;
$$;

create table if not exists public.luxkids_months (
  id         uuid primary key default gen_random_uuid(),
  month      integer not null check (month between 1 and 12),
  year       integer not null,
  theme      text,
  scripture  text,
  rnm_series text,
  ship_date  date,
  status     text not null default 'planning'
               check (status in ('planning','in_production','shipped','launched')),
  notes      text,
  created_at timestamptz not null default now(),
  unique (month, year)
);

create table if not exists public.luxkids_checklist (
  id             uuid primary key default gen_random_uuid(),
  month          integer not null check (month between 1 and 12),
  year           integer not null,
  task           text not null,
  owner_role     text not null,
  deadline_label text not null,
  sort_order     integer not null default 0,
  completed      boolean not null default false,
  completed_by   uuid references public.profiles(id) on delete set null,
  completed_at   timestamptz,
  unique (month, year, task)
);

create index if not exists luxkids_checklist_idx on public.luxkids_checklist (year, month, sort_order);

create table if not exists public.luxkids_families (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid references public.profiles(id) on delete set null,
  family_name         text not null,
  child_count         integer not null default 1,
  scholarship         boolean not null default false,
  approved            boolean not null default false,
  approved_by         uuid references public.profiles(id) on delete set null,
  subscription_active boolean not null default false,
  created_at          timestamptz not null default now()
);

create table if not exists public.luxkids_resources (
  id            uuid primary key default gen_random_uuid(),
  title         text not null,
  description   text,
  file_url      text,
  resource_type text check (resource_type in ('activity_sheet','prayer_card','table_talks','welcome_letter','other')),
  month         integer check (month between 1 and 12),
  year          integer,
  uploaded_by   uuid references public.profiles(id) on delete set null,
  created_at    timestamptz not null default now()
);

create table if not exists public.luxkids_team_lanes (
  id      uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade unique,
  lane    text not null check (lane in ('Leadership','Curriculum','Design','Video','Production','Assembly'))
);


-- ============================================================
-- 3. ROW LEVEL SECURITY
-- ============================================================

alter table public.luxkids_content    enable row level security;
alter table public.luxkids_months     enable row level security;
alter table public.luxkids_checklist  enable row level security;
alter table public.luxkids_families   enable row level security;
alter table public.luxkids_resources  enable row level security;
alter table public.luxkids_team_lanes enable row level security;

create or replace function public.is_kids_team()
returns boolean language sql security definer stable set search_path = public as $$
  select get_my_role() in ('admin','kids_team')
$$;

create or replace function public.is_kids_role()
returns boolean language sql security definer stable set search_path = public as $$
  select get_my_role() in ('admin','kids_team','kids_volunteer','parent')
$$;

-- luxkids_content
drop policy if exists "lk_content_select" on public.luxkids_content;
drop policy if exists "lk_content_insert" on public.luxkids_content;
drop policy if exists "lk_content_update" on public.luxkids_content;
drop policy if exists "lk_content_delete" on public.luxkids_content;
create policy "lk_content_select" on public.luxkids_content for select using (public.is_kids_role());
create policy "lk_content_insert" on public.luxkids_content for insert with check (public.is_kids_team());
create policy "lk_content_update" on public.luxkids_content for update using (public.is_kids_team());
create policy "lk_content_delete" on public.luxkids_content for delete using (public.is_kids_team());

-- luxkids_months
drop policy if exists "lk_months_select" on public.luxkids_months;
drop policy if exists "lk_months_insert" on public.luxkids_months;
drop policy if exists "lk_months_update" on public.luxkids_months;
drop policy if exists "lk_months_delete" on public.luxkids_months;
create policy "lk_months_select" on public.luxkids_months for select using (public.is_kids_team());
create policy "lk_months_insert" on public.luxkids_months for insert with check (public.is_kids_team());
create policy "lk_months_update" on public.luxkids_months for update using (public.is_kids_team());
create policy "lk_months_delete" on public.luxkids_months for delete using (get_my_role() = 'admin');

-- luxkids_checklist
drop policy if exists "lk_checklist_select" on public.luxkids_checklist;
drop policy if exists "lk_checklist_insert" on public.luxkids_checklist;
drop policy if exists "lk_checklist_update" on public.luxkids_checklist;
drop policy if exists "lk_checklist_delete" on public.luxkids_checklist;
create policy "lk_checklist_select" on public.luxkids_checklist for select using (public.is_kids_team());
create policy "lk_checklist_insert" on public.luxkids_checklist for insert with check (public.is_kids_team());
create policy "lk_checklist_update" on public.luxkids_checklist for update using (public.is_kids_team());
create policy "lk_checklist_delete" on public.luxkids_checklist for delete using (get_my_role() = 'admin');

-- luxkids_families
drop policy if exists "lk_families_admin" on public.luxkids_families;
drop policy if exists "lk_families_own"   on public.luxkids_families;
create policy "lk_families_admin" on public.luxkids_families for all    using (get_my_role() = 'admin');
create policy "lk_families_own"   on public.luxkids_families for select using (auth.uid() = user_id);

-- luxkids_resources
drop policy if exists "lk_resources_select" on public.luxkids_resources;
drop policy if exists "lk_resources_insert" on public.luxkids_resources;
drop policy if exists "lk_resources_update" on public.luxkids_resources;
drop policy if exists "lk_resources_delete" on public.luxkids_resources;
create policy "lk_resources_select" on public.luxkids_resources for select using (public.is_kids_role());
create policy "lk_resources_insert" on public.luxkids_resources for insert with check (public.is_kids_team());
create policy "lk_resources_update" on public.luxkids_resources for update using (public.is_kids_team());
create policy "lk_resources_delete" on public.luxkids_resources for delete using (public.is_kids_team());

-- luxkids_team_lanes
drop policy if exists "lk_lanes_select" on public.luxkids_team_lanes;
drop policy if exists "lk_lanes_all"    on public.luxkids_team_lanes;
create policy "lk_lanes_select" on public.luxkids_team_lanes for select using (public.is_kids_team());
create policy "lk_lanes_all"    on public.luxkids_team_lanes for all    using (get_my_role() = 'admin');


-- ============================================================
-- 4. CHECKLIST SEED FUNCTION
-- ============================================================

create or replace function public.seed_lk_checklist(p_month integer, p_year integer)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.luxkids_checklist
    (month, year, task, owner_role, deadline_label, sort_order)
  values
    (p_month, p_year, 'RNM series selected',                             'admin',     'Ongoing',    1),
    (p_month, p_year, 'Monthly theme + scripture confirmed',             'admin',     'Pre-10th',   2),
    (p_month, p_year, 'Family sign-ups + scholarships approved',         'admin',     'Ongoing',    3),
    (p_month, p_year, 'Designer building main pieces',                   'kids_team', 'Pre-10th',   4),
    (p_month, p_year, '7 Daily Prayers drafted (all 4 weeks)',           'kids_team', 'By 10th',    5),
    (p_month, p_year, 'Table Talks drafted (all 4 weeks)',               'kids_team', 'By 10th',    6),
    (p_month, p_year, 'Weekly activities drafted (all 4 weeks)',         'kids_team', 'By 10th',    7),
    (p_month, p_year, 'Parent video raw footage filmed + delivered',     'kids_team', 'By 10th',    8),
    (p_month, p_year, 'All curriculum edited + in Master Sheet',         'kids_team', 'By 17th',    9),
    (p_month, p_year, 'Curriculum placed into design in Affinity',       'kids_team', '17th-20th',  10),
    (p_month, p_year, 'Parent videos edited + uploaded to YouTube/RNM', 'kids_team', 'By 20th',    11),
    (p_month, p_year, 'All design assets finalized',                     'kids_team', 'By 20th',    12),
    (p_month, p_year, 'RNM uploads scheduled',                           'kids_team', 'By 20th',    13),
    (p_month, p_year, 'Supplies purchased; inventory log updated',       'kids_team', 'Before 20th',14),
    (p_month, p_year, 'Printed on Epson 3850 / Cricut work done',        'kids_team', '20th-24th',  15),
    (p_month, p_year, 'Families prayed for; prayer cards written',       'kids_team', '20th-24th',  16),
    (p_month, p_year, 'Boxes packed in standard order',                  'kids_team', '20th-24th',  17),
    (p_month, p_year, 'Boxes labeled and shipped',                       'kids_team', 'By 25th',    18),
    (p_month, p_year, 'Discord weekly posts scheduled',                  'kids_team', 'By 1st',     19),
    (p_month, p_year, 'Month launches',                                  'kids_team', '1st',        20)
  on conflict (month, year, task) do nothing;
end;
$$;


-- ============================================================
-- 5. SEED May 2026 + June 2026
-- ============================================================

insert into public.luxkids_months (month, year, status) values
  (5, 2026, 'in_production'),
  (6, 2026, 'planning')
on conflict (month, year) do nothing;

select public.seed_lk_checklist(5, 2026);
select public.seed_lk_checklist(6, 2026);


-- ============================================================
-- 6. STORAGE BUCKET (manual step in Supabase Dashboard)
--    Storage → New bucket → name: luxkids-resources → Private
--
--    Then in Storage → Policies add:
--    SELECT: get_my_role() in ('admin','kids_team','kids_volunteer','parent')
--    INSERT: get_my_role() in ('admin','kids_team')
--    DELETE: get_my_role() in ('admin','kids_team')
-- ============================================================
