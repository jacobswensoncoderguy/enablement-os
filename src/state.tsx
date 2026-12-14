// App state: one copy of the data, every edit saved through the store, and a hash router.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { store } from './store'
import { canMove, GATE_LABEL, leadOf, move, nextKey } from './model'
import type { Assignment, Data, Item, Stop } from './types'

interface Toast { id: number; text: string; tone: 'ok' | 'warn'; action?: { label: string; href: string } }

interface Ctx {
  data: Data
  season: string
  me: string
  setMe(id: string): void
  save(item: Item): void
  moveTo(item: Item, to: Stop, patch?: Partial<Item>): boolean
  setLead(itemId: string, personId: string | null): void
  setTeam(itemId: string, team: Assignment[]): void
  add(fields: Partial<Item>, lead: string | null): Item
  toast(text: string, tone?: Toast['tone'], action?: Toast['action']): void
  toasts: Toast[]
  dismiss(id: number): void
}

const C = createContext<Ctx | null>(null)
export const useApp = () => useContext(C)!

export function AppProvider({ initial, children }: { initial: Data; children: ReactNode }) {
  const [data, setData] = useState(initial)
  const [me, setMeState] = useState(() => localStorage.getItem('eos-me') ?? initial.people[0]?.id ?? '')
  const [toasts, setToasts] = useState<Toast[]>([])
  const season = initial.seasons[0]?.id ?? 's1'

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

  const setTeam = useCallback((itemId: string, team: Assignment[]) => {
    setData(d => ({ ...d, assignments: d.assignments.filter(a => a.item_id !== itemId).concat(team) }))
    store.setTeam(itemId, team).catch(fail)
  }, [fail])

  const setLead = useCallback((itemId: string, personId: string | null) => {
    const rest = data.assignments.filter(a => a.item_id === itemId && a.role !== 'lead' && a.person_id !== personId)
    setTeam(itemId, personId ? [{ item_id: itemId, person_id: personId, role: 'lead' }, ...rest] : rest)
  }, [data.assignments, setTeam])

  const moveTo = useCallback((item: Item, to: Stop, patch: Partial<Item> = {}) => {
    const r = canMove(item, to, data)
    if (!r.ok) {
      toast(`${item.title} can't pass the ${GATE_LABEL[r.gate]} gate yet: ${r.missing.join(', ').toLowerCase()}.`, 'warn', { label: 'Open', href: `#/i/${item.id}` })
      return false
    }
    save({ ...move(item, to), ...patch })
    return true
  }, [data, save, toast])

  const add = useCallback((fields: Partial<Item>, lead: string | null) => {
    const today = new Date().toISOString().slice(0, 10)
    const item: Item = {
      id: `i${Date.now().toString(36)}`, key: nextKey(data.items), title: 'Untitled', summary: '', story_arc: 'Seller onboarding',
      stop: 'ask', season, backlog: false, sponsor_name: null, revenue_number: null, field_activation: null,
      points: 3, value: 3, urgency: 3, risk: 3, rank: -Date.now(), kpi: null,
      gates: { sponsor: false, capacity: false, go: false, ready: false, proven: false },
      flags: [], notes: '', created_at: today, stop_entered_at: today, live_at: null, ...fields,
    }
    save(item)
    if (lead) setTeam(item.id, [{ item_id: item.id, person_id: lead, role: 'lead' }])
    return item
  }, [data.items, season, save, setTeam])

  const setMe = useCallback((id: string) => { setMeState(id); try { localStorage.setItem('eos-me', id) } catch { /* ignore */ } }, [])

  const value = useMemo(() => ({ data, season, me, setMe, save, moveTo, setLead, setTeam, add, toast, toasts, dismiss }),
    [data, season, me, setMe, save, moveTo, setLead, setTeam, add, toast, toasts, dismiss])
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
