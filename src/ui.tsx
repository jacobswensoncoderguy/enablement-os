// Shared pieces. Each one matches a component in the Figma file's "EOS · Design system" page.
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { arcStyle, fmt, GATE_LABEL, initials, kpiNow, leadOf, needs, STOP_LABEL, type Need } from './model'
import { useApp } from './state'
import type { Data, Item, Person, Stop } from './types'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

export const STOP_COLOR: Record<Stop, string> = { request: '#9CA3AF', scope: '#2563EB', build: '#5B5BD6', activate: '#16A34A', close: '#374151' }
const AV = ['#5B5BD6', '#0D9488', '#D97706', '#E11D48', '#2563EB', '#7C3AED', '#4338CA']

export function Avatar({ person, size = 24 }: { person?: Person | null; size?: number }) {
  if (!person) return <span title="No owner" className="inline-block shrink-0 rounded-full border-[1.5px] border-line-strong bg-white" style={{ width: size, height: size }} />
  const bg = AV[(Number(person.id.replace(/\D/g, '')) - 1 + AV.length) % AV.length]
  return <span title={person.name} className="inline-grid shrink-0 place-items-center rounded-full font-semibold text-white" style={{ width: size, height: size, background: bg, fontSize: Math.max(9, size * 0.38) }}>{initials(person)}</span>
}

export function ArcTag({ arc, plain }: { arc: string; plain?: boolean }) {
  const a = arcStyle(arc)
  if (plain) return <span className="inline-flex items-center gap-1.5 text-[11px] text-muted"><span className="size-1.5 shrink-0 rounded-full" style={{ background: a.color }} />{arc}</span>
  return <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium" style={{ background: a.soft, color: a.text }}>
    <span className="size-1.5 rounded-full" style={{ background: a.color }} />{arc}</span>
}

type Tone = 'gray' | 'good' | 'bad' | 'gold' | 'accent'
export function Pill({ children, tone = 'gray', className }: { children: ReactNode; tone?: Tone; className?: string }) {
  const t = { gray: 'bg-cell text-ink-2', good: 'bg-good-soft text-good', bad: 'bg-bad-soft text-bad', gold: 'bg-gold-soft text-gold', accent: 'bg-accent-soft text-accent-strong' }[tone]
  return <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold', t, className)}>{children}</span>
}
export const stopTone = (s: Stop): Tone => s === 'request' || s === 'scope' ? 'gray' : s === 'activate' || s === 'close' ? 'good' : 'accent'
export const StopPill = ({ stop }: { stop: Stop }) => <Pill tone={stopTone(stop)}>{STOP_LABEL[stop]}</Pill>

export function Btn({ children, kind = 'default', className, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'default' | 'primary' | 'ghost' }) {
  const k = {
    default: 'border border-line bg-white text-ink shadow-card hover:bg-canvas',
    primary: 'bg-accent text-white shadow-card hover:bg-accent-strong disabled:bg-accent/50',
    ghost: 'text-ink-2 hover:bg-cell',
  }[kind]
  return <button {...p} className={cx('inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-[13px] font-semibold transition-colors disabled:cursor-not-allowed', k, className)}>{children}</button>
}
export const LinkBtn = ({ href, children, kind = 'default' }: { href: string; children: ReactNode; kind?: 'default' | 'primary' }) =>
  <a href={href} className={cx('inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-[13px] font-semibold shadow-card', kind === 'primary' ? 'bg-accent text-white hover:bg-accent-strong' : 'border border-line bg-white hover:bg-canvas')}>{children}</a>

export const Count = ({ n }: { n: number | string }) => <span className="rounded-full bg-cell px-1.5 text-[11px] font-semibold text-ink-2">{n}</span>

export function Panel({ title, count, sub, right, children, className }: { title?: ReactNode; count?: number; sub?: ReactNode; right?: ReactNode; children: ReactNode; className?: string }) {
  return <section className={cx('card p-4', className)}>
    {title && <div className="mb-3"><div className="flex items-center gap-2"><h2 className="whitespace-nowrap text-[15px] font-bold">{title}</h2>{count !== undefined && <Count n={count} />}<span className="flex-1" />{right}</div>{sub && <p className="mt-0.5 text-xs text-muted">{sub}</p>}</div>}
    {children}
  </section>
}
export const PanelLink = ({ href, children }: { href: string; children: ReactNode }) => <a href={href} className="text-[13px] font-medium text-accent hover:text-accent-strong">{children}</a>

export function StatTile({ label, value, note, href }: { label: string; value: ReactNode; note: ReactNode; href?: string }) {
  const body = <><div className="text-[13px] text-muted">{label}</div><div className="mt-1 text-[28px] font-bold leading-8 tracking-tight">{value}</div><div className="mt-1 text-xs text-muted">{note}</div></>
  return href ? <a href={href} className="card block p-4 hover:border-line-strong">{body}</a> : <div className="card p-4">{body}</div>
}

