-- Ready gate: who marked each Ready check done, and when. Keys: content, guide, briefed.
-- The fourth check (activation date) reads field_activation.
alter table public.items add column if not exists ready_checks jsonb not null default '{}'::jsonb;
