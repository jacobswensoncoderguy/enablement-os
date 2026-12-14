export type Stop = 'ask' | 'size' | 'plan' | 'build' | 'live' | 'closed'
export type GateKey = 'sponsor' | 'capacity' | 'go' | 'ready' | 'proven'
export type Role = 'lead' | 'core' | 'consult'

// The one number an initiative is meant to move. The last history value is "now".
export interface Kpi {
  name: string
  unit: '%' | 'days' | '$K' | '#'
  kind: 'leading' | 'lagging'
  better: 'up' | 'down'
  baseline: number
  target: number
  history: number[] // weekly readings, oldest first
}

export interface Person {
  id: string
  name: string
  title: string
  capacity: number // effort points per season
  on_leave: boolean
}

export interface Season {
  id: string
  name: string
  span: string
  theme: string[]
  outcomes: string[]
}

export interface Item {
  id: string
  key: string
  title: string
  summary: string
  story_arc: string
  stop: Stop
  season: string
  backlog: boolean
  sponsor_name: string | null
  revenue_number: number | null // influenced pipeline, $
  field_activation: string | null // launch date, ISO
  points: number // effort, Fibonacci
  value: number // cost-of-delay parts, Fibonacci
  urgency: number
  risk: number
  rank: number // order inside a board cell
  kpi: Kpi | null
  gates: Record<GateKey, boolean> // the one sign-off per gate a person gives
  flags: string[]
  notes: string
  created_at: string
  stop_entered_at: string
  live_at: string | null
}

export interface Assignment {
  item_id: string
  person_id: string
  role: Role
}

export interface Data {
  people: Person[]
  seasons: Season[]
  items: Item[]
  assignments: Assignment[]
}
