// Ranking, sizing and capacity rules.
// Jake's Framework v2 rules: hard checks, 7-step ranking, size bands, role points, gates.
// Added on top and labeled as proposals in the UI: PICK quadrants, WIP limits, pairing rule.
import type { Assignment, Cap, FieldChange, GateKey, Item, Level, Person, Role, SponsorLevel, Stop } from './types'

export const STOPS: Stop[] = ['ask', 'size', 'plan', 'build', 'live', 'closed']
export const STOP_LABEL: Record<Stop, string> = { ask: 'Ask', size: 'Size', plan: 'Plan', build: 'Build', live: 'Live', closed: 'Closed' }
// Gate you pass to leave each stop.
export const GATE_AFTER: Partial<Record<Stop, GateKey>> = { ask: 'sponsor', size: 'capacity', plan: 'go', build: 'ready', live: 'proven' }
export const GATE_LABEL: Record<GateKey, string> = { sponsor: 'Sponsor gate', capacity: 'Capacity gate', go: 'Go / no-go gate', ready: 'Ready gate', proven: 'Proven gate' }

export const CAP_LABEL: Record<Cap, string> = {
  efficiency: 'Drive efficiency', protect: 'Protect people', automate: 'Automate work', connect: 'Connect the operation',
  carbon: 'Reduce carbon', altitude: 'Altitude', other: 'Other',
}
export const READINESS = ['Not started', 'Know', 'Say', 'Show', 'Do', 'Prove']
export const ROLE_POINTS: Record<Role, number> = { lead: 5, core: 3, consult: 1 }
export const BUDGET = 40
// Proposal: work-in-progress limits per stop (Kanban). Ask, Live and Closed are uncapped.
export const WIP_LIMITS: Partial<Record<Stop, number>> = { size: 5, plan: 6, build: 10 }

export function sizeTotal(size: number[]): number {
  return size.reduce((a, b) => a + b, 0)
}

// 4-5 -> x1, 6-8 -> x2, 9-10 -> x3, 11-12 -> x4
export function sizeFactor(size: number[]): number {
  const t = sizeTotal(size)
  if (t <= 5) return 1
  if (t <= 8) return 2
  if (t <= 10) return 3
  return 4
}

export function rolePoints(role: Role, factor: number): number {
  return ROLE_POINTS[role] * factor
}

// Points each assignment costs, for items that count against the season budget.
export function personLoad(personId: string, season: string, items: Item[], assignments: Assignment[]): number {
  const byId = new Map(items.map(i => [i.id, i]))
  let total = 0
  for (const a of assignments) {
    if (a.person_id !== personId) continue
    const it = byId.get(a.item_id)
    if (!it || it.season !== season || it.backlog) continue
    total += rolePoints(a.role, sizeFactor(it.size))
  }
  return total
}

// Hard checks at Ask. Returns what is missing.
export function missingChecks(i: Pick<Item, 'sponsor_name' | 'sponsor_level' | 'revenue_number' | 'company_priority'>): string[] {
  const out: string[] = []
  if (!i.sponsor_name || !i.sponsor_level) out.push('Senior sponsor')
  if (i.revenue_number == null || i.revenue_number <= 0) out.push('Revenue number')
  if (!i.company_priority) out.push('Company priority')
  return out
}

const SPONSOR_RANK: Record<string, number> = { exec: 0, senior: 1, none: 2 }
const CHANGE_RANK: Record<FieldChange, number> = { new_process: 0, do_differently: 1, know: 2 }
const LEVEL_RANK: Record<string, number> = { L1: 0, L2: 1, L3: 2, L4: 3, none: 4 }

function fitsTheme(i: Item, theme: Cap[]): boolean {
  return theme.includes(i.capability) || (i.capability2 != null && theme.includes(i.capability2))
}

// Seven-step ranking. Negative means a ranks ahead of b.
export function compareItems(a: Item, b: Item, theme: Cap[]): number {
  const steps = [
    SPONSOR_RANK[a.sponsor_level ?? 'none'] - SPONSOR_RANK[b.sponsor_level ?? 'none'],
    Number(b.commercial) - Number(a.commercial),
    Number(fitsTheme(b, theme)) - Number(fitsTheme(a, theme)),
    CHANGE_RANK[a.field_change] - CHANGE_RANK[b.field_change],
    LEVEL_RANK[a.level ?? 'none'] - LEVEL_RANK[b.level ?? 'none'],
    dateKey(a.field_activation) - dateKey(b.field_activation),
    sizeFactor(a.size) - sizeFactor(b.size),
  ]
  for (const s of steps) if (s !== 0) return s
  return sizeTotal(a.size) - sizeTotal(b.size) || a.title.localeCompare(b.title)
}

function dateKey(d: string | null): number {
  return d ? Date.parse(d) : Number.MAX_SAFE_INTEGER
}

// Which of the seven steps decided the order between two neighbors (1-based), for the "why" column.
export function decidingStep(a: Item, b: Item, theme: Cap[]): number {
  const checks = [
    a.sponsor_level !== b.sponsor_level,
    a.commercial !== b.commercial,
    fitsTheme(a, theme) !== fitsTheme(b, theme),
    a.field_change !== b.field_change,
    a.level !== b.level,
    a.field_activation !== b.field_activation,
    sizeFactor(a.size) !== sizeFactor(b.size),
  ]
  const i = checks.findIndex(Boolean)
  return i === -1 ? 0 : i + 1
}
export const STEP_LABEL = ['', 'Sponsor level', 'Commercial', 'Season theme', 'Change for the field', 'Level', 'Activation date', 'Smaller size']

