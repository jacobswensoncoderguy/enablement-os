// Rules the whole app shares: stops and gates, gate checks, priority, progress, capacity and rollups.
import type { Assignment, Data, GateKey, Item, Kpi, Person, ReadyKey, Role, SignOff, Stop } from './types'

export const STOPS: Stop[] = ['request', 'scope', 'build', 'activate', 'close']
export const STOP_LABEL: Record<Stop, string> = { request: 'Request', scope: 'Scope', build: 'Plan & Build', activate: 'Activate & Reinforce', close: 'Close' }
// The gate you pass to leave each stop, and the question its approver answers.
export const GATE_AFTER: Partial<Record<Stop, GateKey>> = { request: 'take', scope: 'commit', build: 'ready', activate: 'proven' }
export const GATE_LABEL: Record<GateKey, string> = { take: 'Take it', commit: 'Commit', ready: 'Ready', proven: 'Proven' }
export const GATE_Q: Record<GateKey, string> = {
  take: 'Should we take it?', commit: 'Do we have room, and has the sponsor said go?',
  ready: 'Is the field ready for it?', proven: 'Did it move the number?',
}
// The sign-off as the approver's own check, and the button that gives it.
export const SIGN_OFF: Record<GateKey, string> = {
  take: 'Leader takes it on', commit: 'Leader approves the effort', ready: 'Leader signs off field readiness', proven: 'Leader confirms the sponsor reviewed the result',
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

// The enablement leader signs every gate. When the leader owns the item, the next person on the team signs Commit,
// so nobody approves their own effort.
export function leaderId(d: Data): string { return (d.people.find(p => /lead$/i.test(p.title)) ?? d.people[0])?.id ?? '' }
export function approverFor(it: Item, gate: GateKey, d: Data): string {
  const leader = leaderId(d)
  if (gate === 'commit' && leadOf(it.id, d.assignments) === leader) return d.people.find(p => p.id !== leader)?.id ?? leader
  return leader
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
// Requests have no score until they are scoped.
export const scored = (i: Item) => i.stop !== 'request'

// Effort a role costs: the lead carries the full estimate, core members half, consultants one point.
export function roleCost(role: Role, points: number): number {
  return role === 'lead' ? points : role === 'core' ? Math.ceil(points / 2) : 1
}
// Load counts committed work only: Plan & Build and Activate & Reinforce.
export const COUNTS: Stop[] = ['build', 'activate']
export function load(personId: string, d: Data, season: string): number {
  return d.assignments.reduce((sum, a) => {
    if (a.person_id !== personId) return sum
    const it = d.items.find(i => i.id === a.item_id)
    return it && it.season === season && !it.backlog && COUNTS.includes(it.stop) ? sum + roleCost(a.role, it.points) : sum
  }, 0)
}
// Load each person would carry if this item were committed.
export function loadIf(it: Item, d: Data): { person: Person; now: number; after: number }[] {
  return d.assignments.filter(a => a.item_id === it.id).flatMap(a => {
    const person = d.people.find(p => p.id === a.person_id)
    if (!person) return []
    const now = load(person.id, d, it.season)
    return [{ person, now, after: COUNTS.includes(it.stop) ? now : now + roleCost(a.role, it.points) }]
  })
}

export interface Check { label: string; done: boolean; signOff?: GateKey; fix?: string; mark?: ReadyKey; record?: SignOff }

export const READY_LABEL: Record<ReadyKey, string> = {
  content: 'Content built and reviewed',
  guide: 'Manager guide and scorecard published',
  briefed: 'Managers briefed',
}
// Anyone on the team can mark a Ready check, except that the owner can't review their own content.
export function canMark(key: ReadyKey, it: Item, d: Data, me: string): boolean {
  return key !== 'content' || leadOf(it.id, d.assignments) !== me
}
export function markReady(it: Item, key: ReadyKey, by: string | null, proof?: string): Item {
  const rc = { ...(it.ready_checks ?? {}) }
  if (by) rc[key] = { by, at: today(), ...(proof?.trim() ? { proof: proof.trim() } : {}) }
  else delete rc[key]
  return { ...it, ready_checks: rc }
}

// What must be true to pass a gate. The last check is always the approver's sign-off.
export function gateChecks(gate: GateKey, it: Item, d: Data): Check[] {
  const lead = leadOf(it.id, d.assignments)
  const sign: Check = { label: SIGN_OFF[gate], done: !!it.gates[gate], signOff: gate }
  switch (gate) {
    case 'take': return [
      { label: 'Problem written', done: it.summary.trim().length >= 20, fix: 'summary' },
      sign]
    case 'commit': return [
      { label: 'Owner named', done: !!lead, fix: 'team' },
      { label: 'Effort and value scored', done: it.points > 0 && it.value > 0, fix: 'priority' },
      { label: 'Number it should move, with a goal', done: !!it.kpi && it.kpi.target !== it.kpi.baseline, fix: 'kpi' },
      { label: 'Team has room this season', done: !!lead && loadIf(it, d).every(x => x.after <= x.person.capacity), fix: 'team' },
      { label: 'Sponsor said go', done: !!it.sponsor_go, fix: 'sponsor' },
      sign]
    case 'ready': {
      const rc = it.ready_checks ?? {}
      const marked = (key: ReadyKey, ok = true): Check => ({ label: READY_LABEL[key], done: !!rc[key] && ok, mark: key, record: rc[key] })
      return [
        marked('content', !!rc.content && rc.content.by !== lead),
        marked('guide'),
        { label: 'Activation date set', done: !!it.field_activation, fix: 'details' },
        marked('briefed'),
        sign]
    }
    case 'proven': return [
      { label: 'Number read since activation', done: !!it.kpi && it.kpi.history.length >= 2, fix: 'kpi' },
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
  return { ...it, stop: to, stop_entered_at: today(), live_at: to === 'activate' && !it.live_at ? today() : it.live_at }
}

// Sign the gate and move on in one step.
export function signAndMove(it: Item, gate: GateKey, by: string, note?: string): Item {
  const signed = { ...it, gates: { ...it.gates, [gate]: { by, at: today(), ...(note ? { note } : {}) } } }
  const to = STOPS[idx(it.stop) + 1]
  return to ? move(signed, to) : signed
}

export function daysSince(iso: string, now = new Date()): number {
  return Math.floor((now.getTime() - new Date(iso + 'T00:00:00').getTime()) / 86400000)
}
export const isLate = (it: Item, now = new Date()) => it.stop === 'build' && !!it.field_activation && new Date(it.field_activation + 'T00:00:00') < now

// Everything that waits on someone. `who` is a person id, or a sponsor's name for people without a seat.
// kind: decide = a gate sign-off, todo = a step the owner owes, late = activation date passed, review = sponsor reviews the result.
export interface Need { kind: 'decide' | 'todo' | 'late' | 'request' | 'review' | 'go'; itemId: string; who: string; gate?: GateKey; text: string; since: string }
const READY_WINDOW = 42 // days before activation when the Ready sign-off is asked for
export function needs(d: Data, season: string, now = new Date()): Need[] {
  const out: Need[] = []
  for (const it of d.items) {
    if (it.season !== season || it.backlog) continue
    const g = nextGate(it)
    const lead = leadOf(it.id, d.assignments)
    const since = it.stop_entered_at
    if (!g) continue
    const open = gateChecks(g, it, d).filter(c => !c.done && !c.signOff)
    const approver = approverFor(it, g, d)
    if (it.stop === 'request') { out.push({ kind: 'request', itemId: it.id, who: approver, gate: g, text: 'Should we take it?', since }); continue }
    if (isLate(it, now)) { out.push({ kind: 'late', itemId: it.id, who: approver, text: `Missed activation ${it.field_activation}`, since: it.field_activation! }); continue }
    if (it.stop === 'scope') {
      const noGo = open.find(c => c.label === 'Sponsor said go')
      const rest = open.filter(c => c !== noGo)
      if (rest.length) out.push({ kind: 'todo', itemId: it.id, who: lead ?? approver, gate: g, text: rest[0].label, since })
      else if (noGo) out.push({ kind: 'go', itemId: it.id, who: it.sponsor_name ?? (lead ?? approver), gate: g, text: 'Sponsor go', since })
      else out.push({ kind: 'decide', itemId: it.id, who: approver, gate: g, text: GATE_Q[g], since })
      continue
    }
    if (it.stop === 'build') {
      if (open.length) { if (lead) out.push({ kind: 'todo', itemId: it.id, who: lead, gate: g, text: open[0].label, since }); continue }
      if (daysSince(it.field_activation!, now) >= -READY_WINDOW) out.push({ kind: 'decide', itemId: it.id, who: approver, gate: g, text: GATE_Q[g], since })
      continue
    }
    if (it.stop === 'activate') out.push({ kind: 'review', itemId: it.id, who: it.sponsor_name ?? approver, gate: g, text: 'Result review', since: it.live_at ?? since })
  }
  return out
}

// Who is over capacity this season.
export function overCapacity(d: Data, season: string): { person: Person; load: number }[] {
  return d.people.map(person => ({ person, load: load(person.id, d, season) })).filter(x => x.load > x.person.capacity)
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

// Results count only from activation on: items in Activate & Reinforce or Close.
export const launched = (items: Item[]) => items.filter(i => i.stop === 'activate' || i.stop === 'close')
export function impactLine(items: Item[]) {
  const l = launched(items)
  const withKpi = l.filter(i => i.kpi)
  const past = (xs: Item[]) => xs.filter(i => (progress(i.kpi) ?? 0) >= 0.5).length
  const lead = withKpi.filter(i => i.kpi!.kind === 'leading'), lag = withKpi.filter(i => i.kpi!.kind === 'lagging')
  const text = `${past(lead)} of ${lead.length} early signs ${lead.length === 1 ? 'is' : 'are'} past halfway to goal. ${past(lag)} of ${lag.length} business results ${lag.length === 1 ? 'is' : 'are'}.`
  return { text, count: l.length, notMoving: withKpi.filter(i => (progress(i.kpi) ?? 0) < 0.5 && i.stop === 'activate') }
}
