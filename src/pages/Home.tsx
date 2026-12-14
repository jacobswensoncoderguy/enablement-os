// Home: what needs a decision, your own work, where the season stands, and whether it is moving the numbers.
import { AlertTriangle, ArrowRight, CircleCheck, Clock, Users } from 'lucide-react'
import { useState } from 'react'
import { fmt, gateChecks, GATE_LABEL, leadOf, load, needs, nextGate, progress, rollups, STOP_LABEL, STOPS, daysSince } from '../model'
import { useApp } from '../state'
import { ArcTag, Dial, PageHead, Panel, Pill } from '../ui'

export function Home() {
  const { data, season, me } = useApp()
  const s = data.seasons.find(x => x.id === season)
  const items = data.items.filter(i => i.season === season && !i.backlog)
  const inFlight = items.filter(i => ['size', 'plan', 'build', 'live'].includes(i.stop))
  const ns = needs(data, season)
  const [showAll, setShowAll] = useState(false)
  const used = data.people.reduce((a, p) => a + load(p.id, data, season), 0), cap = data.people.reduce((a, p) => a + p.capacity, 0)
  const prs = items.map(i => progress(i.kpi)).filter((p): p is number => p !== null)
  const avgPr = prs.length ? prs.reduce((a, b) => a + b, 0) / prs.length : 0
  const mine = items.filter(i => leadOf(i.id, data.assignments) === me && i.stop !== 'closed')
  const meP = data.people.find(p => p.id === me)
  const rs = rollups(items).slice(0, 4)
  const recent = [...items].sort((a, b) => b.stop_entered_at.localeCompare(a.stop_entered_at)).slice(0, 5)

  const tiles = [
    { label: 'In flight', value: inFlight.length, sub: `${items.filter(i => i.stop === 'ask').length} new asks waiting`, href: '#/board' },
    { label: 'Waiting on a sign-off', value: ns.filter(n => n.kind === 'signoff').length, sub: 'Last check left at a gate', href: '#needs' },
    { label: 'Team capacity used', value: `${Math.round((used / cap) * 100)}%`, sub: `${used} of ${cap} points`, href: '#/team' },
    { label: 'Progress to target', value: `${Math.round(avgPr * 100)}%`, sub: `Average across ${prs.length} KPIs`, href: '#/impact' },
  ]

  return <div>
    <PageHead title={`${s?.name ?? ''} · ${s?.span ?? ''}`} sub={s ? `Theme: ${s.theme.join(', ')}. Outcomes: ${s.outcomes.join('; ')}.` : ''} />

    <div className="grid grid-cols-4 gap-4">
      {tiles.map(t => <a key={t.label} href={t.href} className="group rounded-xl border border-line bg-white p-4 hover:border-accent/50">
        <div className="text-xs font-semibold text-muted">{t.label}</div>
        <div className="mt-1 text-[28px] font-bold tracking-tight">{t.value}</div>
        <div className="flex items-center justify-between text-xs text-muted">{t.sub}<ArrowRight size={14} className="opacity-0 transition-opacity group-hover:opacity-100" /></div>
      </a>)}
    </div>

    <section id="needs" className="mt-5 rounded-xl border border-amber-200 bg-gold-soft p-4">
      <div className="mb-2 flex items-center gap-2 text-[13px] font-bold text-amber-900"><AlertTriangle size={15} />Needs a decision · {ns.length}</div>
      {ns.length ? <div className="flex flex-wrap gap-2">{(showAll ? ns : ns.slice(0, 6)).map((n, k) => <a key={k} href={n.itemId ? `#/i/${n.itemId}` : '#/team'} className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-1.5 text-[13px] font-medium shadow-sm hover:text-accent">
        {n.kind === 'signoff' ? <CircleCheck size={14} className="text-gold" /> : n.kind === 'late' ? <Clock size={14} className="text-bad" /> : <Users size={14} className="text-bad" />}{n.text}</a>)}
        {ns.length > 6 && <button onClick={() => setShowAll(v => !v)} className="rounded-lg px-3 py-1.5 text-[13px] font-semibold text-amber-900 hover:bg-white/60">{showAll ? 'Show fewer' : `Show all ${ns.length}`}</button>}</div>
        : <p className="text-[13px] text-amber-900">Nothing waiting on a decision.</p>}
    </section>

    <div className="mt-5 grid grid-cols-[minmax(0,1fr)_380px] gap-5">
      <div className="space-y-5">
        <Panel title={`Your work${meP ? `, ${meP.name.split(' ')[0]}` : ''}`} sub="Initiatives you own and the next step on each." right={<a href="#/team" className="text-xs font-semibold text-accent">Team view</a>}>
          {mine.length ? <ul className="divide-y divide-line">{mine.map(i => {
            const g = nextGate(i), open = g ? gateChecks(g, i, data).filter(c => !c.done) : []
            return <li key={i.id}><a href={`#/i/${i.id}`} className="flex items-center gap-3 py-2.5 hover:text-accent">
              <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-semibold">{i.title}</span><span className="text-xs text-muted">{open.length ? `Next: ${open[0].label.toLowerCase()} (${GATE_LABEL[g!]} gate)` : g ? `Ready to pass the ${GATE_LABEL[g]} gate` : 'Done'}</span></span>
              <ArcTag arc={i.story_arc} /><Pill tone="accent">{STOP_LABEL[i.stop]}</Pill></a></li>
          })}</ul> : <p className="text-[13px] text-muted">You don't own anything this season. Pick who you are at the bottom of the sidebar.</p>}
        </Panel>

        <Panel title="Where work sits" sub="Count and effort at each stop. Open the board to move work." right={<a href="#/board" className="text-xs font-semibold text-accent">Open board</a>}>
          <div className="grid grid-cols-6 gap-2">{STOPS.map(st => {
            const at = items.filter(i => i.stop === st)
            return <a key={st} href="#/board" className="rounded-lg bg-canvas p-3 hover:bg-accent-soft">
              <div className="text-xs font-semibold text-muted">{STOP_LABEL[st]}</div>
              <div className="text-2xl font-bold">{at.length}</div>
              <div className="text-[11px] text-muted">{at.reduce((a, i) => a + i.points, 0)} pts</div>
            </a>
          })}</div>
        </Panel>
      </div>

      <div className="space-y-5">
        <Panel title="Impact snapshot" right={<a href="#/impact" className="text-xs font-semibold text-accent">Open Impact</a>}>
          <div className="grid grid-cols-2 gap-x-2 gap-y-3">{rs.map(r => <a key={r.name} href="#/impact" className="flex flex-col items-center text-center">
            <Dial size={120} pct={r.progress} value={fmt(r.now, r.unit).replace(' days', 'd')} color={r.kind === 'leading' ? '#16A34A' : '#4338CA'} />
            <span className="-mt-1 text-xs font-semibold">{r.name}</span><span className="text-[11px] text-muted">target {fmt(r.target, r.unit)}</span></a>)}</div>
        </Panel>
        <Panel title="Recently moved">
          <ul className="space-y-2.5">{recent.map(i => <li key={i.id} className="flex items-center gap-2 text-[13px]">
            <a href={`#/i/${i.id}`} className="min-w-0 flex-1 truncate font-medium hover:text-accent">{i.title}</a>
            <Pill>{STOP_LABEL[i.stop]}</Pill><span className="w-14 text-right text-[11px] text-muted">{(d => d <= 0 ? 'today' : `${d}d ago`)(daysSince(i.stop_entered_at))}</span></li>)}</ul>
        </Panel>
      </div>
    </div>
  </div>
}
