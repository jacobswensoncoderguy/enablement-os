// Sample data only. Every person, initiative, sponsor and number here is made up.
import type { Ask, Assignment, Data, GateKey, Item, Kpi, Person, ReadyKey, Role, SignOff, Stop } from './types'

const people: Person[] = [
  { id: 'p1', name: 'Morgan Lee', title: 'Enablement lead', capacity: 21, on_leave: false },
  { id: 'p2', name: 'Priya Shah', title: 'Program manager', capacity: 21, on_leave: false },
  { id: 'p3', name: 'Dana Ortiz', title: 'Content strategist', capacity: 18, on_leave: false },
  { id: 'p4', name: 'Sam Whitaker', title: 'Partner enablement', capacity: 21, on_leave: false },
  { id: 'p5', name: 'Jordan Reyes', title: 'Learning designer', capacity: 18, on_leave: false },
  { id: 'p6', name: 'Taylor Brooks', title: 'Sales coach', capacity: 21, on_leave: false },
  { id: 'p7', name: 'Casey Nguyen', title: 'Enablement analyst', capacity: 13, on_leave: false },
]

const seasons = [
  { id: 's1', name: 'Season 1', span: 'Jan to Mar 2027', theme: ['Win in enterprise'], outcomes: ['Cut ramp time for new sellers', 'Grow partner-sourced pipeline'] },
  { id: 's2', name: 'Season 2', span: 'Apr to Jun 2027', theme: ['Expand the base'], outcomes: ['Raise expansion win rate'] },
]

// A KPI with a weekly history that drifts from baseline toward `now`.
function kpi(name: string, unit: Kpi['unit'], kind: Kpi['kind'], better: Kpi['better'], baseline: number, now: number, target: number, weeks = 13): Kpi {
  const history = Array.from({ length: weeks }, (_, w) => {
    const t = weeks === 1 ? 1 : w / (weeks - 1)
    const wobble = w > 0 && w < weeks - 1 ? Math.sin(w * 1.7) * Math.abs(now - baseline) * 0.08 : 0
    return Math.round((baseline + (now - baseline) * t + wobble) * 10) / 10
  })
  return { name, unit, kind, better, baseline, target, history }
}

