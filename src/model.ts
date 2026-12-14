// Rules the whole app shares: stops and gates, gate checks, priority, progress, capacity and rollups.
import type { Assignment, Data, GateKey, Item, Kpi, Person, Role, Stop } from './types'

export const STOPS: Stop[] = ['ask', 'size', 'plan', 'build', 'live', 'closed']
export const STOP_LABEL: Record<Stop, string> = { ask: 'Ask', size: 'Size', plan: 'Plan', build: 'Build', live: 'Live', closed: 'Closed' }
export const STOP_HINT: Record<Stop, string> = {
  ask: 'Requests land here', size: 'Effort and value scored', plan: 'KPI, owner and date set',
  build: 'Work in progress', live: 'In the field', closed: 'Result proven',
}
// The gate you pass to leave each stop.
export const GATE_AFTER: Partial<Record<Stop, GateKey>> = { ask: 'sponsor', size: 'capacity', plan: 'go', build: 'ready', live: 'proven' }
export const GATE_LABEL: Record<GateKey, string> = { sponsor: 'Sponsor', capacity: 'Capacity', go: 'Go', ready: 'Ready', proven: 'Proven' }
export const SIGN_OFF: Record<GateKey, string> = {
  sponsor: 'Sponsor agreed to back it', capacity: 'Team lead approved the effort',
  go: 'Sponsor said go', ready: 'Field readiness signed off', proven: 'Result reviewed with sponsor',
}

// The same checks worded as the decision still owed, for the Needs a decision strip.
const SIGN_OFF_ASK: Record<GateKey, string> = {
  sponsor: 'needs a sponsor to back it', capacity: 'needs the team lead to approve effort',
  go: 'needs the sponsor\'s go', ready: 'needs field readiness sign-off', proven: 'needs the result reviewed with the sponsor',
}

export const ARCS: { name: string; color: string; soft: string; text: string }[] = [
  { name: 'Seller onboarding', color: '#7C3AED', soft: '#F3EEFF', text: '#5B21B6' },
  { name: 'Partner growth', color: '#0D9488', soft: '#E6F6F4', text: '#115E59' },
  { name: 'Customer expansion', color: '#D97706', soft: '#FEF3E2', text: '#92400E' },
  { name: 'Safety culture', color: '#E11D48', soft: '#FDECF0', text: '#9F1239' },
  { name: 'Integrations', color: '#2563EB', soft: '#EAF1FE', text: '#1E40AF' },
]
export function arcStyle(name: string) {
  return ARCS.find(a => a.name === name) ?? { name, color: '#6B7280', soft: '#F1F2F4', text: '#374151' }
}

// Enablement KPIs, split the way Forrester splits them: leading signals the team controls, lagging results.
export const KPI_LIBRARY: Omit<Kpi, 'baseline' | 'target' | 'history'>[] = [
  { name: 'Time to certification', unit: 'days', kind: 'leading', better: 'down' },
  { name: 'Certification rate', unit: '%', kind: 'leading', better: 'up' },
  { name: 'Play adoption', unit: '%', kind: 'leading', better: 'up' },
  { name: 'Training completion', unit: '%', kind: 'leading', better: 'up' },
  { name: 'Coaching participation', unit: '%', kind: 'leading', better: 'up' },
  { name: 'Win rate', unit: '%', kind: 'lagging', better: 'up' },
  { name: 'Quota attainment', unit: '%', kind: 'lagging', better: 'up' },
  { name: 'Sales cycle', unit: 'days', kind: 'lagging', better: 'down' },
  { name: 'Average deal size', unit: '$K', kind: 'lagging', better: 'up' },
]

export const FIB = [1, 2, 3, 5, 8, 13]

const idx = (s: Stop) => STOPS.indexOf(s)
const today = () => new Date().toISOString().slice(0, 10)

