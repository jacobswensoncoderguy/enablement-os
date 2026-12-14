import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { arcStyle, fmt, gateChecks, GATE_LABEL, initials, kpiNow, leadOf, nextGate, progress } from './model'
import { useApp } from './state'
import type { Item, Person } from './types'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

const AV = ['#5B5BD6', '#0D9488', '#D97706', '#E11D48', '#2563EB', '#7C3AED', '#0891B2']
export function Avatar({ person, size = 24 }: { person?: Person | null; size?: number }) {
  if (!person) return <span title="No owner" className="inline-grid shrink-0 place-items-center rounded-full border border-dashed border-gray-300 text-[10px] text-muted" style={{ width: size, height: size }}>?</span>
  const bg = AV[Number(person.id.replace(/\D/g, '')) % AV.length]
  return <span title={person.name} className="inline-grid shrink-0 place-items-center rounded-full font-semibold text-white" style={{ width: size, height: size, background: bg, fontSize: size * 0.4 }}>{initials(person)}</span>
}

export function ArcTag({ arc }: { arc: string }) {
  const a = arcStyle(arc)
  return <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ background: a.soft, color: a.text }}>
    <span className="size-1.5 rounded-full" style={{ background: a.color }} />{arc}</span>
}

export function Pill({ children, tone = 'gray', className }: { children: ReactNode; tone?: 'gray' | 'good' | 'bad' | 'gold' | 'accent'; className?: string }) {
  const t = { gray: 'bg-cell text-gray-600', good: 'bg-good-soft text-green-800', bad: 'bg-red-50 text-red-700', gold: 'bg-gold-soft text-amber-800', accent: 'bg-accent-soft text-indigo-800' }[tone]
  return <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold', t, className)}>{children}</span>
}

export function Btn({ children, kind = 'default', className, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'default' | 'primary' | 'ghost' }) {
  const k = {
    default: 'border border-line bg-white text-ink hover:bg-gray-50',
    primary: 'bg-accent text-white hover:bg-indigo-600 disabled:bg-indigo-300',
    ghost: 'text-muted hover:bg-cell hover:text-ink',
  }[kind]
  return <button {...p} className={cx('inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-semibold transition-colors disabled:cursor-not-allowed', k, className)}>{children}</button>
}

export function Panel({ title, sub, right, children, className }: { title?: ReactNode; sub?: ReactNode; right?: ReactNode; children: ReactNode; className?: string }) {
  return <section className={cx('rounded-xl border border-line bg-white p-5', className)}>
    {title && <div className="mb-4 flex items-start gap-3"><div className="min-w-0 flex-1"><h2 className="text-[15px] font-bold">{title}</h2>{sub && <p className="mt-0.5 text-xs text-muted">{sub}</p>}</div>{right}</div>}
    {children}
  </section>
}

// Half-circle style gauge: 270 degrees of track, filled to `pct`.
export function Dial({ pct, value, unit, color = '#5B5BD6', size = 150 }: { pct: number; value: string; unit?: string; color?: string; size?: number }) {
  const r = 52, c = 2 * Math.PI * r, arc = c * 0.75, fill = arc * Math.max(0, Math.min(1, pct))
  return <div className="relative" style={{ width: size, height: size * 0.82 }}>
    <svg viewBox="0 0 120 100" width={size} height={size * 0.82} role="img" aria-label={`${value} ${unit ?? ''}`}>
      <g transform="rotate(135 60 60)">
        <circle cx="60" cy="60" r={r} fill="none" stroke="#EEF0F3" strokeWidth="9" strokeDasharray={`${arc} ${c}`} strokeLinecap="round" />
        <circle cx="60" cy="60" r={r} fill="none" stroke={color} strokeWidth="9" strokeDasharray={`${fill} ${c}`} strokeLinecap="round" style={{ transition: 'stroke-dasharray .5s' }} />
      </g>
    </svg>
    <div className="absolute inset-x-[12%] top-[34%] text-center">
      <div className="truncate text-2xl font-bold leading-none tracking-tight">{value}</div>
      {unit && <div className="mt-1 whitespace-nowrap text-[11px] text-muted">{unit}</div>}
    </div>
  </div>
}

