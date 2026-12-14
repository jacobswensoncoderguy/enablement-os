export type Cap = 'efficiency' | 'protect' | 'automate' | 'connect' | 'carbon' | 'altitude' | 'other'
export type Stop = 'ask' | 'size' | 'plan' | 'build' | 'live' | 'closed'
export type Level = 'L1' | 'L2' | 'L3' | 'L4' | null
export type FieldChange = 'new_process' | 'do_differently' | 'know'
export type SponsorLevel = 'exec' | 'senior' | null
export type Role = 'lead' | 'core' | 'consult'
export type WorkType = 'run' | 'launch' | 'build' | 'break_fix'
export type GateKey = 'sponsor' | 'capacity' | 'go' | 'ready' | 'proven'

export interface Person {
  id: string
  name: string
  title: string
  capacity: number
  on_leave: boolean
}

export interface Season {
  id: string
  name: string // "Season 1"
  span: string // "Jan to Mar 2027"
  theme: Cap[]
  outcomes: string[]
}

export interface Item {
  id: string
  key: string
  title: string
  summary: string
  capability: Cap
  capability2: Cap | null
  story_arc: string
  work_type: WorkType
  level: Level
  source: 'gtm_hq' | 'jira' | 'team'
  external_key: string | null
  sponsor_name: string | null
  sponsor_level: SponsorLevel
  revenue_number: number | null
  company_priority: string | null
  commercial: boolean
  field_change: FieldChange
  size: [number, number, number, number] // reach, how much is new, teams involved, change for the field (1-3 each)
  stop: Stop
  backlog: boolean
  season: string
  field_activation: string | null // ISO date
  release_month: string | null // YYYY-MM
  readiness: number // 0-5: none, Know, Say, Show, Do, Prove
  gates: Record<GateKey, boolean>
  flags: string[] // causes noted when work slips, e.g. "Late content"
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
