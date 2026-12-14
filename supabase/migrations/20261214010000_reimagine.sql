-- Reimagined app: WSJF priority inputs, board rank and one success KPI per initiative.
alter table public.items
  add column if not exists points int not null default 3,
  add column if not exists value int not null default 3,
  add column if not exists urgency int not null default 3,
  add column if not exists risk int not null default 1,
  add column if not exists rank double precision not null default 0,
  add column if not exists kpi jsonb;
alter table public.items alter column capability set default 'other';

-- Capability is a free label now; the app no longer uses the old fixed list.
alter table public.items drop constraint if exists items_capability_check;
alter table public.items drop constraint if exists items_capability2_check;
