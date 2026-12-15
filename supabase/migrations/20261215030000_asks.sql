-- In-app requests: nudges, sign-off asks and "not yet" reasons that show on the other person's Home.
create table if not exists public.asks (
  id text primary key,
  item_id text not null references public.items(id) on delete cascade,
  from_id text not null,
  to_id text not null,
  kind text not null check (kind in ('nudge', 'signoff', 'not_yet')),
  text text not null,
  created_at date not null default current_date,
  done_at date
);
alter table public.asks enable row level security;
create policy "team read" on public.asks for select to authenticated using (private.is_member());
create policy "team write" on public.asks for all to authenticated using (private.is_member()) with check (private.is_member());
create index if not exists asks_to_open on public.asks (to_id) where done_at is null;
