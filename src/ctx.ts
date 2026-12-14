import { createContext, useContext } from 'react'
import type { Assignment, Data, Item, Person, Season } from './types'

export interface Ctx {
  data: Data
  season: Season
  seasonItems: Item[] // current season, not backlog
  openItem: (id: string) => void
  newAsk: () => void
  saveItem: (item: Item, msg?: string) => Promise<void>
  setTeam: (itemId: string, team: Assignment[]) => Promise<void>
  savePerson: (p: Person) => Promise<void>
  toast: (msg: string) => void
}
export const AppCtx = createContext<Ctx | null>(null)
export function useApp(): Ctx {
  const c = useContext(AppCtx)
  if (!c) throw new Error('AppCtx missing')
  return c
}