type Row = Partial<Item> & { title: string; story_arc: string; stop: Stop; team?: [string, Role][] }
const rows: Row[] = [
  { title: 'New-hire bootcamp refresh', story_arc: 'Seller onboarding', stop: 'activate', summary: 'New sellers take too long to run a first discovery call on their own. Rebuild week one around live practice.', sponsor_name: 'K. Patel', points: 8, value: 13, urgency: 8, risk: 5, revenue_number: 940000, field_activation: '2026-11-30', kpi: kpi('Time to certification', 'days', 'leading', 'down', 77, 68, 60), team: [['p5', 'lead'], ['p1', 'core'], ['p6', 'consult']], live_at: '2026-11-30' },
  { title: 'Discovery call playbook', story_arc: 'Seller onboarding', stop: 'build', summary: 'Reps skip pain questions and jump to demo. Give them a five-question discovery flow and talk tracks.', sponsor_name: 'K. Patel', points: 5, value: 13, urgency: 8, risk: 3, revenue_number: 420000, field_activation: '2027-02-08', kpi: kpi('Win rate', '%', 'lagging', 'up', 21, 23, 26), team: [['p3', 'lead'], ['p6', 'core']], ready_checks: { guide: { by: 'p3', at: '2026-12-13' } } },
  { title: 'Manager coaching cadence', story_arc: 'Seller onboarding', stop: 'build', summary: 'First-line managers coach in bursts. Set a weekly cadence with a shared scorecard.', sponsor_name: 'K. Patel', points: 5, value: 8, urgency: 5, risk: 3, revenue_number: 180000, field_activation: '2027-01-25', kpi: kpi('Coaching participation', '%', 'leading', 'up', 38, 57, 75), team: [['p6', 'lead'], ['p3', 'consult']], ready_checks: { content: { by: 'p3', at: '2026-12-12' }, guide: { by: 'p6', at: '2026-12-14' } } },
  { title: 'Pricing objection drills', story_arc: 'Seller onboarding', stop: 'build', summary: 'Discounting starts at the first price push. Short drills on three common pricing objections.', sponsor_name: 'R. Diaz', points: 3, value: 5, urgency: 5, risk: 2, revenue_number: 120000, field_activation: '2027-01-18', kpi: kpi('Average deal size', '$K', 'lagging', 'up', 42, 44, 48), team: [['p6', 'lead']], ready_checks: { content: { by: 'p1', at: '2026-12-11' } } },
  { title: 'Product certification v2', story_arc: 'Seller onboarding', stop: 'scope', summary: 'The current product cert tests recall, not skill. Replace it with a scenario-based cert.', sponsor_name: 'K. Patel', points: 8, value: 8, urgency: 3, risk: 5, field_activation: null, kpi: kpi('Certification rate', '%', 'leading', 'up', 62, 62, 80, 1), sponsor_go: 'K. Patel said go by email, Dec 9', requested_by: 'Jordan Reyes', team: [['p5', 'lead']] },
  { title: 'Partner certification path', story_arc: 'Partner growth', stop: 'scope', summary: 'Partners sell without knowing which products they are certified on. Build a three-level path.', sponsor_name: 'L. Chen', points: 8, value: 8, urgency: 5, risk: 5, revenue_number: 610000, field_activation: '2027-03-01', kpi: kpi('Certification rate', '%', 'leading', 'up', 70, 82, 90), team: [['p4', 'lead'], ['p5', 'core']] },
  { title: 'Co-selling play for resellers', story_arc: 'Partner growth', stop: 'build', summary: 'Joint deals stall at handoff. A shared play with roles, timing and a joint call plan.', sponsor_name: 'L. Chen', points: 5, value: 8, urgency: 8, risk: 3, revenue_number: 350000, field_activation: '2027-01-11', kpi: kpi('Win rate', '%', 'lagging', 'up', 18, 19, 23), team: [['p4', 'lead'], ['p2', 'core']], ready_checks: { content: { by: 'p2', at: '2026-12-08' }, guide: { by: 'p4', at: '2026-12-09' }, briefed: { by: 'p4', at: '2026-12-12' } } },
  { title: 'Partner portal launch kit', story_arc: 'Partner growth', stop: 'request', summary: 'Partners ask where to find current decks. Package a launch kit for the new portal.', sponsor_name: null, points: 3, value: 3, urgency: 3, risk: 2, kpi: null, team: [] },
  { title: 'Expansion discovery play', story_arc: 'Customer expansion', stop: 'build', summary: 'Account managers miss upsell signals in renewals. A short play for spotting and raising them.', sponsor_name: 'M. Okafor', points: 5, value: 8, urgency: 5, risk: 3, revenue_number: 430000, field_activation: null, kpi: kpi('Play adoption', '%', 'leading', 'up', 48, 64, 75), team: [['p2', 'lead'], ['p7', 'core']] },
  { title: 'Renewal risk playbook', story_arc: 'Customer expansion', stop: 'activate', summary: 'At-risk renewals surface too late. Weekly risk review with a save plan template.', sponsor_name: 'M. Okafor', points: 5, value: 8, urgency: 8, risk: 5, revenue_number: 260000, field_activation: '2026-12-01', kpi: kpi('Quota attainment', '%', 'lagging', 'up', 84, 88, 95), team: [['p7', 'lead'], ['p2', 'consult']], live_at: '2026-12-01' },
  { title: 'Customer story library', story_arc: 'Customer expansion', stop: 'request', summary: 'Sellers rebuild the same customer stories. One searchable library tagged by industry.', sponsor_name: 'M. Okafor', requested_by: 'Sam Whitaker', points: 3, value: 5, urgency: 2, risk: 1, kpi: null, team: [] },
  { title: 'Safety talk track', story_arc: 'Safety culture', stop: 'close', summary: 'Reps avoid the safety conversation. A short talk track with proof points and questions.', sponsor_name: 'R. Diaz', points: 3, value: 5, urgency: 3, risk: 3, revenue_number: 120000, field_activation: '2026-10-20', kpi: kpi('Play adoption', '%', 'leading', 'up', 30, 72, 70), team: [['p3', 'lead']], live_at: '2026-10-20' },
  { title: 'Integration demo certification', story_arc: 'Integrations', stop: 'build', summary: 'Demos of integrations break live. Certify reps on a scripted demo with a fallback path.', sponsor_name: 'L. Chen', points: 5, value: 5, urgency: 5, risk: 5, revenue_number: 210000, field_activation: '2026-12-10', kpi: kpi('Certification rate', '%', 'leading', 'up', 55, 61, 85), team: [['p1', 'lead'], ['p4', 'consult']], flags: ['Late content'] },
  { title: 'API partner onboarding guide', story_arc: 'Integrations', stop: 'request', summary: 'New technology partners take weeks to get going. A guided first-30-days checklist.', sponsor_name: null, points: 3, value: 3, urgency: 2, risk: 2, kpi: null, team: [] },
  { title: 'Sales cycle teardown', story_arc: 'Customer expansion', stop: 'scope', summary: 'Mid-market deals take longer each quarter. Find the stage where they stall and fix the handoff.', sponsor_name: 'K. Patel', points: 5, value: 8, urgency: 8, risk: 3, revenue_number: 300000, kpi: kpi('Sales cycle', 'days', 'lagging', 'down', 74, 74, 62, 1), team: [['p2', 'lead']] },
  { title: 'Onboarding for expansion reps', story_arc: 'Customer expansion', stop: 'request', season: 's2', summary: 'Expansion reps get the same onboarding as new-logo reps. Build a separate track.', sponsor_name: 'M. Okafor', points: 5, value: 5, urgency: 3, risk: 2, kpi: null, team: [], backlog: true },
]

