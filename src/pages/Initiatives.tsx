// Every initiative in one ranked list. Priority score sorts by default.
import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { ARCS, fmt, kpiNow, leadOf, progress, STOP_LABEL, STOPS, wsjf } from '../model'
import { useApp } from '../state'
import type { Item } from '../types'
import { ArcTag, Avatar, Bar, Btn, cx, PageHead, Pill, Select } from '../ui'
import { Intake } from './Intake'

type Sort = 'priority' | 'progress' | 'stop' | 'launch'

export function Initiatives() {
  const { data } = useApp()
  const [sort, setSort] = useState<Sort>('priority')
  const [arc, setArc] = useState('all')
  const [stop, setStop] = useState('open')
  const [intake, setIntake] = useState(false)

  const rows = useMemo(() => {
    const by: Record<Sort, (a: Item, b: Item) => number> = {
      priority: (a, b) => wsjf(b) - wsjf(a),
      progress: (a, b) => (progress(b.kpi) ?? -1) - (progress(a.kpi) ?? -1),
      stop: (a, b) => STOPS.indexOf(a.stop) - STOPS.indexOf(b.stop),
      launch: (a, b) => (a.field_activation ?? '9').localeCompare(b.field_activation ?? '9'),
    }
    return data.items
      .filter(i => arc === 'all' || i.story_arc === arc)
      .filter(i => stop === 'all' || (stop === 'open' ? i.stop !== 'closed' : i.stop === stop))
      .sort(by[sort])
  }, [data.items, sort, arc, stop])

  return <div>
    <PageHead title="Initiatives" sub="Priority score is value, urgency and risk cut, divided by effort.">
      <Select value={stop} onChange={setStop} options={[['open', 'Open'], ['all', 'All stops'], ...STOPS.map(s => [s, STOP_LABEL[s]] as [string, string])]} />
      <Select value={arc} onChange={setArc} options={[['all', 'All story arcs'], ...ARCS.map(a => [a.name, a.name] as [string, string])]} />
      <Select value={sort} onChange={v => setSort(v as Sort)} options={[['priority', 'Sort: priority'], ['progress', 'Sort: progress'], ['stop', 'Sort: stop'], ['launch', 'Sort: launch date']]} />
      <Btn kind="primary" onClick={() => setIntake(true)}><Plus size={15} />New request</Btn>
    </PageHead>
    <div className="overflow-hidden rounded-xl border border-line bg-white">
      <table className="w-full text-[13px]">
        <thead><tr className="border-b border-line text-left text-[11px] font-semibold uppercase tracking-wide text-muted">
          <th className="py-2.5 pl-4">#</th><th>Initiative</th><th>Stop</th><th>Owner</th><th className="text-right">Priority</th><th className="pl-6">KPI</th><th className="w-40">Progress to target</th><th className="pl-4 pr-4">Launch</th></tr></thead>
        <tbody>
          {rows.map((i, n) => {
            const lead = data.people.find(p => p.id === leadOf(i.id, data.assignments)), pr = progress(i.kpi)
            return <tr key={i.id} className={cx('cursor-pointer border-b border-line last:border-0 hover:bg-canvas', i.backlog && 'opacity-60')} onClick={() => (location.hash = `#/i/${i.id}`)}>
              <td className="py-3 pl-4 text-muted">{n + 1}</td>
              <td className="py-3"><a href={`#/i/${i.id}`} className="font-semibold hover:text-accent">{i.title}</a><div className="mt-1 flex items-center gap-2"><span className="text-[11px] text-muted">{i.key}</span><ArcTag arc={i.story_arc} />{i.backlog && <Pill>On hold</Pill>}</div></td>
              <td><Pill tone="accent">{STOP_LABEL[i.stop]}</Pill></td>
              <td><div className="flex items-center gap-2"><Avatar person={lead} size={22} /><span className="text-muted">{lead?.name.split(' ')[0] ?? 'None'}</span></div></td>
              <td className="text-right text-[15px] font-bold">{wsjf(i)}</td>
              <td className="pl-6">{i.kpi ? <><div className="font-medium">{i.kpi.name}</div><div className="text-[11px] text-muted">{fmt(kpiNow(i.kpi), i.kpi.unit)} of {fmt(i.kpi.target, i.kpi.unit)}</div></> : <span className="text-muted">None yet</span>}</td>
              <td>{pr === null ? <span className="text-muted">n/a</span> : <div className="flex items-center gap-2"><Bar pct={pr} className="flex-1" color={pr >= 0.66 ? '#16A34A' : '#5B5BD6'} /><span className="w-9 text-right font-semibold">{Math.round(pr * 100)}%</span></div>}</td>
              <td className="whitespace-nowrap pl-4 pr-4 text-muted">{i.field_activation ? new Date(i.field_activation + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'Not set'}</td>
            </tr>
          })}
        </tbody>
      </table>
      {!rows.length && <p className="p-10 text-center text-sm text-muted">Nothing matches these filters.</p>}
    </div>
    <Intake open={intake} onOpenChange={setIntake} />
  </div>
}