export function leadOf(itemId: string, assignments: Assignment[]): string | null {
  return assignments.find(a => a.item_id === itemId && a.role === 'lead')?.person_id ?? null
}

export const kpiNow = (k: Kpi) => k.history.length ? k.history[k.history.length - 1] : k.baseline

// Share of the way from baseline to target, 0 to 1. Works for KPIs where lower is better too.
export function progress(k: Kpi | null): number | null {
  if (!k || k.target === k.baseline) return null
  const p = (kpiNow(k) - k.baseline) / (k.target - k.baseline)
  return Math.max(0, Math.min(1, p))
}

// Weighted shortest job first: cost of delay (value + urgency + risk) divided by effort.
export function wsjf(i: Pick<Item, 'value' | 'urgency' | 'risk' | 'points'>): number {
  return Math.round(((i.value + i.urgency + i.risk) / Math.max(1, i.points)) * 10) / 10
}

// Effort a role costs: the lead carries the full estimate, core members half, consultants one point.
export function roleCost(role: Role, points: number): number {
  return role === 'lead' ? points : role === 'core' ? Math.ceil(points / 2) : 1
}
const COUNTS: Stop[] = ['size', 'plan', 'build', 'live']
export function load(personId: string, d: Data, season: string): number {
  return d.assignments.reduce((sum, a) => {
    if (a.person_id !== personId) return sum
    const it = d.items.find(i => i.id === a.item_id)
    return it && it.season === season && !it.backlog && COUNTS.includes(it.stop) ? sum + roleCost(a.role, it.points) : sum
  }, 0)
}

export interface Check { label: string; done: boolean; signOff?: GateKey; fix?: string }

// What must be true to pass a gate. Most checks read from the initiative; the last one is a person's sign-off.
export function gateChecks(gate: GateKey, it: Item, d: Data): Check[] {
  const lead = leadOf(it.id, d.assignments)
  const person = d.people.find(p => p.id === lead)
  const sign: Check = { label: SIGN_OFF[gate], done: it.gates[gate], signOff: gate }
  switch (gate) {
    case 'sponsor': return [
      { label: 'Problem written', done: it.summary.trim().length >= 20, fix: 'summary' },
      { label: 'Sponsor named', done: !!it.sponsor_name, fix: 'sponsor' },
      sign]
    case 'capacity': return [
      { label: 'Owner assigned', done: !!lead, fix: 'team' },
      { label: 'Effort and value scored', done: it.points > 0 && it.value > 0, fix: 'priority' },
      { label: 'Owner has room this season', done: !!person && load(person.id, d, it.season) <= person.capacity, fix: 'team' },
      sign]
    case 'go': return [
      { label: 'Success KPI picked', done: !!it.kpi, fix: 'kpi' },
      { label: 'Baseline and target set', done: !!it.kpi && it.kpi.target !== it.kpi.baseline, fix: 'kpi' },
      { label: 'Launch date set', done: !!it.field_activation, fix: 'details' },
      sign]
    case 'ready': return [
      { label: 'Launch date set', done: !!it.field_activation, fix: 'details' },
      sign]
    case 'proven': return [
      { label: 'KPI read since launch', done: !!it.kpi && it.kpi.history.length >= 2, fix: 'kpi' },
      sign]
  }
}

export function nextGate(it: Item): GateKey | null { return GATE_AFTER[it.stop] ?? null }

// Moving back is always allowed. Moving forward needs every gate on the way passed.
export function canMove(it: Item, to: Stop, d: Data): { ok: true } | { ok: false; gate: GateKey; missing: string[] } {
  for (let s = idx(it.stop); s < idx(to); s++) {
    const gate = GATE_AFTER[STOPS[s]]!
    const missing = gateChecks(gate, it, d).filter(c => !c.done).map(c => c.label)
    if (missing.length) return { ok: false, gate, missing }
  }
  return { ok: true }
}

