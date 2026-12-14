// Sample data only. Fictional people and items; no real company data.
import type { Assignment, Data, GateKey, Item, Person, Role, Season, Stop } from './types'

export const STORY_ARCS: { name: string; owner: string }[] = [
  { name: 'Partner growth', owner: 'p1' },
  { name: 'Safety culture', owner: 'p2' },
  { name: 'Field operations', owner: 'p3' },
  { name: 'Integrations', owner: 'p4' },
  { name: 'Sustainability', owner: 'p5' },
  { name: 'New logo motion', owner: 'p6' },
  { name: 'Customer expansion', owner: 'p7' },
  { name: 'Seller onboarding', owner: 'p8' },
]

export const PRIORITIES = [
  'Grow partner revenue', 'Win in enterprise', 'Lead in safety', 'Platform integrations',
  'Sustainability leadership', 'Operational efficiency', 'Customer retention',
]

const people: Person[] = [
  ['p1', 'Morgan Lee', 'Partner enablement lead'],
  ['p2', 'Priya Shah', 'Program manager'],
  ['p3', 'Dana Ortiz', 'Content strategist'],
  ['p4', 'Sam Whitaker', 'Technical enablement'],
  ['p5', 'Alex Kim', 'Instructional designer'],
  ['p6', 'Jordan Reyes', 'Sales coach'],
  ['p7', 'Taylor Brooks', 'Readiness analyst'],
  ['p8', 'Casey Nguyen', 'Onboarding lead'],
].map(([id, name, title]) => ({ id, name, title, capacity: 40, on_leave: id === 'p5' }))

const seasons: Season[] = [
  { id: 's1', name: 'Season 1', span: 'Jan to Mar 2027', theme: ['protect', 'connect'], outcomes: [
    'Field ready for the January kickoff', 'First monthly release activated end to end', 'Every request enters through one front door with a sponsor'] },
  { id: 's2', name: 'Season 2', span: 'Apr to Jun 2027', theme: ['efficiency', 'automate'], outcomes: [
    'Partner path live in two regions', 'Coaching built into weekly reviews', 'Cycle time under 30 days'] },
]

type Row = Partial<Item> & { title: string; team?: [string, Role][] }
const GATE_ORDER: GateKey[] = ['sponsor', 'capacity', 'go', 'ready', 'proven']
const STOP_GATES: Record<Stop, number> = { ask: 0, size: 1, plan: 2, build: 3, live: 4, closed: 5 }