const ORDER: Stop[] = ['request', 'scope', 'build', 'activate', 'close']
const GATES: GateKey[] = ['take', 'commit', 'ready', 'proven']
// Every gate behind the item's stop is signed. Morgan Lee (p1) signs; Priya Shah (p2) signs Commit where Morgan owns the work.
function signOffs(stop: Stop, ownerIsLeader: boolean, liveAt?: string | null): Partial<Record<GateKey, SignOff>> {
  const passed = GATES.slice(0, ORDER.indexOf(stop))
  const at: Record<GateKey, string> = { take: '2026-11-04', commit: '2026-11-18', ready: liveAt ?? '2026-11-28', proven: '2026-12-01' }
  return Object.fromEntries(passed.map(g => [g, {
    by: g === 'commit' && ownerIsLeader ? 'p2' : 'p1', at: at[g],
    ...(g === 'commit' ? { note: 'Sponsor go attached' } : g === 'proven' ? { note: 'Sponsor reviewed the result' } : {}),
  }]))
}
// Items past Plan & Build passed every Ready check before they went live.
const allReady = (at: string): Partial<Record<ReadyKey, SignOff>> => ({ content: { by: 'p2', at }, guide: { by: 'p1', at }, briefed: { by: 'p1', at } })
const items: Item[] = []
const assignments: Assignment[] = []
rows.forEach((r, n) => {
  const { team = [], ...rest } = r
  const id = `i${n + 1}`
  const ownerIsLeader = team.some(([p, role]) => p === 'p1' && role === 'lead')
  items.push({
    id, key: `EN-${101 + n}`, summary: '', season: 's1', backlog: false, sponsor_name: null, revenue_number: null,
    field_activation: null, points: 3, value: 3, urgency: 3, risk: 3, rank: n, kpi: null, flags: [], notes: '',
    created_at: '2026-11-02', stop_entered_at: `2026-12-${String(1 + ((n * 5) % 13)).padStart(2, '0')}`, live_at: null,
    sponsor_go: null, requested_by: null,
    ...rest,
    gates: signOffs(r.stop, ownerIsLeader, r.live_at),
    ready_checks: r.ready_checks ?? (ORDER.indexOf(r.stop) >= 3 ? allReady(r.live_at ?? '2026-11-28') : {}),
  })
  if (ORDER.indexOf(r.stop) >= 2 && !items[items.length - 1].sponsor_go && r.sponsor_name)
    items[items.length - 1].sponsor_go = `${r.sponsor_name} said go`
  for (const [person_id, role] of team) assignments.push({ item_id: id, person_id, role })
})

// Two open requests so each side of the flow has something to show.
const asks: Ask[] = [
  { id: 'a1', item_id: 'i7', from_id: 'p4', to_id: 'p1', kind: 'signoff', text: 'Co-selling play for resellers is ready for your Ready sign-off.', created_at: '2026-12-14', done_at: null },
  { id: 'a2', item_id: 'i3', from_id: 'p1', to_id: 'p6', kind: 'nudge', text: 'Can you brief the managers before Jan 18?', created_at: '2026-12-14', done_at: null },
]

export const SEED: Data = { people, seasons, items, assignments, asks }
