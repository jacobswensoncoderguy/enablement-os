// ROI and impact: KPI dials, leading-versus-lagging trend, return on effort and the initiatives behind them.
import { useMemo, useState } from 'react'
import { CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ARCS, arcStyle, fmt, impactLine, kpiNow, launched, money, progress, rollups, STOP_LABEL, type Rollup } from '../model'
import { useApp } from '../state'
import { ArcTag, Bar, Dial, PageHead, Panel, Pill, Select, Spark, stopTone } from '../ui'
const tick = (v: number) => String(Math.round(v * 10) / 10)

function Delta({ r }: { r: Rollup }) {
  const d = Math.round((r.now - r.baseline) * 10) / 10
  const good = r.better === 'up' ? d > 0 : d < 0
  if (!d) return <span className="text-xs text-muted">No change from baseline</span>
  const word = r.unit === 'days' ? (d < 0 ? 'faster' : 'slower') : d > 0 ? 'up' : 'down'
  const amt = r.unit === '%' ? `${Math.abs(d)} pts` : fmt(Math.abs(d), r.unit)
  return <span className={good ? 'text-xs font-semibold text-good' : 'text-xs font-semibold text-bad'}>{good ? '▲' : '▼'} {amt} {word} since baseline</span>
}

export function Impact() {
  const { data, season } = useApp()
  const [arc, setArc] = useState('all')
  const all = useMemo(() => data.items.filter(i => i.season === season && !i.backlog && (arc === 'all' || i.story_arc === arc)), [data.items, season, arc])
  const items = useMemo(() => launched(all), [all])
  const imp = impactLine(all)
  const rs = useMemo(() => rollups(items).filter(r => r.series.length), [items])
  const leading = rs.filter(r => r.kind === 'leading'), lagging = rs.filter(r => r.kind === 'lagging')
  const [lead, setLead] = useState(''), [lag, setLag] = useState('')
  const L = leading.find(r => r.name === lead) ?? leading[0], G = lagging.find(r => r.name === lag) ?? lagging[0]

  const weeks = Math.max(L?.series.length ?? 0, G?.series.length ?? 0)
  const trend = Array.from({ length: weeks }, (_, w) => ({
    w: `W${w + 1}`,
    lead: L?.series[L.series.length - weeks + w],
    lag: G?.series[G.series.length - weeks + w],
  }))

  const pipe = items.reduce((s, i) => s + (i.revenue_number ?? 0), 0)
  const pts = items.reduce((s, i) => s + i.points, 0)
  const byArc = ARCS.map(a => ({ ...a, pipe: items.filter(i => i.story_arc === a.name).reduce((s, i) => s + (i.revenue_number ?? 0), 0) })).filter(a => a.pipe > 0).sort((a, b) => b.pipe - a.pipe)
  const top = Math.max(1, ...byArc.map(a => a.pipe))
  const ranked = items.filter(i => i.kpi && progress(i.kpi) !== null).sort((a, b) => progress(b.kpi)! - progress(a.kpi)!)

  return <div>
    <PageHead title="Impact" sub="Is the work paying off? Results count from Activate & Reinforce onward. Every number comes from the initiative pages.">
      <Select value={arc} onChange={setArc} options={[['all', 'All story arcs'], ...ARCS.map(a => [a.name, a.name] as [string, string])]} />
    </PageHead>

    <Panel className="mb-5" title="Is it paying off?">
      <p className="text-[20px] font-bold leading-7 tracking-tight">{imp.text}</p>
      <p className="mt-1 text-[13px] text-muted">From {imp.count} initiatives in Activate &amp; Reinforce or Close. An early sign is a number the team can move in weeks, like certification rate. A business result is a number like win rate that follows it.</p>
      {imp.notMoving.length > 0 && <div className="mt-3 rounded-lg bg-gold-soft px-3 py-2 text-[13px]"><b>Not moving yet:</b> {imp.notMoving.map(i => <a key={i.id} href={`#/i/${i.id}`} className="ml-1 font-semibold underline">{i.title} ({Math.round((progress(i.kpi) ?? 0) * 100)}% to goal)</a>)}. Open it to see the weekly readings.</div>}
    </Panel>

    <div className="grid grid-cols-4 gap-4">
      {rs.slice(0, 8).map(r => <div key={r.name} className="rounded-xl border border-line bg-white p-4">
        <div className="flex items-center gap-2"><span className="flex-1 text-[13px] font-semibold">{r.name}</span><Pill tone={r.kind === 'leading' ? 'good' : 'accent'}>{r.kind === 'leading' ? 'Early sign' : 'Business result'}</Pill></div>
        <div className="mt-1 flex justify-center"><Dial pct={r.progress} value={fmt(r.now, r.unit).replace(' days', '')} unit={r.unit === 'days' ? `days, target ${r.target}` : `target ${fmt(r.target, r.unit)}`} color={r.kind === 'leading' ? '#16A34A' : '#4338CA'} /></div>
        <div className="flex items-center justify-between"><Delta r={r} /><span className="text-[11px] text-muted">{r.count} initiative{r.count > 1 ? 's' : ''}</span></div>
      </div>)}
      {!rs.length && <p className="col-span-4 py-10 text-center text-sm text-muted">Nothing has reached Activate & Reinforce in this view yet, so there are no results to show.</p>}
    </div>

    <div className="mt-5 grid grid-cols-[minmax(0,1fr)_400px] gap-5">
      <Panel title="Early signs move first, business results follow" sub="Weekly averages across the initiatives that track each KPI."
        right={<div className="flex gap-2">
          <Select value={L?.name ?? ''} onChange={setLead} options={leading.map(r => [r.name, r.name])} />
          <Select value={G?.name ?? ''} onChange={setLag} options={lagging.map(r => [r.name, r.name])} />
        </div>}>
        <div className="h-64"><ResponsiveContainer>
          <LineChart data={trend} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
            <CartesianGrid stroke="#EEF0F3" vertical={false} />
            <XAxis dataKey="w" tick={{ fontSize: 11, fill: '#9CA3AF' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
            <YAxis yAxisId="l" tick={{ fontSize: 11, fill: '#16A34A' }} tickLine={false} axisLine={false} domain={['auto', 'auto']} tickFormatter={tick} />
            <YAxis yAxisId="r" orientation="right" tick={{ fontSize: 11, fill: '#4338CA' }} tickLine={false} axisLine={false} domain={['auto', 'auto']} tickFormatter={tick} />
            <Tooltip />
            <Legend iconType="plainline" wrapperStyle={{ fontSize: 12 }} />
            {G && <ReferenceLine yAxisId="r" y={G.target} ifOverflow="extendDomain" stroke="#4338CA" strokeOpacity={0.5} strokeDasharray="5 4" />}
            {L && <Line yAxisId="l" dataKey="lead" name={`${L.name} (${L.unit})`} stroke="#16A34A" strokeWidth={2.5} dot={false} isAnimationActive={false} connectNulls />}
            {G && <Line yAxisId="r" dataKey="lag" name={`${G.name} (${G.unit}), dashed line is target`} stroke="#4338CA" strokeWidth={2.5} dot={false} isAnimationActive={false} connectNulls />}
          </LineChart></ResponsiveContainer></div>
      </Panel>

      <Panel title="Pipeline it touched" sub="Influenced pipeline entered by each owner on their initiative page. Not checked against the CRM.">
        <div className="flex items-baseline gap-2"><span className="text-[34px] font-bold tracking-tight">{money(pipe)}</span><span className="text-[13px] text-muted">influenced pipeline</span></div>
        <div className="mb-4 text-xs font-semibold text-good">For {pts} points of team effort · {pts ? money(Math.round(pipe / pts)) : '$0'} per point</div>
        <div className="space-y-3">{byArc.map(a => <div key={a.name}>
          <div className="mb-1 flex justify-between text-xs"><span className="font-medium">{a.name}</span><span className="font-semibold">{money(a.pipe)}</span></div>
          <Bar pct={a.pipe / top} color={arcStyle(a.name).color} />
        </div>)}</div>
      </Panel>
    </div>

    <Panel className="mt-5" title="Each launched initiative" sub="Progress from its baseline toward its goal.">
      <table className="w-full text-[13px]">
        <thead><tr className="text-left text-[11px] font-semibold uppercase tracking-wide text-muted"><th className="pb-2">Initiative</th><th>KPI</th><th>Baseline to now</th><th>Trend</th><th className="w-52">Progress to target</th><th>Stop</th></tr></thead>
        <tbody>{ranked.map(i => {
          const k = i.kpi!, p = progress(k)!
          return <tr key={i.id} className="border-t border-line">
            <td className="py-2.5"><a href={`#/i/${i.id}`} className="font-semibold hover:text-accent">{i.title}</a><div className="mt-0.5"><ArcTag arc={i.story_arc} /></div></td>
            <td>{k.name}</td>
            <td className="font-medium">{fmt(k.baseline, k.unit)} → {fmt(kpiNow(k), k.unit)}</td>
            <td><Spark values={k.history} color={p >= 0.5 ? '#16A34A' : '#9CA3AF'} /></td>
            <td><div className="flex items-center gap-2"><Bar pct={p} className="flex-1" color={p >= 0.66 ? '#16A34A' : '#5B5BD6'} /><span className="w-9 text-right font-bold">{Math.round(p * 100)}%</span></div></td>
            <td><Pill tone={stopTone(i.stop)}>{STOP_LABEL[i.stop]}</Pill></td>
          </tr>
        })}</tbody>
      </table>
    </Panel>
  </div>
}