const rows: Row[] = [
  { title: 'Safety scorecard rollout', capability: 'protect', story_arc: 'Safety culture', sponsor_level: 'exec', commercial: true, field_change: 'new_process', level: 'L1', size: [3, 3, 2, 3], stop: 'build', field_activation: '2027-02-02', release_month: '2027-02', readiness: 3, source: 'gtm_hq', external_key: 'GTMHQ-412', team: [['p2', 'lead'], ['p3', 'core'], ['p7', 'consult']], created_at: '2026-11-02' },
  { title: 'Dispatch partner demo kit', capability: 'connect', story_arc: 'Partner growth', sponsor_level: 'exec', commercial: true, field_change: 'do_differently', level: 'L2', size: [2, 1, 1, 1], stop: 'build', field_activation: '2027-01-20', release_month: '2027-01', readiness: 4, team: [['p1', 'lead'], ['p4', 'core']], created_at: '2026-11-10' },
  { title: 'Partner onboarding path', capability: 'efficiency', capability2: 'connect', story_arc: 'Partner growth', sponsor_level: 'exec', commercial: true, field_change: 'new_process', level: 'L1', size: [2, 2, 1, 1], stop: 'plan', field_activation: '2027-03-03', release_month: '2027-03', readiness: 1, source: 'jira', external_key: 'ENAB-88', team: [['p1', 'lead'], ['p8', 'core'], ['p5', 'consult']], created_at: '2026-11-18' },
  { title: 'Driver safety talk track', capability: 'protect', story_arc: 'Safety culture', sponsor_level: 'senior', commercial: true, field_change: 'do_differently', level: 'L1', size: [2, 1, 1, 1], stop: 'live', field_activation: '2026-12-08', release_month: '2026-12', readiness: 4, team: [['p6', 'lead'], ['p3', 'consult']], created_at: '2026-10-20', live_at: '2026-12-08' },
  { title: 'Integrations certification', capability: 'connect', story_arc: 'Integrations', sponsor_level: 'senior', commercial: true, field_change: 'new_process', level: 'L2', size: [2, 2, 2, 2], stop: 'build', field_activation: '2027-02-17', release_month: '2027-02', readiness: 2, team: [['p4', 'lead'], ['p7', 'core']], flags: ['Late SME review'], created_at: '2026-11-05' },
  { title: 'Workflow automation primer', capability: 'automate', story_arc: 'Field operations', sponsor_level: 'senior', commercial: false, field_change: 'know', level: 'L3', size: [1, 1, 1, 1], stop: 'size', field_activation: '2027-03-24', team: [['p3', 'lead']], created_at: '2026-12-01' },
  { title: 'Legacy portal retirement', capability: 'other', story_arc: 'Field operations', sponsor_level: 'senior', commercial: false, field_change: 'know', level: null, size: [3, 3, 3, 2], stop: 'ask', backlog: true, field_activation: null, team: [], created_at: '2026-11-25' },
  { title: 'Field coaching pilot', capability: 'protect', capability2: 'efficiency', story_arc: 'Customer expansion', sponsor_level: null, sponsor_name: null, commercial: true, field_change: 'new_process', level: 'L2', size: [2, 2, 2, 1], stop: 'ask', field_activation: '2027-02-24', team: [], created_at: '2026-12-05', stop_entered_at: '2026-12-05' },
  { title: 'Partner pricing refresher', capability: 'connect', story_arc: 'New logo motion', sponsor_level: 'senior', commercial: true, field_change: 'know', level: 'L2', size: [2, 2, 2, 2], stop: 'size', field_activation: '2027-03-10', team: [['p1', 'lead'], ['p6', 'core']], created_at: '2026-12-02' },
  { title: 'Regional launch kit', capability: 'connect', story_arc: 'New logo motion', sponsor_level: 'exec', commercial: true, field_change: 'do_differently', level: 'L1', size: [3, 2, 2, 2], stop: 'plan', field_activation: '2027-01-27', release_month: '2027-01', readiness: 1, source: 'gtm_hq', external_key: 'GTMHQ-430', team: [['p6', 'lead'], ['p2', 'core'], ['p3', 'core']], created_at: '2026-11-12' },
  { title: 'Fleet electrification pitch', capability: 'carbon', story_arc: 'Sustainability', sponsor_level: 'senior', commercial: true, field_change: 'do_differently', level: 'L3', size: [2, 2, 1, 1], stop: 'ask', field_activation: '2027-05-05', season: 's2', team: [], created_at: '2026-12-09' },
  { title: 'Kickoff certification lab', capability: 'efficiency', story_arc: 'Seller onboarding', sponsor_level: 'exec', commercial: false, field_change: 'new_process', level: 'L1', size: [3, 2, 2, 2], stop: 'build', field_activation: '2027-01-12', release_month: '2027-01', readiness: 3, team: [['p8', 'lead'], ['p5', 'core'], ['p7', 'core']], created_at: '2026-10-28' },
  { title: 'Renewal risk playbook', capability: 'other', story_arc: 'Customer expansion', sponsor_level: 'senior', commercial: true, field_change: 'do_differently', level: 'L2', size: [2, 2, 1, 2], stop: 'build', field_activation: '2027-02-09', release_month: '2027-02', readiness: 2, team: [['p7', 'lead'], ['p6', 'consult']], flags: ['Late content'], created_at: '2026-11-03' },
  { title: 'Video telematics objection guide', capability: 'protect', story_arc: 'New logo motion', sponsor_level: 'senior', commercial: true, field_change: 'know', level: 'L2', size: [1, 1, 1, 1], stop: 'live', field_activation: '2026-11-30', release_month: '2026-11', readiness: 5, team: [['p3', 'lead']], created_at: '2026-10-15', live_at: '2026-11-30' },
  { title: 'Manager coaching cadence', capability: 'efficiency', story_arc: 'Customer expansion', sponsor_level: 'exec', commercial: false, field_change: 'new_process', level: 'L3', size: [2, 2, 2, 2], stop: 'ask', field_activation: '2027-04-14', season: 's2', team: [], created_at: '2026-12-10' },
  { title: 'API partner sandbox walkthrough', capability: 'connect', story_arc: 'Integrations', sponsor_level: 'senior', commercial: false, field_change: 'know', level: 'L3', size: [1, 2, 1, 1], stop: 'closed', field_activation: '2026-11-15', release_month: '2026-11', readiness: 5, team: [['p4', 'lead']], created_at: '2026-10-01', live_at: '2026-11-16', gatesAll: true } as Row,
  { title: 'Compliance refresher Q1', capability: 'protect', story_arc: 'Safety culture', sponsor_level: 'senior', commercial: false, field_change: 'know', level: 'L4', size: [3, 1, 1, 1], stop: 'build', work_type: 'run', field_activation: '2027-01-31', release_month: '2027-01', readiness: 3, team: [['p2', 'consult'], ['p5', 'core']], created_at: '2026-11-20' },
  { title: 'Deal desk handoff fix', capability: 'other', story_arc: 'Field operations', sponsor_level: 'senior', commercial: true, field_change: 'do_differently', level: 'L2', size: [1, 1, 2, 1], stop: 'build', work_type: 'break_fix', field_activation: '2027-01-08', release_month: '2027-01', readiness: 3, team: [['p2', 'lead']], flags: ['Scope change'], created_at: '2026-12-04' },
  { title: 'Route optimization story', capability: 'efficiency', story_arc: 'Sustainability', sponsor_level: 'senior', commercial: true, field_change: 'do_differently', level: 'L2', size: [2, 1, 1, 2], stop: 'live', field_activation: '2026-12-01', release_month: '2026-12', readiness: 4, team: [['p5', 'lead'], ['p3', 'consult']], created_at: '2026-10-25', live_at: '2026-12-02' },
  { title: 'Win story library', capability: 'other', story_arc: 'New logo motion', sponsor_level: 'senior', commercial: true, field_change: 'know', level: 'L3', size: [2, 1, 1, 1], stop: 'build', work_type: 'run', field_activation: '2027-02-28', release_month: '2027-02', readiness: 2, team: [['p3', 'core'], ['p6', 'consult']], flags: ['Late content'], created_at: '2026-11-08' },
  { title: 'Asset tracking first call', capability: 'connect', story_arc: 'Partner growth', sponsor_level: 'senior', commercial: true, field_change: 'do_differently', level: 'L2', size: [2, 2, 1, 1], stop: 'build', field_activation: '2027-02-20', release_month: '2027-02', readiness: 1, team: [['p1', 'core'], ['p4', 'consult']], flags: ['Late SME review'], created_at: '2026-11-22' },
  { title: 'New hire week one', capability: 'efficiency', story_arc: 'Seller onboarding', sponsor_level: 'senior', commercial: false, field_change: 'do_differently', level: 'L1', size: [2, 1, 1, 1], stop: 'build', work_type: 'run', field_activation: '2027-01-05', release_month: '2027-01', readiness: 4, team: [['p8', 'lead']], created_at: '2026-11-01' },
  { title: 'Executive briefing deck refresh', capability: 'other', story_arc: 'Customer expansion', sponsor_level: 'exec', commercial: true, field_change: 'know', level: 'L4', size: [1, 1, 1, 1], stop: 'build', field_activation: '2027-01-15', release_month: '2027-01', readiness: 3, team: [['p6', 'core']], flags: ['Scope change'], created_at: '2026-11-30' },
  { title: 'Hazard alerts launch', capability: 'protect', story_arc: 'Safety culture', sponsor_level: 'exec', commercial: true, field_change: 'new_process', level: 'L1', size: [2, 2, 2, 1], stop: 'plan', field_activation: '2027-03-17', release_month: '2027-03', readiness: 0, source: 'gtm_hq', external_key: 'GTMHQ-447', team: [['p2', 'core'], ['p7', 'lead']], created_at: '2026-12-03' },
]