export function move(it: Item, to: Stop): Item {
  if (to === it.stop) return it
  return { ...it, stop: to, stop_entered_at: today(), live_at: to === 'live' && !it.live_at ? today() : it.live_at }
}

export function daysSince(iso: string, now = new Date()): number {
  return Math.floor((now.getTime() - new Date(iso + 'T00:00:00').getTime()) / 86400000)
}

// Things that wait on a person: a sign-off that is the last check left, a launch date that passed, an owner over capacity.
export interface Need { kind: 'signoff' | 'late' | 'over'; itemId?: string; personId?: string; text: string }
export function needs(d: Data, season: string, now = new Date()): Need[] {
  const out: Need[] = []
  for (const it of d.items) {
    if (it.season !== season || it.backlog) continue
    const g = nextGate(it)
    if (g) {
      const open = gateChecks(g, it, d).filter(c => !c.done)
      if (open.length === 1 && open[0].signOff) out.push({ kind: 'signoff', itemId: it.id, text: `${it.title} ${SIGN_OFF_ASK[g]}` })
    }
    if (it.field_activation && ['plan', 'build'].includes(it.stop) && new Date(it.field_activation + 'T00:00:00') < now)
      out.push({ kind: 'late', itemId: it.id, text: `${it.title}: launch date passed` })
  }
  for (const p of d.people) {
    const l = load(p.id, d, season)
    if (l > p.capacity) out.push({ kind: 'over', personId: p.id, text: `${p.name.split(' ')[0]} is at ${l} of ${p.capacity} points` })
  }
  return out
}

export interface Rollup { name: string; unit: Kpi['unit']; kind: Kpi['kind']; better: Kpi['better']; now: number; target: number; baseline: number; progress: number; count: number; series: number[] }
const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
const round1 = (n: number) => Math.round(n * 10) / 10

// One rollup per KPI across the initiatives that track it. Series are averaged week by week, aligned to the latest week.
export function rollups(items: Item[]): Rollup[] {
  const by = new Map<string, Kpi[]>()
  for (const it of items) if (it.kpi) by.set(it.kpi.name, [...(by.get(it.kpi.name) ?? []), it.kpi])
  return [...by.entries()].map(([name, ks]) => {
    // Only weeks every contributing initiative has a reading for, so the average never jumps when one logs early.
    const len = Math.min(...ks.map(k => k.history.length))
    const series: number[] = []
    for (let w = 0; w < len; w++) {
      const vals = ks.map(k => k.history[k.history.length - len + w]).filter((v): v is number => v !== undefined)
      if (vals.length) series.push(round1(avg(vals)))
    }
    const prog = ks.map(progress).filter((p): p is number => p !== null)
    return {
      name, unit: ks[0].unit, kind: ks[0].kind, better: ks[0].better, count: ks.length,
      now: round1(avg(ks.map(kpiNow))), target: round1(avg(ks.map(k => k.target))), baseline: round1(avg(ks.map(k => k.baseline))),
      progress: prog.length ? avg(prog) : 0, series,
    }
  }).sort((a, b) => (a.kind === b.kind ? b.count - a.count : a.kind === 'leading' ? -1 : 1))
}

export function fmt(raw: number, unit: Kpi['unit']): string {
  const v = Math.abs(raw) >= 10 ? Math.round(raw) : Math.round(raw * 10) / 10
  if (unit === '%') return `${v}%`
  if (unit === '$K') return `$${v}K`
  if (unit === 'days') return `${v} days`
  return String(v)
}
export function money(n: number): string {
  if (n >= 1e6) return `$${(n / 1e6).toFixed(1)}M`
  if (n >= 1e3) return `$${Math.round(n / 1e3)}K`
  return `$${n}`
}
export const initials = (p: Pick<Person, 'name'>) => p.name.split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase()

export function nextKey(items: Item[]): string {
  const n = Math.max(0, ...items.map(i => Number(i.key.replace(/\D/g, '')) || 0)) + 1
  return `EN-${n}`
}