export function Spark({ values, color = '#16A34A', w = 96, h = 24 }: { values: number[]; color?: string; w?: number; h?: number }) {
  if (values.length < 2) return <span className="text-xs text-muted">No trend yet</span>
  const lo = Math.min(...values), hi = Math.max(...values), span = hi - lo || 1
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * (w - 4) + 2},${h - 3 - ((v - lo) / span) * (h - 6)}`).join(' ')
  return <svg width={w} height={h} aria-hidden><polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /></svg>
}

export function Bar({ pct, color = '#5B5BD6', className }: { pct: number; color?: string; className?: string }) {
  return <div className={cx('h-2 overflow-hidden rounded-full bg-cell', className)}><div className="h-full rounded-full" style={{ width: `${Math.max(0, Math.min(100, pct * 100))}%`, background: color, transition: 'width .4s' }} /></div>
}

// KPI on its own line: name, current value, and a bar for progress from baseline to target.
function KpiLine({ item }: { item: Item }) {
  const k = item.kpi
  if (!k) return <div className="mt-2.5 text-[11px] text-muted">No KPI yet</div>
  const p = progress(k) ?? 0
  return <div className="mt-2.5" title={`${k.name}: ${fmt(kpiNow(k), k.unit)} now, target ${fmt(k.target, k.unit)}`}>
    <div className="flex items-baseline gap-2 text-[11px]"><span className="min-w-0 flex-1 truncate text-muted">{k.name}</span><span className="whitespace-nowrap font-semibold text-ink">{fmt(kpiNow(k), k.unit)}</span></div>
    <div className="mt-1 h-1 rounded-full bg-cell"><div className={cx('h-1 rounded-full', p >= 0.66 ? 'bg-good' : 'bg-accent')} style={{ width: `${Math.round(p * 100)}%` }} /></div>
  </div>
}

// The card used on the board and the team page.
export function ItemCard({ item, dragging, hideArc }: { item: Item; dragging?: boolean; hideArc?: boolean }) {
  const { data } = useApp()
  const lead = data.people.find(p => p.id === leadOf(item.id, data.assignments))
  const g = nextGate(item)
  const checks = g ? gateChecks(g, item, data) : []
  const done = checks.filter(c => c.done).length
  return <div className={cx('rounded-lg border border-line bg-white p-3 text-left shadow-[0_1px_2px_rgba(16,24,40,.04)]', dragging && 'rotate-[-2deg] shadow-xl ring-2 ring-accent/40')}>
    {(!hideArc || item.flags.length > 0) && <div className="mb-2 flex items-center gap-2">{!hideArc && <ArcTag arc={item.story_arc} />}{item.flags.length > 0 && <Pill tone="bad">{item.flags[0]}</Pill>}</div>}
    <a href={`#/i/${item.id}`} className="block text-[13px] font-semibold leading-snug text-ink hover:text-accent">{item.title}</a>
    {g && <div className="mt-2.5">
      <div className="flex justify-between text-[11px] text-muted"><span>{GATE_LABEL[g]} gate</span><span>{done} of {checks.length}</span></div>
      <div className="mt-1 flex gap-1">{checks.map((c, i) => <span key={i} title={c.label} className={cx('h-1 flex-1 rounded-full', c.done ? 'bg-good' : 'bg-cell')} />)}</div>
    </div>}
    <KpiLine item={item} />
    <div className="mt-2.5 flex items-center gap-2">
      <Avatar person={lead} size={22} />
      <span className="truncate text-[11px] text-muted">{lead ? lead.name.split(' ')[0] : 'No owner'}</span>
      <span className="flex-1" />
      <span className="whitespace-nowrap text-[11px] font-medium text-muted">{item.points} pts</span>
    </div>
  </div>
}

export function Modal({ open, onOpenChange, title, children }: { open: boolean; onOpenChange(v: boolean): void; title: string; children: ReactNode }) {
  return <Dialog.Root open={open} onOpenChange={onOpenChange}>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-40 bg-gray-900/30" />
      <Dialog.Content className="fixed left-1/2 top-[8vh] z-50 max-h-[84vh] w-[560px] max-w-[94vw] -translate-x-1/2 overflow-auto rounded-2xl bg-white p-6 shadow-2xl" aria-describedby={undefined}>
        <div className="mb-4 flex items-center"><Dialog.Title className="flex-1 text-lg font-bold">{title}</Dialog.Title>
          <Dialog.Close className="rounded-md p-1 text-muted hover:bg-cell" aria-label="Close"><X size={18} /></Dialog.Close></div>
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="block"><span className="text-xs font-semibold text-gray-700">{label}</span>{hint && <span className="ml-1 text-xs text-muted">{hint}</span>}<div className="mt-1">{children}</div></label>
}
export const inputCls = 'w-full rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20'

export function Toasts() {
  const { toasts, dismiss } = useApp()
  return <div className="fixed bottom-5 right-5 z-50 flex w-[380px] flex-col gap-2" role="status">
    {toasts.map(t => <div key={t.id} className={cx('flex items-start gap-3 rounded-xl px-4 py-3 text-[13px] shadow-lg', t.tone === 'warn' ? 'bg-gray-900 text-white' : 'bg-gray-900 text-white')}>
      <span className={cx('mt-1.5 size-2 shrink-0 rounded-full', t.tone === 'warn' ? 'bg-amber-400' : 'bg-green-400')} />
      <span className="flex-1">{t.text}</span>
      {t.action && <a href={t.action.href} onClick={() => dismiss(t.id)} className="font-semibold text-indigo-300 hover:text-white">{t.action.label}</a>}
    </div>)}
  </div>
}

export function PageHead({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return <header className="mb-5 flex flex-wrap items-center gap-3">
    <div className="min-w-0 flex-1"><h1 className="text-[22px] font-bold tracking-tight">{title}</h1>{sub && <p className="mt-0.5 text-[13px] text-muted">{sub}</p>}</div>
    {children}
  </header>
}

export function Select({ value, onChange, options, className }: { value: string; onChange(v: string): void; options: [string, string][]; className?: string }) {
  return <select value={value} onChange={e => onChange(e.target.value)} className={cx('rounded-lg border border-line bg-white px-3 py-1.5 text-[13px] font-medium outline-none focus:border-accent', className)}>
    {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
  </select>
}
