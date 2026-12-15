// Home: what waits on you, what you wait on, and whether the work is paying off. Leaders and team members see the same parts in a different order.
import { ArrowRight, Bell, Check, Plus } from 'lucide-react'
import { useState } from 'react'
import { daysSince, GATE_LABEL, GATE_Q, impactLine, leaderId, leadOf, load, needs, roleCost, STOP_LABEL, type Need } from '../model'
import { useApp } from '../state'
import type { Ask, Item } from '../types'
import { ArcTag, Avatar, Bar, Btn, Count, day, firstName, fullName, LinkBtn, Panel, PanelLink, Pill, stopTone } from '../ui'
import { Intake } from './Intake'

function Row({ it, detail, tone, children }: { it: Item; detail: string; tone?: 'bad'; children?: React.ReactNode }) {
  return <li className="flex items-center gap-3 rounded-lg border border-line px-3 py-2.5">
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-2"><a href={`#/i/${it.id}`} className="truncate text-[13px] font-semibold hover:text-accent">{it.title}</a><ArcTag arc={it.story_arc} /><Pill tone={stopTone(it.stop)}>{STOP_LABEL[it.stop]}</Pill></div>
      <div className={tone === 'bad' ? 'mt-0.5 text-xs font-medium text-bad' : 'mt-0.5 text-xs text-muted'}>{detail}</div>
    </div>
    <div className="flex shrink-0 gap-1.5">{children}</div>
  </li>
}

// Commit "Not yet": the leader says what is missing, and the owner sees it on their Home.
function NotYet({ it, to }: { it: Item; to: string | null }) {
  const { data, ask, toast } = useApp()
  const [open, setOpen] = useState(false)
  const [why, setWhy] = useState('')
  if (!open) return <Btn onClick={() => setOpen(true)}>Not yet</Btn>
  return <span className="relative"><Btn onClick={() => setOpen(false)}>Not yet</Btn><form className="absolute right-0 top-full z-20 mt-1.5 flex gap-1.5 rounded-xl border border-line bg-white p-2 shadow-lg" onSubmit={e => {
    e.preventDefault(); if (!why.trim()) return
    if (to) ask(it.id, to, 'not_yet', why.trim())
    toast(to ? `${it.title} stays in Scope. ${firstName(data, to)} sees why on their Home.` : `${it.title} stays in Scope.`); setOpen(false); setWhy('')
  }}>
    <input autoFocus className="h-8 w-48 rounded-lg border border-line px-2 text-[13px]" placeholder="What's missing?" value={why} onChange={e => setWhy(e.target.value)} />
    <Btn kind="primary" type="submit">Send</Btn><Btn kind="ghost" type="button" onClick={() => setOpen(false)}>Cancel</Btn>
  </form></span>
}

const Group = ({ label, children }: { label: string; children: React.ReactNode }) =>
  <div className="mb-4 last:mb-0"><div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-faint">{label}</div><ul className="space-y-2">{children}</ul></div>

