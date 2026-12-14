import type { ReactNode } from 'react'
import { CAP_LABEL, READINESS, type PickQ } from './logic'
import type { Cap } from './types'

export const capColor = (c: Cap) => `var(--cap-${c})`

export function CapTag({ cap }: { cap: Cap }) {
  return <span className="cap"><i style={{ background: capColor(cap) }} />{CAP_LABEL[cap]}</span>
}

export function Pill({ tone, children }: { tone: 'ok' | 'warn' | 'danger' | 'neutral'; children: ReactNode }) {
  return <span className={`pill ${tone}`}>{children}</span>
}

export function PickPill({ q }: { q: PickQ }) {
  const tone = q === 'Implement' ? 'ok' : q === 'Kill' ? 'danger' : q === 'Challenge' ? 'warn' : 'neutral'
  return <Pill tone={tone}>{q}</Pill>
}

export function Meter({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : value > 0 ? 100 : 0
  return <div className={`meter ${value > max ? 'over' : ''}`} role="meter" aria-valuenow={value} aria-valuemax={max}><b style={{ width: `${pct}%` }} /></div>
}

export function Ladder({ value }: { value: number }) {
  return <div className="ladder" aria-label={`Readiness: ${READINESS[value]}`}>{READINESS.slice(1).map((r, i) => <span key={r} className={i < value ? 'on' : ''}>{r}</span>)}</div>
}

export function fmtMoney(n: number | null): string {
  if (n == null) return 'None'
  if (n >= 1e6) return `$${(n / 1e6).toFixed(1)}M`
  if (n >= 1e3) return `$${Math.round(n / 1e3)}K`
  return `$${n}`
}

export function fmtDate(d: string | null): string {
  if (!d) return 'No date'
  const [y, m, day] = d.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, day).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function fmtMonth(ym: string): string {
  const [y, m] = ym.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
}

export const today = () => new Date().toISOString().slice(0, 10)
