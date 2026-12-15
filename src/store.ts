// Data layer. Supabase when VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set, otherwise browser storage with sample data.
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { SEED } from './seed'
import type { Ask, Assignment, Data, Item, Person } from './types'

export interface Store {
  mode: 'supabase' | 'local'
  load(): Promise<Data>
  saveItem(item: Item): Promise<void>
  setTeam(itemId: string, team: Assignment[]): Promise<void>
  savePerson(p: Person): Promise<void>
  saveAsk(a: Ask): Promise<void>
  reset(): Promise<void>
}

const KEY = 'eos-data-v5'
// JSON clone: structuredClone needs Safari 15.4+
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T

function localStore(): Store {
  const read = (): Data => {
    try {
      const raw = localStorage.getItem(KEY)
      if (raw) return JSON.parse(raw) as Data
    } catch { /* fall through to seed */ }
    return clone(SEED)
  }
  const write = (d: Data) => { try { localStorage.setItem(KEY, JSON.stringify(d)) } catch { /* private mode: keep in memory */ } }
  let cache: Data | null = null
  const get = () => (cache ??= read())
  return {
    mode: 'local',
    async load() { return clone(get()) },
    async saveItem(item) {
      const d = get()
      const i = d.items.findIndex(x => x.id === item.id)
      if (i >= 0) d.items[i] = item; else d.items.push(item)
      write(d)
    },
    async setTeam(itemId, team) {
      const d = get()
      d.assignments = d.assignments.filter(a => a.item_id !== itemId).concat(team)
      write(d)
    },
    async savePerson(p) {
      const d = get()
      d.people = d.people.map(x => (x.id === p.id ? p : x))
      write(d)
    },
    async saveAsk(a) {
      const d = get()
      d.asks = d.asks.some(x => x.id === a.id) ? d.asks.map(x => (x.id === a.id ? a : x)) : [...d.asks, a]
      write(d)
    },
    async reset() { cache = clone(SEED); write(cache) },
  }
}

function supaStore(sb: SupabaseClient): Store {
  const must = <T,>(r: { data: T | null; error: { message: string } | null }): T => {
    if (r.error) throw new Error(r.error.message)
    return r.data as T
  }
  return {
    mode: 'supabase',
    async load() {
      const [people, seasons, items, assignments, asks] = await Promise.all([
        sb.from('people').select('*').order('name'),
        sb.from('seasons').select('*').order('id'),
        sb.from('items').select('id,key,title,summary,story_arc,stop,season,backlog,sponsor_name,revenue_number,field_activation,points,value,urgency,risk,rank,kpi,gates,flags,notes,created_at,stop_entered_at,live_at,sponsor_go,requested_by,ready_checks').order('rank'),
        sb.from('assignments').select('*'),
        sb.from('asks').select('*').order('created_at'),
      ])
      return { people: must(people), seasons: must(seasons), items: must(items), assignments: must(assignments), asks: must(asks) } as Data
    },
    async saveItem(item) { must(await sb.from('items').upsert(item)) },
    async setTeam(itemId, team) {
      must(await sb.from('assignments').delete().eq('item_id', itemId))
      if (team.length) must(await sb.from('assignments').insert(team))
    },
    async savePerson(p) { must(await sb.from('people').upsert(p)) },
    async saveAsk(a) { must(await sb.from('asks').upsert(a)) },
    async reset() { throw new Error('Reset is only for sample data in this browser.') },
  }
}

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
export const supabase: SupabaseClient | null = url && anon ? createClient(url, anon) : null
export const store: Store = supabase ? supaStore(supabase) : localStore()
