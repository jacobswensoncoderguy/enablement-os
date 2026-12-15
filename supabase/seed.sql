-- Sample data only: fictional people and items.
insert into public.people (id, name, title, capacity, on_leave) values
  ('p1', 'Morgan Lee', 'Enablement lead', 21, false),
  ('p2', 'Priya Shah', 'Program manager', 21, false),
  ('p3', 'Dana Ortiz', 'Content strategist', 18, false),
  ('p4', 'Sam Whitaker', 'Partner enablement', 21, false),
  ('p5', 'Jordan Reyes', 'Learning designer', 18, false),
  ('p6', 'Taylor Brooks', 'Sales coach', 21, false),
  ('p7', 'Casey Nguyen', 'Enablement analyst', 13, false)
on conflict do nothing;
insert into public.seasons (id, name, span, theme, outcomes) values
  ('s1', 'Season 1', 'Jan to Mar 2027', array['Win in enterprise']::text[], array['Cut ramp time for new sellers','Grow partner-sourced pipeline']::text[]),
  ('s2', 'Season 2', 'Apr to Jun 2027', array['Expand the base']::text[], array['Raise expansion win rate']::text[])
on conflict do nothing;
insert into public.items (id, key, summary, season, backlog, sponsor_name, revenue_number, field_activation, points, value, urgency, risk, rank, kpi, flags, notes, created_at, stop_entered_at, live_at, sponsor_go, requested_by, title, story_arc, stop, gates, ready_checks) values
  ('i1', 'EN-101', 'New sellers take too long to run a first discovery call on their own. Rebuild week one around live practice.', 's1', false, 'K. Patel', 940000, '2026-11-30', 8, 13, 8, 5, 0, '{"name":"Time to certification","unit":"days","kind":"leading","better":"down","baseline":77,"target":60,"history":[77,77,75.3,74.1,74.4,73.8,72,71.3,71.6,70.5,68.8,68.6,68]}'::jsonb, '{}', '', '2026-11-02', '2026-12-01', '2026-11-30', 'K. Patel said go', null, 'New-hire bootcamp refresh', 'Seller onboarding', 'activate', '{"take":{"by":"p1","at":"2026-11-04"},"commit":{"by":"p1","at":"2026-11-18","note":"Sponsor go attached"},"ready":{"by":"p1","at":"2026-11-30"}}'::jsonb, '{"content":{"by":"p2","at":"2026-11-30"},"guide":{"by":"p1","at":"2026-11-30"},"briefed":{"by":"p1","at":"2026-11-30"}}'::jsonb),
  ('i2', 'EN-102', 'Reps skip pain questions and jump to demo. Give them a five-question discovery flow and talk tracks.', 's1', false, 'K. Patel', 420000, '2027-02-08', 5, 13, 8, 3, 1, '{"name":"Win rate","unit":"%","kind":"lagging","better":"up","baseline":21,"target":26,"history":[21,21.3,21.3,21.4,21.7,22,21.9,22.1,22.5,22.6,22.5,22.8,23]}'::jsonb, '{}', '', '2026-11-02', '2026-12-06', null, 'K. Patel said go', null, 'Discovery call playbook', 'Seller onboarding', 'build', '{"take":{"by":"p1","at":"2026-11-04"},"commit":{"by":"p1","at":"2026-11-18","note":"Sponsor go attached"}}'::jsonb, '{"guide":{"by":"p3","at":"2026-12-13"}}'::jsonb),
  ('i3', 'EN-103', 'First-line managers coach in bursts. Set a weekly cadence with a shared scorecard.', 's1', false, 'K. Patel', 180000, '2027-01-25', 5, 8, 5, 3, 2, '{"name":"Coaching participation","unit":"%","kind":"leading","better":"up","baseline":38,"target":75,"history":[38,41.1,40.8,41.3,45.1,47.1,46.4,48.1,52,52.9,52.4,55.2,57]}'::jsonb, '{}', '', '2026-11-02', '2026-12-11', null, 'K. Patel said go', null, 'Manager coaching cadence', 'Seller onboarding', 'build', '{"take":{"by":"p1","at":"2026-11-04"},"commit":{"by":"p1","at":"2026-11-18","note":"Sponsor go attached"}}'::jsonb, '{"content":{"by":"p3","at":"2026-12-12"},"guide":{"by":"p6","at":"2026-12-14"}}'::jsonb),
  ('i4', 'EN-104', 'Discounting starts at the first price push. Short drills on three common pricing objections.', 's1', false, 'R. Diaz', 120000, '2027-01-18', 3, 5, 5, 2, 3, '{"name":"Average deal size","unit":"$K","kind":"lagging","better":"up","baseline":42,"target":48,"history":[42,42.3,42.3,42.4,42.7,43,42.9,43.1,43.5,43.6,43.5,43.8,44]}'::jsonb, '{}', '', '2026-11-02', '2026-12-03', null, 'R. Diaz said go', null, 'Pricing objection drills', 'Seller onboarding', 'build', '{"take":{"by":"p1","at":"2026-11-04"},"commit":{"by":"p1","at":"2026-11-18","note":"Sponsor go attached"}}'::jsonb, '{"content":{"by":"p1","at":"2026-12-11"}}'::jsonb),
  ('i5', 'EN-105', 'The current product cert tests recall, not skill. Replace it with a scenario-based cert.', 's1', false, 'K. Patel', null, null, 8, 8, 3, 5, 4, '{"name":"Certification rate","unit":"%","kind":"leading","better":"up","baseline":62,"target":80,"history":[62]}'::jsonb, '{}', '', '2026-11-02', '2026-12-08', null, 'K. Patel said go by email, Dec 9', 'Jordan Reyes', 'Product certification v2', 'Seller onboarding', 'scope', '{"take":{"by":"p1","at":"2026-11-04"}}'::jsonb, '{}'::jsonb),
  ('i6', 'EN-106', 'Partners sell without knowing which products they are certified on. Build a three-level path.', 's1', false, 'L. Chen', 610000, '2027-03-01', 8, 8, 5, 5, 5, '{"name":"Certification rate","unit":"%","kind":"leading","better":"up","baseline":70,"target":90,"history":[70,72,71.8,72.1,74.5,75.8,75.3,76.4,78.8,79.4,79.1,80.9,82]}'::jsonb, '{}', '', '2026-11-02', '2026-12-13', null, null, null, 'Partner certification path', 'Partner growth', 'scope', '{"take":{"by":"p1","at":"2026-11-04"}}'::jsonb, '{}'::jsonb),
  ('i7', 'EN-107', 'Joint deals stall at handoff. A shared play with roles, timing and a joint call plan.', 's1', false, 'L. Chen', 350000, '2027-01-11', 5, 8, 8, 3, 6, '{"name":"Win rate","unit":"%","kind":"lagging","better":"up","baseline":18,"target":23,"history":[18,18.2,18.1,18.2,18.4,18.5,18.4,18.5,18.7,18.8,18.8,18.9,19]}'::jsonb, '{}', '', '2026-11-02', '2026-12-05', null, 'L. Chen said go', null, 'Co-selling play for resellers', 'Partner growth', 'build', '{"take":{"by":"p1","at":"2026-11-04"},"commit":{"by":"p1","at":"2026-11-18","note":"Sponsor go attached"}}'::jsonb, '{"content":{"by":"p2","at":"2026-12-08"},"guide":{"by":"p4","at":"2026-12-09"},"briefed":{"by":"p4","at":"2026-12-12"}}'::jsonb),
  ('i8', 'EN-108', 'Partners ask where to find current decks. Package a launch kit for the new portal.', 's1', false, null, null, null, 3, 3, 3, 2, 7, null, '{}', '', '2026-11-02', '2026-12-10', null, null, null, 'Partner portal launch kit', 'Partner growth', 'request', '{}'::jsonb, '{}'::jsonb),
  ('i9', 'EN-109', 'Account managers miss upsell signals in renewals. A short play for spotting and raising them.', 's1', false, 'M. Okafor', 430000, null, 5, 8, 5, 3, 8, '{"name":"Play adoption","unit":"%","kind":"leading","better":"up","baseline":48,"target":75,"history":[48,50.6,50.3,50.8,54,55.7,55.1,56.5,59.8,60.5,60.1,62.5,64]}'::jsonb, '{}', '', '2026-11-02', '2026-12-02', null, 'M. Okafor said go', null, 'Expansion discovery play', 'Customer expansion', 'build', '{"take":{"by":"p1","at":"2026-11-04"},"commit":{"by":"p1","at":"2026-11-18","note":"Sponsor go attached"}}'::jsonb, '{}'::jsonb),
  ('i10', 'EN-110', 'At-risk renewals surface too late. Weekly risk review with a save plan template.', 's1', false, 'M. Okafor', 260000, '2026-12-01', 5, 8, 8, 5, 9, '{"name":"Quota attainment","unit":"%","kind":"lagging","better":"up","baseline":84,"target":95,"history":[84,84.7,84.6,84.7,85.5,85.9,85.8,86.1,86.9,87.1,87,87.6,88]}'::jsonb, '{}', '', '2026-11-02', '2026-12-07', '2026-12-01', 'M. Okafor said go', null, 'Renewal risk playbook', 'Customer expansion', 'activate', '{"take":{"by":"p1","at":"2026-11-04"},"commit":{"by":"p1","at":"2026-11-18","note":"Sponsor go attached"},"ready":{"by":"p1","at":"2026-12-01"}}'::jsonb, '{"content":{"by":"p2","at":"2026-12-01"},"guide":{"by":"p1","at":"2026-12-01"},"briefed":{"by":"p1","at":"2026-12-01"}}'::jsonb),
  ('i11', 'EN-111', 'Sellers rebuild the same customer stories. One searchable library tagged by industry.', 's1', false, 'M. Okafor', null, null, 3, 5, 2, 1, 10, null, '{}', '', '2026-11-02', '2026-12-12', null, null, 'Sam Whitaker', 'Customer story library', 'Customer expansion', 'request', '{}'::jsonb, '{}'::jsonb),
  ('i12', 'EN-112', 'Reps avoid the safety conversation. A short talk track with proof points and questions.', 's1', false, 'R. Diaz', 120000, '2026-10-20', 3, 5, 3, 3, 11, '{"name":"Play adoption","unit":"%","kind":"leading","better":"up","baseline":30,"target":70,"history":[30,36.8,36.1,37.4,45.7,50.2,48.6,52.4,60.9,62.8,61.8,68,72]}'::jsonb, '{}', '', '2026-11-02', '2026-12-04', '2026-10-20', 'R. Diaz said go', null, 'Safety talk track', 'Safety culture', 'close', '{"take":{"by":"p1","at":"2026-11-04"},"commit":{"by":"p1","at":"2026-11-18","note":"Sponsor go attached"},"ready":{"by":"p1","at":"2026-10-20"},"proven":{"by":"p1","at":"2026-12-01","note":"Sponsor reviewed the result"}}'::jsonb, '{"content":{"by":"p2","at":"2026-10-20"},"guide":{"by":"p1","at":"2026-10-20"},"briefed":{"by":"p1","at":"2026-10-20"}}'::jsonb),
  ('i13', 'EN-113', 'Demos of integrations break live. Certify reps on a scripted demo with a fallback path.', 's1', false, 'L. Chen', 210000, '2026-12-10', 5, 5, 5, 5, 12, '{"name":"Certification rate","unit":"%","kind":"leading","better":"up","baseline":55,"target":85,"history":[55,56,55.9,56.1,57.2,57.9,57.7,58.2,59.4,59.7,59.5,60.4,61]}'::jsonb, array['Late content']::text[], '', '2026-11-02', '2026-12-09', null, 'L. Chen said go', null, 'Integration demo certification', 'Integrations', 'build', '{"take":{"by":"p1","at":"2026-11-04"},"commit":{"by":"p2","at":"2026-11-18","note":"Sponsor go attached"}}'::jsonb, '{}'::jsonb),
  ('i14', 'EN-114', 'New technology partners take weeks to get going. A guided first-30-days checklist.', 's1', false, null, null, null, 3, 3, 2, 2, 13, null, '{}', '', '2026-11-02', '2026-12-01', null, null, null, 'API partner onboarding guide', 'Integrations', 'request', '{}'::jsonb, '{}'::jsonb),
  ('i15', 'EN-115', 'Mid-market deals take longer each quarter. Find the stage where they stall and fix the handoff.', 's1', false, 'K. Patel', 300000, null, 5, 8, 8, 3, 14, '{"name":"Sales cycle","unit":"days","kind":"lagging","better":"down","baseline":74,"target":62,"history":[74]}'::jsonb, '{}', '', '2026-11-02', '2026-12-06', null, null, null, 'Sales cycle teardown', 'Customer expansion', 'scope', '{"take":{"by":"p1","at":"2026-11-04"}}'::jsonb, '{}'::jsonb),
  ('i16', 'EN-116', 'Expansion reps get the same onboarding as new-logo reps. Build a separate track.', 's2', true, 'M. Okafor', null, null, 5, 5, 3, 2, 15, null, '{}', '', '2026-11-02', '2026-12-11', null, null, null, 'Onboarding for expansion reps', 'Customer expansion', 'request', '{}'::jsonb, '{}'::jsonb)
