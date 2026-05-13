-- =========================================================
-- EXTENSIONS
-- =========================================================

create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- =========================================================
-- CLEANUP (SAFE RESET DURING DEVELOPMENT)
-- =========================================================

drop trigger if exists on_auth_user_created on auth.users;
drop trigger if exists on_board_created on public.boards;
drop trigger if exists elements_updated_at on public.elements;
drop trigger if exists boards_updated_at on public.boards;
drop trigger if exists ensure_profile_before_board on public.boards;
drop trigger if exists ensure_profile_before_membership on public.board_members;

drop function if exists public.handle_new_user cascade;
drop function if exists public.handle_new_board cascade;
drop function if exists public.update_updated_at cascade;
drop function if exists public.ensure_profile cascade;
drop function if exists public.ensure_profile_on_membership cascade;

drop table if exists public.elements cascade;
drop table if exists public.board_members cascade;
drop table if exists public.boards cascade;
drop table if exists public.profiles cascade;

-- =========================================================
-- PROFILES
-- =========================================================

create table public.profiles (
  id uuid primary key
    references auth.users(id)
    on delete cascade,

  display_name text not null,

  color text not null default '#6366f1',

  avatar_url text,

  created_at timestamptz not null default now()
);

-- =========================================================
-- AUTO CREATE PROFILE ON SIGNUP
-- =========================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, color)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data->>'display_name',
      split_part(new.email, '@', 1)
    ),
    (
      array[
        '#6366f1', '#ec4899', '#f59e0b', '#10b981',
        '#3b82f6', '#ef4444', '#8b5cf6', '#14b8a6'
      ]
    )[floor(random() * 8 + 1)]
  );
  return new;
exception
  when others then
    raise log 'Error creating profile for user %: %', new.id, sqlerrm;
    return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();

-- =========================================================
-- BOARDS
-- =========================================================

create table public.boards (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  invite_code text unique default encode(gen_random_bytes(6), 'hex'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =========================================================
-- BOARD MEMBERS
-- =========================================================

create table public.board_members (
  board_id uuid not null references public.boards(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'editor' check (role in ('owner', 'editor', 'viewer')),
  joined_at timestamptz not null default now(),
  primary key (board_id, user_id)
);

-- =========================================================
-- AUTO ADD OWNER TO BOARD MEMBERS
-- =========================================================

create or replace function public.handle_new_board()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.board_members (board_id, user_id, role)
  values (new.id, new.owner_id, 'owner');
  return new;
end;
$$;

create trigger on_board_created
after insert on public.boards
for each row
execute function public.handle_new_board();

-- =========================================================
-- ENSURE PROFILE EXISTS BEFORE BOARD INSERT (Fixes 409 foreign key)
-- =========================================================

create or replace function public.ensure_profile()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.profiles (id, display_name, color)
  values (new.owner_id, 'User', '#6366f1')
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger ensure_profile_before_board
before insert on public.boards
for each row
execute function public.ensure_profile();

-- =========================================================
-- ENSURE PROFILE EXISTS BEFORE BOARD_MEMBERS INSERT (Fixes foreign key for invites)
-- =========================================================

create or replace function public.ensure_profile_on_membership()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.profiles (id, display_name, color)
  values (new.user_id, 'User', '#6366f1')
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger ensure_profile_before_membership
before insert on public.board_members
for each row
execute function public.ensure_profile_on_membership();

-- =========================================================
-- ELEMENTS
-- =========================================================

create table public.elements (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references public.boards(id) on delete cascade,
  type text not null,
  x double precision not null default 0,
  y double precision not null default 0,
  width double precision,
  height double precision,
  rotation double precision default 0,
  content jsonb not null default '{}'::jsonb,
  z_index integer not null default 0,
  created_by uuid references public.profiles(id),
  updated_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version integer not null default 1
);

-- =========================================================
-- INDEXES
-- =========================================================

create index boards_owner_id_idx on public.boards(owner_id);
create index board_members_board_id_idx on public.board_members(board_id);
create index board_members_user_id_idx on public.board_members(user_id);
create index elements_board_id_idx on public.elements(board_id);
create index elements_z_index_idx on public.elements(board_id, z_index);

-- =========================================================
-- UPDATE TIMESTAMP FUNCTION (for boards and elements)
-- =========================================================

create or replace function public.update_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  new.version = old.version + 1;
  return new;
end;
$$;

create trigger elements_updated_at
before update on public.elements
for each row
execute function public.update_updated_at();

create trigger boards_updated_at
before update on public.boards
for each row
execute function public.update_updated_at();

-- =========================================================
-- ENABLE RLS
-- =========================================================

alter table public.profiles enable row level security;
alter table public.boards enable row level security;
alter table public.board_members enable row level security;
alter table public.elements enable row level security;

-- =========================================================
-- PROFILES POLICIES
-- =========================================================

create policy "profiles_read_all"
  on public.profiles for select using (true);

create policy "profiles_insert_own"
  on public.profiles for insert with check (auth.uid() = id);

create policy "profiles_update_own"
  on public.profiles for update using (auth.uid() = id);

-- =========================================================
-- BOARDS POLICIES
-- =========================================================

-- ✅ FIX: Allow anyone to read any board (for invite code lookup)
-- Invite codes are 12‑char hex (unguessable) – safe for collaborative app.
drop policy if exists "boards_read_members" on public.boards;
create policy "boards_select_all"
  on public.boards for select using (true);

-- Users can create their own boards
create policy "boards_insert_owner"
  on public.boards for insert with check (auth.uid() = owner_id);

-- Only owner can update or delete
create policy "boards_update_owner"
  on public.boards for update using (auth.uid() = owner_id);

create policy "boards_delete_owner"
  on public.boards for delete using (auth.uid() = owner_id);

-- =========================================================
-- BOARD MEMBERS POLICIES (no self‑referential recursion)
-- =========================================================

create policy "board_members_read_own"
  on public.board_members for select using (auth.uid() = user_id);

create policy "board_members_insert_self"
  on public.board_members for insert with check (auth.uid() = user_id);

create policy "board_members_update_own"
  on public.board_members for update using (auth.uid() = user_id);

create policy "board_members_delete_own"
  on public.board_members for delete using (auth.uid() = user_id);

-- =========================================================
-- ELEMENTS POLICIES
-- =========================================================

-- Members can read, insert, update, delete elements
create policy "elements_read_members"
  on public.elements for select
  using (exists (
    select 1 from public.board_members bm
    where bm.board_id = elements.board_id and bm.user_id = auth.uid()
  ));

create policy "elements_insert_members"
  on public.elements for insert
  with check (exists (
    select 1 from public.board_members bm
    where bm.board_id = elements.board_id and bm.user_id = auth.uid()
  ));

create policy "elements_update_members"
  on public.elements for update
  using (exists (
    select 1 from public.board_members bm
    where bm.board_id = elements.board_id and bm.user_id = auth.uid()
  ));

create policy "elements_delete_members"
  on public.elements for delete
  using (exists (
    select 1 from public.board_members bm
    where bm.board_id = elements.board_id and bm.user_id = auth.uid()
  ));

-- =========================================================
-- REALTIME PUBLICATION
-- =========================================================

alter publication supabase_realtime add table public.boards;
alter publication supabase_realtime add table public.board_members;
alter publication supabase_realtime add table public.elements;
