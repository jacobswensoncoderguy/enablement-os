-- Five stops (Request, Scope, Plan & Build, Activate & Reinforce, Close) and four signed gates.
-- Gates now hold who signed and when: {"take": {"by": "p1", "at": "2026-11-04"}}.
do $$
declare c text;
begin
  for c in select conname from pg_constraint where conrelid = 'public.items'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%stop%' loop
    execute format('alter table public.items drop constraint %I', c);
  end loop;
end $$;

update public.items set stop = case stop
  when 'ask' then 'request' when 'size' then 'scope' when 'plan' then 'build'
  when 'live' then 'activate' when 'closed' then 'close' else stop end;

alter table public.items
  alter column stop set default 'request',
  add constraint items_stop_check check (stop in ('request','scope','build','activate','close')),
  alter column gates set default '{}'::jsonb,
  add column if not exists sponsor_go text,
  add column if not exists requested_by text;

update public.items set gates = '{}'::jsonb where gates ? 'sponsor' or gates ? 'go';