on conflict do nothing;
insert into public.assignments (item_id, person_id, role) values
  ('i1', 'p5', 'lead'),
  ('i1', 'p1', 'core'),
  ('i1', 'p6', 'consult'),
  ('i2', 'p3', 'lead'),
  ('i2', 'p6', 'core'),
  ('i3', 'p6', 'lead'),
  ('i3', 'p3', 'consult'),
  ('i4', 'p6', 'lead'),
  ('i5', 'p5', 'lead'),
  ('i6', 'p4', 'lead'),
  ('i6', 'p5', 'core'),
  ('i7', 'p4', 'lead'),
  ('i7', 'p2', 'core'),
  ('i9', 'p2', 'lead'),
  ('i9', 'p7', 'core'),
  ('i10', 'p7', 'lead'),
  ('i10', 'p2', 'consult'),
  ('i12', 'p3', 'lead'),
  ('i13', 'p1', 'lead'),
  ('i13', 'p4', 'consult'),
  ('i15', 'p2', 'lead')
on conflict do nothing;
insert into public.asks (id, item_id, from_id, to_id, kind, text, created_at, done_at) values
  ('a1', 'i7', 'p4', 'p1', 'signoff', 'Co-selling play for resellers is ready for your Ready sign-off.', '2026-12-14', null),
  ('a2', 'i3', 'p1', 'p6', 'nudge', 'Can you brief the managers before Jan 18?', '2026-12-14', null)
on conflict do nothing;