export function Home() {
  const { data, season, me, save, signOff, toast, ask, closeAsk } = useApp()
  const [intake, setIntake] = useState(false)
  const all = needs(data, season)
  const item = (n: Need) => data.items.find(i => i.id === n.itemId)!
  const meP = data.people.find(p => p.id === me)
  const isLeader = me === leaderId(data)
  const myItems = data.items.filter(i => i.season === season && !i.backlog && data.assignments.some(a => a.item_id === i.id && a.person_id === me))
  const mine = all.filter(n => n.who === me)
  const others = all.filter(n => n.who !== me && (isLeader || myItems.some(i => i.id === n.itemId)))
  const items = data.items.filter(i => i.season === season && !i.backlog)
  const s = data.seasons.find(x => x.id === season)
  const imp = impactLine(items)
  const launchedN = imp.count, building = items.filter(i => i.stop === 'build').length

  const nudge = (n: Need) => {
    const text = n.kind === 'go' ? 'Can you confirm you are good to go?' : n.kind === 'review' ? 'Can we review the result together?' : n.kind === 'decide' ? `It is ready for your ${GATE_LABEL[n.gate!]} decision.` : `Next step: ${n.text.toLowerCase()}.`
    ask(n.itemId, n.who, 'nudge', text)
    const p = data.people.find(x => x.id === n.who)
    toast(p ? `Nudged ${p.name.split(' ')[0]}. It shows on their Home.` : `Nudge logged for ${n.who}. Sponsors have no seat yet, so follow up with them directly.`)
  }
  const nudged = (n: Need) => data.asks.find(a => a.item_id === n.itemId && a.to_id === n.who && a.kind === 'nudge' && a.from_id === me && !a.done_at)
  // Open requests to me. A sign-off request for an item already in my decisions shows on that row instead.
  const askedMe = data.asks.filter(a => a.to_id === me && !a.done_at)
  const signAsk = (it: Item) => askedMe.find(a => a.item_id === it.id && a.kind === 'signoff')
  const askedLine = (it: Item) => { const a = signAsk(it); return a ? ` · ${firstName(data, a.from_id)} asked ${day(a.created_at)}` : '' }
  const decline = (it: Item) => { save({ ...it, backlog: true, flags: [...it.flags, 'Declined'] }); toast(`${it.title} declined. It stays in the backlog.`) }

  const by = (kind: Need['kind'], gate?: string) => mine.filter(n => n.kind === kind && (!gate || n.gate === gate))
  const commit = by('decide', 'commit'), ready = by('decide', 'ready'), late = by('late'), reqs = by('request'), todo = by('todo')
  const onRows = new Set(mine.map(n => n.itemId))
  const asks = askedMe.filter(a => !(a.kind === 'signoff' && onRows.has(a.item_id)))
  const waiting = mine.length + asks.length
  const notYetOn = (it: Item) => data.asks.find(a => a.item_id === it.id && a.kind === 'not_yet' && !a.done_at)
  const askLabel = (a: Ask) => a.kind === 'not_yet' ? `${firstName(data, a.from_id)} said not yet on Commit` : a.kind === 'signoff' ? `${firstName(data, a.from_id)} asks for your sign-off` : `${firstName(data, a.from_id)} nudged you`
  const later = (it: Item) => { const nextS = data.seasons[data.seasons.findIndex(x => x.id === it.season) + 1]
    if (nextS) { save({ ...it, season: nextS.id }); toast(`${it.title} moved to ${nextS.name}. Pick ${nextS.name} under the season in the sidebar to see it.`) } else { save({ ...it, backlog: true }); toast(`${it.title} moved to the backlog.`) } }

  const myLoad = load(me, data, season)
  const pending = items.filter(i => i.stop === 'scope' && data.assignments.some(a => a.item_id === i.id && a.person_id === me))
  const ifAll = myLoad + pending.reduce((s2, i) => s2 + roleCost(data.assignments.find(a => a.item_id === i.id && a.person_id === me)!.role, i.points), 0)

  return <div>
    <header className="mb-5 flex items-start gap-3">
      <div className="flex-1">
        <h1 className="text-[22px] font-bold tracking-tight">{isLeader
          ? waiting ? `${meP?.name.split(' ')[0]}, ${waiting} ${waiting === 1 ? 'thing is' : 'things are'} waiting on you.` : `${meP?.name.split(' ')[0]}, nothing is waiting on you.`
          : `${meP?.name.split(' ')[0]}, here is your work.`}</h1>
        <p className="mt-1 text-[13px] text-muted">{s?.name} · {s?.span} · {launchedN} activated, {building} in Plan &amp; Build</p>
      </div>
      {isLeader && <LinkBtn href="#/board">Open board</LinkBtn>}
      <Btn kind="primary" onClick={() => setIntake(true)}><Plus size={15} />New request</Btn>
    </header>

    <div className="grid grid-cols-[1fr_380px] gap-5">
      <div className="space-y-5">
        {(isLeader || waiting > 0) && <Panel title="Waiting on you" count={waiting}>
          {!waiting && <p className="text-[13px] text-muted">Nothing needs your decision right now.</p>}
          {asks.length > 0 && <Group label="Asked of you">{asks.map(a => { const it = data.items.find(i => i.id === a.item_id); if (!it) return null
            return <Row key={a.id} it={it} detail={`${askLabel(a)}: ${a.text} · ${day(a.created_at)}`}><LinkBtn href={`#/i/${it.id}`}>Open</LinkBtn><Btn kind="ghost" onClick={() => { closeAsk(a.id); toast(`Done. ${firstName(data, a.from_id)} sees it is handled.`) }}><Check size={14} />Done</Btn></Row> })}</Group>}
          {commit.length > 0 && <Group label={`Commit: ${GATE_Q.commit.toLowerCase()}`}>{commit.map(n => { const it = item(n); const lead = leadOf(it.id, data.assignments)
            return <Row key={n.itemId} it={it} detail={`${fullName(data, lead ?? '')} owns it · ${it.points} pts · ${it.sponsor_go ?? ''}${askedLine(it)}`}>
              <Btn kind="primary" onClick={() => signOff(it, 'commit')}><Check size={14} />Approve</Btn><NotYet it={it} to={lead} /></Row> })}</Group>}
          {ready.length > 0 && <Group label={`Ready: ${GATE_Q.ready.toLowerCase()}`}>{ready.map(n => { const it = item(n)
            return <Row key={n.itemId} it={it} detail={`Activates ${day(it.field_activation!)} · all four checks done${askedLine(it)}`}><Btn onClick={() => location.assign(`#/i/${it.id}`)}>Review and sign</Btn></Row> })}</Group>}
          {late.length > 0 && <Group label="Late">{late.map(n => { const it = item(n)
            return <Row key={n.itemId} it={it} tone="bad" detail={`Missed activation ${day(it.field_activation!)} · ${daysSince(it.field_activation!)} days ago`}><Btn onClick={() => location.assign(`#/i/${it.id}`)}>Reschedule</Btn></Row> })}</Group>}
          {reqs.length > 0 && <Group label={`New requests: ${GATE_Q.take.toLowerCase()}`}>{reqs.map(n => { const it = item(n)
            return <Row key={n.itemId} it={it} detail={`${it.sponsor_name ? `Sponsor named: ${it.sponsor_name}` : 'No sponsor named'}${it.requested_by ? ` · from ${it.requested_by}` : ''}`}>
              <Btn kind="primary" onClick={() => signOff(it, 'take')}>Take it</Btn><Btn onClick={() => later(it)}>Not now</Btn><Btn kind="ghost" onClick={() => decline(it)}>Decline</Btn></Row> })}</Group>}
          {todo.length > 0 && <Group label="Your next steps">{todo.map(n => { const it = item(n)
            return <Row key={n.itemId} it={it} detail={`Next: ${n.text.toLowerCase()}. Then ${firstName(data, leaderId(data))} decides ${GATE_LABEL[n.gate!]}.`}><LinkBtn href={`#/i/${it.id}`}>Open</LinkBtn></Row> })}</Group>}
        </Panel>}

        {!isLeader && <Panel title="Your work" count={myItems.length}>
          <ul className="space-y-2">{myItems.map(it => {
            const role = data.assignments.find(a => a.item_id === it.id && a.person_id === me)!.role
            const n = all.find(x => x.itemId === it.id)
            const owner = fullName(data, leadOf(it.id, data.assignments) ?? '')
            const detail = role !== 'lead' ? `${owner} owns it. You help (${roleCost(role, it.points)} ${roleCost(role, it.points) === 1 ? 'pt' : 'pts'}).${n ? ` Waiting on ${n.who === me ? 'you' : firstName(data, n.who)}.` : ''}`
              : it.stop === 'activate' && it.kpi ? `${it.kpi.name}: add this week's number.` : notYetOn(it) ? `${firstName(data, notYetOn(it)!.from_id)} said not yet: ${notYetOn(it)!.text}` : n ? `Waiting on ${n.who === me ? 'you' : firstName(data, n.who)}: ${n.text.replace(/[.?]$/, '').toLowerCase()}.` : 'Nothing waiting.'
            return <Row key={it.id} it={it} detail={detail}><LinkBtn href={`#/i/${it.id}`}>{role === 'lead' && it.stop === 'activate' ? "Add this week's number" : 'Open'}</LinkBtn></Row>
          })}</ul>
        </Panel>}
      </div>

      <div className="space-y-5">
        <Panel title="Waiting on others" count={others.length}>
          {!others.length && <p className="text-[13px] text-muted">Nobody owes you anything right now.</p>}
          <ul className="space-y-3">{others.slice(0, 8).map(n => {
            const p = data.people.find(x => x.id === n.who)
            return <li key={n.itemId + n.kind} className="flex items-center gap-2.5">
              <Avatar person={p ?? { id: 'p0', name: n.who, title: '', capacity: 0, on_leave: false }} size={26} />
              <div className="min-w-0 flex-1"><div className="truncate text-[13px] font-medium">{p?.name ?? n.who} · {n.kind === 'go' ? 'Sponsor go' : n.kind === 'review' ? 'Result review' : n.kind === 'decide' ? `${GATE_LABEL[n.gate!]} decision` : n.kind === 'request' ? 'Take it or not' : n.text}</div>
                <div className="truncate text-xs text-muted">{item(n).title} · {daysSince(n.since)} days</div></div>
              {nudged(n) ? <span className="flex items-center gap-1 px-2 text-xs text-muted"><Check size={13} />Nudged {day(nudged(n)!.created_at)}</span>
                : <Btn kind="ghost" onClick={() => nudge(n)}><Bell size={14} />Nudge</Btn>}
            </li>
          })}</ul>
        </Panel>
        {isLeader ? <Panel title="Is it paying off?" right={<PanelLink href="#/impact">Impact <ArrowRight size={13} className="inline" /></PanelLink>}>
          <p className="text-[15px] font-semibold leading-6">{imp.text}</p>
          <p className="mt-1 text-xs text-muted">Covers {imp.count} initiatives in Activate &amp; Reinforce or Close.</p>
        </Panel> : <Panel title="Your season load">
          <div className="text-[28px] font-bold tracking-tight">{myLoad} of {meP?.capacity} pts</div>
          <Bar pct={myLoad / (meP?.capacity || 1)} className="mt-2" h={8} />
          {pending.length > 0 && <p className="mt-2 text-xs text-muted">{ifAll} of {meP?.capacity} if {pending.map(i => i.title).join(' and ')} {pending.length === 1 ? 'is' : 'are'} committed.</p>}
        </Panel>}
        {isLeader && <Panel title="Your work" count={myItems.length}><ul className="space-y-2">{myItems.map(it => <li key={it.id} className="flex items-center gap-2 text-[13px]">
          <a href={`#/i/${it.id}`} className="flex-1 truncate font-medium hover:text-accent">{it.title}</a><Pill tone={stopTone(it.stop)}>{STOP_LABEL[it.stop]}</Pill></li>)}</ul></Panel>}
        {!isLeader && <Panel title="Stuck?"><p className="text-[13px] text-ink-2">Open any item and use Raise a blocker. It goes to {fullName(data, leaderId(data))}.</p></Panel>}
      </div>
    </div>
    <Intake open={intake} onOpenChange={setIntake} />
    <span className="hidden"><Count n={0} /></span>
  </div>
}
