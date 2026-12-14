-- Enablement OS schema. Column names match src/types.ts so rows load without mapping.
create table if not exists public.people (
  id text primary key,
  name text not null,
  title text not null default '',
  capacity int not null default 40 check (capacity between 0 and 200),
  on_leave boolean not null default false
);

create table if not exists public.seasons (
  id text primary key,
  name text not null,
  span text not null,
  theme text[] not null default '{}',
  outcomes text[] not null default '{}'
);

create table if not exists public.items (
  id text primary key,
  key text not null unique,
  title text not null,
  summary text not null default '',
  capability text not null check (capability in ('efficiency','protect','automate','connect','carbon','altitude','other')),
  capability2 text check (capability2 in ('efficiency','protect','automate','connect','carbon','altitude','other')),
  story_arc text not null,
  work_type text not null default 'launch' check (work_type in ('run','launch','build','break_fix')),
  level text check (level in ('L1','L2','L3','L4')),
  source text not null default 'team' check (source in ('gtm_hq','jira','team')),
  external_key text,
  sponsor_name text,
  sponsor_level text check (sponsor_level in ('exec','senior')),
  revenue_number numeric,
  company_priority text,
  commercial boolean not null default false,
  field_change text not null default 'know' check (field_change in ('new_process','do_differently','know')),
  size int[] not null default '{1,1,1,1}' check (array_length(size, 1) = 4 and 1 <= all(size) and 3 >= all(size)),
  stop text not null default 'ask' check (stop in ('ask','size','plan','build','live','closed')),
  backlog boolean not null default false,
  season text not null references public.seasons(id),
  field_activation date,
  release_month text check (release_month ~ '^\d{4}-\d{2}$'),
  readiness int not null default 0 check (readiness between 0 and 5),
  gates jsonb not null default '{"sponsor":false,"capacity":false,"go":false,"ready":false,"proven":false}',
  flags text[] not null default '{}',
  notes text not null default '',
  created_at date not null default current_date,
  stop_entered_at date not null default current_date,
  live_at date
);

create table if not exists public.assignments (
  item_id text not null references public.items(id) on delete cascade,
  person_id text not null references public.people(id) on delete cascade,
  role text not null check (role in ('lead','core','consult')),
  primary key (item_id, person_id)
);

-- Only emails on this list can read or write. Anyone else who signs in sees nothing.
create table if not exists public.members (
  email text primary key
);
alter table public.members enable row level security; -- no policies: only is_member() reads it

-- Lives in a schema the API does not expose, so it can't be called over REST.
create schema if not exists private;
grant usage on schema private to authenticated;
create or replace function private.is_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members m where lower(m.email) = lower(coalesce(auth.jwt() ->> 'email', '')))
$$;
revoke all on function private.is_member() from public, anon;
grant execute on function private.is_member() to authenticated;

-- Signed-in team members only. Anonymous visitors see nothing.
alter table public.people enable row level security;
alter table public.seasons enable row level security;
alter table public.items enable row level security;
alter table public.assignments enable row level security;

do $$
declare t text;
begin
  foreach t in array array['people','seasons','items','assignments'] loop
    execute format('drop policy if exists "team read" on public.%I', t);
    execute format('drop policy if exists "team write" on public.%I', t);
    execute format('create policy "team read" on public.%I for select to authenticated using (private.is_member())', t);
    execute format('create policy "team write" on public.%I for all to authenticated using (private.is_member()) with check (private.is_member())', t);
  end loop;
end $$;
