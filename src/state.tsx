// App state: one copy of the data, every edit saved through the store, and a hash router.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { store } from './store'
import { approverFor, leaderId, GATE_LABEL, gateChecks, leadOf, move, nextGate, nextKey, signAndMove, STOP_LABEL, STOPS } from './model'
import type { Ask, AskKind, Assignment, Data, GateKey, Item, Stop } from './types'

interface Toast { id: number; text: string; tone: 'ok' | 'warn'; action?: { label: string; href: string } }

interface Ctx {
  data: Data
  season: string
  setSeason: (id: string) => void
  me: string
  setMe(id: string): void
  save(item: Item): void
  moveTo(item: Item, to: Stop, patch?: Partial<Item>): boolean
  signOff(item: Item, gate?: GateKey): boolean
  setLead(itemId: string, personId: string | null): void
  setTeam(itemId: string, team: Assignment[]): void
  add(fields: Partial<Item>, lead: string | null): Item
  ask(itemId: string, to: string, kind: AskKind, text: string): void
  closeAsk(id: string): void
  toast(text: string, tone?: Toast['tone'], action?: Toast['action']): void
  toasts: Toast[]
  q: string
  setQ(q: string): void
  dismiss(id: number): void
}

const C = createContext<Ctx | null>(null)
export const useApp = () => useContext(C)!

export function AppProvider({ initial, children }: { initial: Data; children: ReactNode }) {
  const [data, setData] = useState(initial)
  const [me, setMeState] = useState(() => localStorage.getItem('eos-me') ?? leaderId(initial))
  const [toasts, setToasts] = useState<Toast[]>([])
  const [q, setQ] = useState('')
  const [season, setSeason] = useState(initial.seasons[0]?.id ?? 's1')

  const dismiss = useCallback((id: number) => setToasts(t => t.filter(x => x.id !== id)), [])
  const toast = useCallback((text: string, tone: Toast['tone'] = 'ok', action?: Toast['action']) => {
    const id = Date.now() + Math.random()
    setToasts(t => [...t.slice(-2), { id, text, tone, action }])
    setTimeout(() => dismiss(id), tone === 'warn' ? 7000 : 3500)
  }, [dismiss])

  const fail = useCallback((e: unknown) => toast(`Not saved: ${e instanceof Error ? e.message : String(e)}`, 'warn'), [toast])

  const save = useCallback((item: Item) => {
    setData(d => ({ ...d, items: d.items.some(i => i.id === item.id) ? d.items.map(i => (i.id === item.id ? item : i)) : [...d.items, item] }))
    store.saveItem(item).catch(fail)
  }, [fail])

  const putAsk = useCallback((a: Ask) => {
    setData(d => ({ ...d, asks: d.asks.some(x => x.id === a.id) ? d.asks.map(x => (x.id === a.id ? a : x)) : [...d.asks, a] }))
    store.saveAsk(a).catch(fail)
  }, [fail])
  // One open request per item, person and kind: asking again refreshes it instead of stacking.
  const ask = useCallback((itemId: string, to: string, kind: AskKind, text: string) => {
    const open = data.asks.find(a => a.item_id === itemId && a.to_id === to && a.kind === kind && !a.done_at)
    putAsk({ id: open?.id ?? `a${Date.now().toString(36)}`, item_id: itemId, from_id: me, to_id: to, kind, text, created_at: new Date().toISOString().slice(0, 10), done_at: null })
  }, [data.asks, me, putAsk])
  const closeAsk = useCallback((id: string) => {
    const a = data.asks.find(x => x.id === id)
    if (a) putAsk({ ...a, done_at: new Date().toISOString().slice(0, 10) })
  }, [data.asks, putAsk])

  const setTeam = useCallback((itemId: string, team: Assignment[]) => {
    setData(d => ({ ...d, assignments: d.assignments.filter(a => a.item_id !== itemId).concat(team) }))
    store.setTeam(itemId, team).catch(fail)
  }, [fail])

  const setLead = useCallback((itemId: string, personId: string | null) => {
    const rest = data.assignments.filter(a => a.item_id === itemId && a.role !== 'lead' && a.person_id !== personId)
    setTeam(itemId, personId ? [{ item_id: itemId, person_id: personId, role: 'lead' }, ...rest] : rest)
  }, [data.assignments, setTeam])

  // The approver signs the next gate; the item moves to the next stop.
  const signOff = useCallback((item: Item, gate = nextGate(item) ?? undefined) => {
    if (!gate) return false
    const approver = approverFor(item, gate, data)
    if (me !== approver) {
      const who = data.people.find(p => p.id === approver)?.name ?? 'the approver'
      toast(`Only ${who} can sign ${GATE_LABEL[gate]} for ${item.title}.`, 'warn'); return false
    }
    const open = gateChecks(gate, item, data).filter(c => !c.done && !c.signOff)
    if (open.length) { toast(`${item.title} can't pass ${GATE_LABEL[gate]} yet. Still needed: ${open.map(c => c.label.toLowerCase()).join(', ')}.`, 'warn', { label: 'Open', href: `#/i/${item.id}` }); return false }
    const next = signAndMove(item, gate, me)
    save(next)
    for (const a of data.asks) if (a.item_id === item.id && a.to_id === me && a.kind === 'signoff' && !a.done_at) closeAsk(a.id)
    toast(`${item.title} moved to ${STOP_LABEL[next.stop]}.`)
    return true
  }, [data, me, save, toast, closeAsk])

  // Dragging a card one stop forward is the same as signing that gate. Moving back needs no sign-off.
  const moveTo = useCallback((item: Item, to: Stop, patch: Partial<Item> = {}) => {
    const from = STOPS.indexOf(item.stop), dest = STOPS.indexOf(to)
    if (dest <= from) { save({ ...move(item, to), ...patch }); return true }
    if (dest > from + 1) { toast('Move one stop at a time, so each gate gets its sign-off.', 'warn'); return false }
    return signOff({ ...item, ...patch })
  }, [save, signOff, toast])

  const add = useCallback((fields: Partial<Item>, lead: string | null) => {
    const today = new Date().toISOString().slice(0, 10)
    const item: Item = {
      id: `i${Date.now().toString(36)}`, key: nextKey(data.items), title: 'Untitled', summary: '', story_arc: 'Seller onboarding',
      stop: 'request', season, backlog: false, sponsor_name: null, revenue_number: null, field_activation: null,
      points: 0, value: 0, urgency: 0, risk: 0, rank: -Date.now(), kpi: null, gates: {}, ready_checks: {}, sponsor_go: null, requested_by: null,
      flags: [], notes: '', created_at: today, stop_entered_at: today, live_at: null, ...fields,
    }
    save(item)
    if (lead) setTeam(item.id, [{ item_id: item.id, person_id: lead, role: 'lead' }])
    return item
  }, [data.items, season, save, setTeam])

  const setMe = useCallback((id: string) => { setMeState(id); try { localStorage.setItem('eos-me', id) } catch { /* ignore */ } }, [])

  const value = useMemo(() => ({ data, season, setSeason, me, setMe, save, moveTo, signOff, setLead, setTeam, add, ask, closeAsk, toast, toasts, dismiss, q, setQ }),
    [data, season, setSeason, me, setMe, save, moveTo, signOff, setLead, setTeam, add, ask, closeAsk, toast, toasts, dismiss, q])
  return <C.Provider value={value}>{children}</C.Provider>
}

export function useRoute(): string[] {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => {
    const on = () => { setHash(location.hash); window.scrollTo(0, 0) }
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  return hash.replace(/^#\/?/, '').split('/').filter(Boolean)
}

export { leadOf }