// Segmented control, like the Stops / Story arcs / People switch in the design.
export function Seg<T extends string>({ value, onChange, options }: { value: T; onChange(v: T): void; options: { value: T; label: string; count?: number }[] }) {
  return <div className="inline-flex rounded-lg bg-cell p-0.5" role="tablist">
    {options.map(o => <button key={o.value} role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)}
      className={cx('flex h-7 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium', value === o.value ? 'bg-white text-ink shadow-card' : 'text-muted hover:text-ink')}>
      {o.label}{o.count !== undefined && <span className="text-[11px] text-faint">{o.count}</span>}</button>)}
  </div>
}

export const Diamond = ({ open, tone = 'gold' }: { open?: boolean; tone?: 'gold' | 'good' }) =>
  <span className={cx('inline-block size-[8px] shrink-0 rotate-45 rounded-[1px] border-[1.5px]', open ? 'border-line-strong' : tone === 'good' ? 'border-good bg-good' : 'border-gold bg-gold')} />

// "Dec 10" from an ISO date.
export const day = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
export const firstName = (d: Data, who: string) => d.people.find(p => p.id === who)?.name.split(' ')[0] ?? who
export const fullName = (d: Data, who: string) => d.people.find(p => p.id === who)?.name ?? who

// One line that says what a piece of work is waiting on.
export function waitLine(it: Item, d: Data, n: Need | undefined): { text: string; tone: 'muted' | 'bad' | 'good' } {
  if (it.stop === 'close') return it.kpi ? { text: `Proven: ${fmt(kpiNow(it.kpi), it.kpi.unit)} vs goal ${fmt(it.kpi.target, it.kpi.unit)}`, tone: 'good' } : { text: 'Closed', tone: 'muted' }
  if (!n) return it.stop === 'build' ? { text: it.field_activation ? `Building · activates ${day(it.field_activation)}` : 'Building · no activation date', tone: 'muted' } : { text: '', tone: 'muted' }
  const who = firstName(d, n.who)
  switch (n.kind) {
    case 'request': return { text: `No owner yet · waits on ${who} to take it`, tone: 'muted' }
    case 'late': return { text: `Late: missed ${day(it.field_activation!)}`, tone: 'bad' }
    case 'go': return { text: `Waits on: ${who}, sponsor go`, tone: 'muted' }
    case 'review': return { text: `Waits on: ${who}, result review`, tone: 'muted' }
    case 'decide': return { text: `Waits on: ${who}, ${GATE_LABEL[n.gate!].toLowerCase()}`, tone: 'muted' }
    case 'todo': return { text: `Waits on: ${who}, ${n.text.toLowerCase()}`, tone: 'muted' }
  }
}

// 270-degree gauge, open at the bottom.
export function Dial({ pct, value, unit, color = '#5B5BD6', size = 150 }: { pct: number; value: string; unit?: string; color?: string; size?: number }) {
  const r = 52, c = 2 * Math.PI * r, arc = c * 0.75, fill = arc * Math.max(0, Math.min(1, pct))
  return <div className="relative" style={{ width: size, height: size * 0.86 }}>
    <svg viewBox="0 0 120 104" width={size} height={size * 0.86} role="img" aria-label={`${value} ${unit ?? ''}`}>
      <g transform="rotate(135 60 60)">
        <circle cx="60" cy="60" r={r} fill="none" stroke="#F1F2F4" strokeWidth="8" strokeDasharray={`${arc} ${c}`} strokeLinecap="round" />
        <circle cx="60" cy="60" r={r} fill="none" stroke={color} strokeWidth="8" strokeDasharray={`${fill} ${c}`} strokeLinecap="round" style={{ transition: 'stroke-dasharray .5s' }} />
      </g>
    </svg>
    <div className="absolute inset-x-[14%] top-[36%] text-center">
      <div className="truncate font-bold leading-none tracking-tight" style={{ fontSize: Math.round(size * 0.13) }}>{value}</div>
      {unit && <div className="mt-1 truncate text-[11px] text-muted">{unit}</div>}
    </div>
  </div>
}