function build(): Data {
  const items: Item[] = []
  const assignments: Assignment[] = []
  rows.forEach((r, n) => {
    const id = `i${n + 1}`
    const stop = r.stop ?? 'ask'
    const passed = (r as { gatesAll?: boolean }).gatesAll ? 5 : STOP_GATES[stop]
    const gates = Object.fromEntries(GATE_ORDER.map((g, k) => [g, k < passed])) as Record<GateKey, boolean>
    const noSponsor = r.sponsor_level === null
    items.push({
      id, key: `EO-${101 + n}`, title: r.title, summary: r.summary ?? '',
      capability: r.capability ?? 'other', capability2: r.capability2 ?? null, story_arc: r.story_arc ?? STORY_ARCS[0].name,
      work_type: r.work_type ?? 'launch', level: r.level === undefined ? 'L2' : r.level, source: r.source ?? 'team', external_key: r.external_key ?? null,
      sponsor_name: noSponsor ? null : r.sponsor_name ?? (r.sponsor_level === 'exec' ? 'R. Alvarez' : 'K. Patel'),
      sponsor_level: r.sponsor_level ?? null,
      revenue_number: noSponsor ? null : r.revenue_number ?? 150000 + (n * 37000) % 400000,
      company_priority: r.company_priority ?? PRIORITIES[n % PRIORITIES.length],
      commercial: r.commercial ?? false, field_change: r.field_change ?? 'know', size: r.size ?? [1, 1, 1, 1],
      stop, backlog: r.backlog ?? false, season: r.season ?? 's1', field_activation: r.field_activation ?? null,
      release_month: r.release_month ?? null, readiness: r.readiness ?? 0, gates, flags: r.flags ?? [], notes: '',
      created_at: r.created_at ?? '2026-12-01', stop_entered_at: r.stop_entered_at ?? r.live_at ?? '2026-12-07', live_at: r.live_at ?? null,
    })
    for (const [pid, role] of r.team ?? []) assignments.push({ item_id: id, person_id: pid, role })
  })
  return { people, seasons, items, assignments }
}

export const SEED: Data = build()
