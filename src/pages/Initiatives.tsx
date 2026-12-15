// Two lists. "What we take next" ranks scoped work by value over effort; requests sit below it, unranked until scoped.
// "In progress" puts late work first, then work waiting on someone, then the rest.
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { leadOf, needs, STOP_LABEL, STOPS, wsjf } from '../model'
import { useApp } from '../state'
import type { Item } from '../types'
import { ArcTag, Avatar, Btn, cx, PageHead, Panel, Pill, stopTone, waitLine } from '../ui'
import { Intake } from './Intake'

export function Initiatives() {
  const { data, season } = useApp()
  const [intake, setIntake] = useState(false)
  const all = needs(data, season)
  const items = data.items.filter(i => i.season === season && !i.backlog)
  const scope = items.filter(i => i.stop === 'scope').sort((a, b) => wsjf(b) - wsjf(a))
  const reqs = items.filter(i => i.stop === 'request')
  const order = (i: Item) => { const n = all.find(x => x.itemId === i.id); return n?.kind === 'late' ? 0 : n ? 1 : i.stop === 'build' ? 2 : 3 }
  const moving = items.filter(i => i.stop === 'build' || i.stop === 'activate').sort((a, b) => order(a) - order(b) || STOPS.indexOf(a.stop) - STOPS.indexOf(b.stop))
  const closed = items.filter(i => i.stop === 'close')

  const Line = ({ i, rank }: { i: Item; rank?: number }) => {
    const lead = data.people.find(p => p.id === leadOf(i.id, data.assignments)), w = waitLine(i, data, all.find(x => x.itemId === i.id))
    return <li className="flex cursor-pointer items-center gap-3 border-b border-line py-3 last:border-0 hover:bg-canvas" onClick={() => (location.hash = `#/i/${i.id}`)}>
      <span className="w-6 text-right text-[13px] text-muted">{rank ?? ''}</span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2"><a href={`#/i/${i.id}`} className="truncate text-[13px] font-semibold hover:text-accent">{i.title}</a><ArcTag arc={i.story_arc} /></div>
        <div className={cx('mt-0.5 text-xs', w.tone === 'bad' ? 'font-medium text-bad' : w.tone === 'good' ? 'text-good' : 'text-muted')}>{w.text}</div>
      </div>
      <Pill tone={stopTone(i.stop)}>{STOP_LABEL[i.stop]}</Pill>
      <div className="flex w-28 items-center gap-2"><Avatar person={lead} size={22} /><span className="truncate text-xs text-muted">{lead?.name.split(' ')[0] ?? 'No owner'}</span></div>
      <div className="w-36 text-right text-xs">{i.stop === 'request' ? <span className="text-muted">Not scoped yet</span>
        : <><span className="text-[15px] font-bold">{wsjf(i)}</span><span className="text-muted"> value ÷ effort</span></>}</div>
    </li>
  }

  return <div>
    <PageHead title="Initiatives" sub="Value ÷ effort is value, urgency and risk cut, added up, then divided by effort points. Requests get a score once someone scopes them.">
      <Btn kind="primary" onClick={() => setIntake(true)}><Plus size={15} />New request</Btn>
    </PageHead>
    <div className="space-y-5">
      <Panel title="What we take next" count={scope.length + reqs.length} sub="Scoped work ranked by value ÷ effort. Commit the top ones while the team has room.">
        <ul>{scope.map((i, n) => <Line key={i.id} i={i} rank={n + 1} />)}</ul>
        {reqs.length > 0 && <><div className="mt-4 mb-1 text-[11px] font-semibold uppercase tracking-wide text-faint">New requests, not ranked yet</div><ul>{reqs.map(i => <Line key={i.id} i={i} />)}</ul></>}
      </Panel>
      <Panel title="In progress" count={moving.length} sub="Late first, then work waiting on someone.">
        <ul>{moving.map(i => <Line key={i.id} i={i} />)}</ul>
      </Panel>
      {closed.length > 0 && <Panel title="Closed" count={closed.length}><ul>{closed.map(i => <Line key={i.id} i={i} />)}</ul></Panel>}
    </div>
    <Intake open={intake} onOpenChange={setIntake} />
  </div>
}
