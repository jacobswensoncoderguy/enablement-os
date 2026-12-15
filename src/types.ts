export type Stop = 'request' | 'scope' | 'build' | 'activate' | 'close'
export type GateKey = 'take' | 'commit' | 'ready' | 'proven'
// Ready-gate checks a person marks done. The activation date is the fourth check and comes from field_activation.
export type ReadyKey = 'content' | 'guide' | 'briefed'

// Who passed a gate and when. One named approver per gate.
export interface SignOff { by: string; at: string; note?: string; proof?: string } // proof: link to the evidence (doc, file, recording)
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
  gates: Partial<Record<GateKey, SignOff>> // the approver's sign-off per gate
  ready_checks: Partial<Record<ReadyKey, SignOff>> // who marked each Ready check done, and when
  sponsor_go: string | null // evidence the owner attaches that the sponsor said go, e.g. "Email from K. Patel, Dec 9"
  requested_by: string | null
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

// An in-app request from one person to another. It shows on the recipient's Home until they mark it done.
// to_id is a person id, or a sponsor's name for sponsors who have no seat.
export type AskKind = 'nudge' | 'signoff' | 'not_yet'
export interface Ask {
  id: string
  item_id: string
  from_id: string
  to_id: string
  kind: AskKind
  text: string
  created_at: string
  done_at: string | null
}

export interface Data {
  people: Person[]
  seasons: Season[]
  items: Item[]
  assignments: Assignment[]
  asks: Ask[]
}