export function Spark({ values, color = '#16A34A', w = 96, h = 24, className }: { values: number[]; color?: string; w?: number; h?: number; className?: string }) {
  if (values.length < 2) return <span className="text-xs text-muted">No trend yet</span>
  const lo = Math.min(...values), hi = Math.max(...values), span = hi - lo || 1
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * (w - 4) + 2},${h - 3 - ((v - lo) / span) * (h - 6)}`).join(' ')
  return <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" width="100%" height={h} className={className} style={{ maxWidth: w === 96 ? w : undefined }} aria-hidden>
    <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" /></svg>
}

export function Bar({ pct, color = '#5B5BD6', className, h = 6 }: { pct: number; color?: string; className?: string; h?: number }) {
  return <div className={cx('overflow-hidden rounded-full bg-cell', className)} style={{ height: h }}><div className="h-full rounded-full" style={{ width: `${Math.max(0, Math.min(100, pct * 100))}%`, background: color, transition: 'width .4s' }} /></div>
}

// The card on the board: title, owner and what it waits on.
export function ItemCard({ item, dragging, hideArc }: { item: Item; dragging?: boolean; hideArc?: boolean }) {
  const { data, season } = useApp()
  const lead = data.people.find(p => p.id === leadOf(item.id, data.assignments))
  const w = waitLine(item, data, needs(data, season).find(n => n.itemId === item.id))
  return <div className={cx('card p-3 text-left', dragging && 'rotate-[-2deg] shadow-xl ring-2 ring-accent/40')}>
    <a href={`#/i/${item.id}`} className="block text-[13px] font-semibold leading-[18px] text-ink hover:text-accent">{item.title}</a>
    {!hideArc && <div className="mt-1.5"><ArcTag arc={item.story_arc} plain /></div>}
    <div className="mt-2 flex items-start gap-2">
      {item.stop !== 'request' && <Avatar person={lead} size={20} />}
      <span className={cx('text-[12px] leading-[18px]', w.tone === 'bad' ? 'font-medium text-bad' : w.tone === 'good' ? 'font-medium text-good' : 'text-muted')}>{w.text}</span>
    </div>
  </div>
}

export function Modal({ open, onOpenChange, title, sub, children, width = 600 }: { open: boolean; onOpenChange(v: boolean): void; title: string; sub?: string; children: ReactNode; width?: number }) {
  return <Dialog.Root open={open} onOpenChange={onOpenChange}>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/45" />
      <Dialog.Content className="fixed left-1/2 top-[8vh] z-50 max-h-[86vh] max-w-[94vw] -translate-x-1/2 overflow-auto rounded-2xl bg-white p-6 shadow-2xl" style={{ width }} aria-describedby={undefined}>
        <div className="mb-4 flex items-start"><div className="flex-1"><Dialog.Title className="text-[22px] font-bold tracking-tight">{title}</Dialog.Title>{sub && <p className="mt-0.5 text-[13px] text-muted">{sub}</p>}</div>
          <Dialog.Close className="rounded-md p-1 text-muted hover:bg-cell" aria-label="Close"><X size={18} /></Dialog.Close></div>
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="block"><span className="text-[13px] font-semibold text-ink-2">{label}</span>{hint && <span className="ml-1 text-xs text-muted">{hint}</span>}<div className="mt-1.5">{children}</div></label>
}
export const inputCls = 'w-full rounded-lg border border-line bg-white px-3 py-2 text-[13px] outline-none placeholder:text-faint focus:border-accent focus:ring-2 focus:ring-accent/20'

export function Toasts() {
  const { toasts, dismiss } = useApp()
  return <div className="fixed bottom-5 right-5 z-50 flex w-[380px] flex-col gap-2" role="status">
    {toasts.map(t => <div key={t.id} className="flex items-start gap-3 rounded-xl bg-ink px-4 py-3 text-[13px] text-white shadow-lg">
      <span className={cx('mt-1.5 size-2 shrink-0 rounded-full', t.tone === 'warn' ? 'bg-amber-400' : 'bg-green-400')} />
      <span className="flex-1">{t.text}</span>
      {t.action && <a href={t.action.href} onClick={() => dismiss(t.id)} className="font-semibold text-indigo-300 hover:text-white">{t.action.label}</a>}
    </div>)}
  </div>
}

export function PageHead({ title, sub, children }: { title: ReactNode; sub?: ReactNode; children?: ReactNode }) {
  return <header className="mb-5 flex items-start gap-3">
    <div className="min-w-0 flex-1"><h1 className="text-[22px] font-bold leading-7 tracking-tight">{title}</h1>{sub && <p className="mt-1 text-[13px] text-muted">{sub}</p>}</div>
    <div className="flex items-center gap-2 pt-0.5">{children}</div>
  </header>
}

export function Select({ value, onChange, options, className, label }: { value: string; onChange(v: string): void; options: [string, string][]; className?: string; label?: string }) {
  return <select aria-label={label} value={value} onChange={e => onChange(e.target.value)} className={cx('h-8 rounded-lg border border-line bg-white px-2.5 text-[13px] font-medium shadow-card outline-none focus:border-accent', className)}>
    {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
  </select>
}