export function rankItems(items: Item[], theme: Cap[]): Item[] {
  return [...items].sort((a, b) => compareItems(a, b, theme))
}

// Proposal: PICK chart. Impact 0-11 from the ranking factors, effort from the size factor.
export function impactScore(i: Item): number {
  const sponsor = i.sponsor_level === 'exec' ? 3 : i.sponsor_level === 'senior' ? 2 : 0
  const change = i.field_change === 'new_process' ? 3 : i.field_change === 'do_differently' ? 2 : 1
  const level = ({ L1: 3, L2: 2, L3: 1, L4: 0 } as Record<string, number>)[i.level ?? ''] ?? 0
  return sponsor + (i.commercial ? 2 : 0) + change + level
}
export type PickQ = 'Implement' | 'Challenge' | 'Possible' | 'Kill'
export function pickQuadrant(i: Item): PickQ {
  const high = impactScore(i) >= 6
  const big = sizeFactor(i.size) >= 3
  if (high) return big ? 'Challenge' : 'Implement'
  return big ? 'Kill' : 'Possible'
}

export type Verdict = 'pair' | 'fits' | 'conflict'
export interface DecisionResult {
  verdict: Verdict
  pairWith: Item | null
  over: { person: Person; load: number }[]
  note: string
}

// Decision check for a new or resized item with a proposed team.
// Pair: an open item in the same story arc and capability activates within 30 days (proposal).
// Fits: everyone stays within budget. Conflict: someone goes over; draft a note to the sponsor.
export function decisionCheck(
  item: Item, team: { person_id: string; role: Role }[], data: { items: Item[]; assignments: Assignment[]; people: Person[] },
): DecisionResult {
  const others = data.items.filter(o => o.id !== item.id)
  const pairWith = others.find(o =>
    o.stop !== 'closed' && !o.backlog && o.story_arc === item.story_arc && o.capability === item.capability &&
    o.field_activation && item.field_activation &&
    Math.abs(Date.parse(o.field_activation) - Date.parse(item.field_activation)) <= 30 * 864e5,
  ) ?? null
  const factor = sizeFactor(item.size)
  const baseAssignments = data.assignments.filter(a => a.item_id !== item.id)
  const over: { person: Person; load: number }[] = []
  for (const t of team) {
    const p = data.people.find(x => x.id === t.person_id)
    if (!p) continue
    const load = personLoad(p.id, item.season, others, baseAssignments) + rolePoints(t.role, factor)
    const cap = p.on_leave ? 0 : p.capacity
    if (load > cap) over.push({ person: p, load })
  }
  if (pairWith) {
    return { verdict: 'pair', pairWith, over, note: `Pair with ${pairWith.key} ${pairWith.title}: same story arc and capability, activating within 30 days.` }
  }
  if (over.length === 0) return { verdict: 'fits', pairWith: null, over, note: 'Everyone on the team stays within the season budget.' }
  const names = over.map(o => `${o.person.name} (${o.load} of ${o.person.on_leave ? 0 : o.person.capacity} points)`).join(', ')
  const note =
    `Hi ${item.sponsor_name ?? 'there'}, we can take on "${item.title}" this season only if something moves. ` +
    `Adding it puts ${names} over the season budget. Options: move it to next season, swap it for a lower-ranked item, or reduce the scope. ` +
    `Which would you like?`
  return { verdict: 'conflict', pairWith: null, over, note }
}

// Can the item leave its stop? Sponsor gate needs the hard checks; other gates are checked by a person.
export function gateBlocker(i: Item): string | null {
  const g = GATE_AFTER[i.stop]
  if (!g) return 'Closed is the last stop.'
  if (g === 'sponsor') {
    const m = missingChecks(i)
    if (m.length) return `Missing: ${m.join(', ')}`
  }
  if (!i.gates[g]) return `${GATE_LABEL[g]} not passed yet`
  return null
}

export function nextStop(s: Stop): Stop | null {
  const i = STOPS.indexOf(s)
  return i >= 0 && i < STOPS.length - 1 ? STOPS[i + 1] : null
}

export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b) - Date.parse(a)) / 864e5)
}

export function median(nums: number[]): number | null {
  if (!nums.length) return null
  const s = [...nums].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

// Cycle time: Ask to Live, in days.
export function cycleTimes(items: Item[]): number[] {
  return items.filter(i => i.live_at).map(i => daysBetween(i.created_at, i.live_at as string))
}

// Pareto: sorted desc with cumulative share.
export function pareto(entries: [string, number][]): { label: string; value: number; cum: number }[] {
  const sorted = entries.filter(e => e[1] > 0).sort((a, b) => b[1] - a[1])
  const total = sorted.reduce((s, e) => s + e[1], 0) || 1
  let run = 0
  return sorted.map(([label, value]) => { run += value; return { label, value, cum: Math.round((run / total) * 100) } })
}

export function itemPoints(item: Item, assignments: Assignment[]): number {
  const f = sizeFactor(item.size)
  return assignments.filter(a => a.item_id === item.id).reduce((s, a) => s + rolePoints(a.role, f), 0)
}

export function levelLabel(l: Level): string { return l ?? 'None' }
export function sponsorLabel(s: SponsorLevel): string { return s === 'exec' ? 'Exec' : s === 'senior' ? 'Senior' : 'None' }
