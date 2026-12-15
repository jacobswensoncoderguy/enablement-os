// Kanban: one column per stop. Drag a card to move it; a gate stops moves that aren't ready.
// The switch groups the columns into lanes by story arc or by owner, and dropping into a lane changes that too.
import { DndContext, DragOverlay, KeyboardSensor, PointerSensor, closestCorners, useDroppable, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ChevronDown, ChevronRight, Link2, Plus, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { ARCS, arcStyle, GATE_AFTER, GATE_Q, leadOf, STOP_LABEL, STOPS } from '../model'
import { useApp } from '../state'
import type { Item, Stop } from '../types'
import { Avatar, Btn, Count, cx, Diamond, ItemCard, PageHead, Seg, Select } from '../ui'
import { Intake } from './Intake'

type View = 'stops' | 'arcs' | 'people'
const NONE = '__none'
const cellId = (stop: Stop, lane: string) => `cell|${stop}|${lane}`

function Card({ item, hideArc }: { item: Item; hideArc?: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id })
  return <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} {...attributes} {...listeners}
    className={cx('cursor-grab touch-none active:cursor-grabbing', isDragging && 'opacity-30')} data-testid={`card-${item.id}`}>
    <ItemCard item={item} hideArc={hideArc} />
  </div>
}

function Cell({ stop, lane, items, hideArc, footer }: { stop: Stop; lane: string; items: Item[]; hideArc?: boolean; footer?: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: cellId(stop, lane) })
  const gate = GATE_AFTER[stop]
  return <div ref={setNodeRef} data-cell={`${stop}|${lane}`} className={cx('min-h-20 space-y-2 rounded-lg transition-colors', isOver && 'bg-accent-soft outline-2 outline-dashed outline-accent/50')}>
    <SortableContext items={items.map(i => i.id)} strategy={verticalListSortingStrategy}>
      {items.map(i => <Card key={i.id} item={i} hideArc={hideArc} />)}
    </SortableContext>
    {footer && gate && <div className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-line-strong py-2 text-[11px] text-muted"><Diamond open />To move on: {GATE_Q[gate]}</div>}
  </div>
}

export function Board() {
  const { data, season, save, moveTo, setLead, toast } = useApp()
  const [view, setView] = useState<View>('stops')
  const [who, setWho] = useState('all')
  const [arcF, setArcF] = useState('all')
  const [q, setQ] = useState('')
  const [shut, setShut] = useState<string[]>([])
  const [active, setActive] = useState<Item | null>(null)
  const [intake, setIntake] = useState(false)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))

  const items = useMemo(() => data.items
    .filter(i => i.season === season && !i.backlog)
    .filter(i => who === 'all' || data.assignments.some(a => a.item_id === i.id && a.person_id === who))
    .filter(i => arcF === 'all' || i.story_arc === arcF)
    .filter(i => !q || `${i.title} ${i.key}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => a.rank - b.rank), [data, season, who, arcF, q])

  const laneOf = (i: Item) => view === 'arcs' ? i.story_arc : view === 'people' ? leadOf(i.id, data.assignments) ?? NONE : ''
  const lanes: { key: string; label: string; dot?: string; personId?: string }[] = view === 'stops' ? [{ key: '', label: '' }]
    : view === 'arcs' ? ARCS.map(a => ({ key: a.name, label: a.name, dot: a.color })).filter(l => items.some(i => i.story_arc === l.key))
      : [...data.people.map(p => ({ key: p.id, label: p.name, personId: p.id })), { key: NONE, label: 'No owner' }].filter(l => items.some(i => laneOf(i) === l.key))

  function where(id: string): { stop: Stop; lane: string; before?: Item } | null {
    if (id.startsWith('cell|')) { const [, stop, lane] = id.split('|'); return { stop: stop as Stop, lane } }
    const it = data.items.find(i => i.id === id)
    return it ? { stop: it.stop, lane: laneOf(it), before: it } : null
  }

  function onEnd(e: DragEndEvent) {
    setActive(null)
    const it = data.items.find(i => i.id === e.active.id)
    const to = e.over && where(String(e.over.id))
    if (!it || !to || to.before?.id === it.id) return
    const cell = items.filter(i => i.stop === to.stop && laneOf(i) === to.lane && i.id !== it.id)
    const rank = to.before ? to.before.rank - 0.5 : (cell.length ? Math.max(...cell.map(i => i.rank)) + 1 : 0)
    const patch: Partial<Item> = view === 'arcs' ? { story_arc: to.lane, rank } : { rank }
    const ok = to.stop !== it.stop ? moveTo(it, to.stop, patch) : (save({ ...it, ...patch }), true)
    if (ok && view === 'people' && to.lane !== laneOf(it)) {
      const p = data.people.find(x => x.id === to.lane)
      setLead(it.id, p?.id ?? null)
      toast(p ? `${p.name} now leads ${it.title}.` : `${it.title} has no owner now.`)
    }
  }

  async function share() {
    try { await navigator.clipboard.writeText(location.href); toast('Link to this board copied.') } catch { toast('Copy the address bar to share this board.', 'warn') }
  }

  return <div>
    <PageHead title="Board" sub="Drag a card one stop to the right to sign that gate. Only the named approver can sign.">
      <Btn onClick={share}><Link2 size={15} />Share view</Btn>
      <Btn kind="primary" onClick={() => setIntake(true)}><Plus size={15} />New request</Btn>
    </PageHead>

    <div className="mb-4 flex items-center gap-2">
      <Seg<View> value={view} onChange={setView} options={[{ value: 'stops', label: 'Stops' }, { value: 'arcs', label: 'Story arcs' }, { value: 'people', label: 'People' }]} />
      <span className="w-10" />
      <Select label="Story arc" value={arcF} onChange={setArcF} options={[['all', 'All arcs'], ...ARCS.map(a => [a.name, a.name] as [string, string])]} />
      <Select label="Person" value={who} onChange={setWho} options={[['all', 'Everyone'], ...data.people.map(p => [p.id, p.name] as [string, string])]} />
      <label className="relative"><Search size={14} className="absolute left-2.5 top-2.5 text-faint" />
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Find a card" aria-label="Find a card" className="h-8 w-40 rounded-lg border border-line bg-white pl-8 pr-2 text-[13px] shadow-card outline-none focus:border-accent" /></label>
      <span className="flex-1" />
    </div>

    <DndContext sensors={sensors} collisionDetection={closestCorners}
      onDragStart={e => setActive(data.items.find(i => i.id === e.active.id) ?? null)} onDragCancel={() => setActive(null)} onDragEnd={onEnd}>
      <div className="overflow-x-auto pb-4">
        <div className="min-w-[1100px]">
          <div className={cx('grid grid-cols-5 gap-4', view !== 'stops' && 'sticky top-0 z-10 bg-canvas pb-2')}>
            {STOPS.map(s => <div key={s} className={cx('bg-cell px-3 pt-3', view === 'stops' ? 'rounded-t-xl pb-2' : 'rounded-xl pb-3')}>
              <div className="flex items-center gap-2"><span className="text-[13px] font-bold">{STOP_LABEL[s]}</span><span className="text-[11px] text-muted">{items.filter(i => i.stop === s).length}</span><span className="flex-1" />
                {s === 'request' && <button onClick={() => setIntake(true)} className="rounded p-0.5 text-faint hover:bg-white hover:text-ink" aria-label="New request"><Plus size={15} /></button>}</div>
            </div>)}
          </div>
          {view === 'stops'
            ? <div className="grid grid-cols-5 gap-4">{STOPS.map(s => <div key={s} className="min-h-[60vh] rounded-b-xl bg-cell px-2 pb-2">
              <Cell stop={s} lane="" items={items.filter(i => i.stop === s)} footer /></div>)}</div>
            : lanes.map(l => {
              const mine = items.filter(i => laneOf(i) === l.key), closed = shut.includes(l.key)
              const person = data.people.find(p => p.id === l.personId)
              return <section key={l.key} className="mt-3">
                <button onClick={() => setShut(s => closed ? s.filter(x => x !== l.key) : [...s, l.key])} className="mb-2 flex items-center gap-2 text-[13px] font-semibold">
                  {closed ? <ChevronRight size={15} /> : <ChevronDown size={15} />}
                  {l.dot ? <span className="size-2.5 rounded-full" style={{ background: l.dot || arcStyle(l.key).color }} /> : <Avatar person={person} size={20} />}{l.label}
                  <Count n={mine.length} /><span className="font-normal text-muted">{mine.reduce((s, i) => s + i.points, 0)} pts</span>
                </button>
                {!closed && <div className="grid grid-cols-5 gap-4">{STOPS.map(s => <div key={s} className="rounded-xl bg-cell/60 p-2">
                  <Cell stop={s} lane={l.key} items={mine.filter(i => i.stop === s)} hideArc={view === 'arcs'} /></div>)}</div>}
              </section>
            })}
          {!items.length && <p className="mt-10 text-center text-sm text-muted">Nothing matches these filters.</p>}
        </div>
      </div>
      <DragOverlay>{active && <div className="w-[200px]"><ItemCard item={active} dragging /></div>}</DragOverlay>
    </DndContext>
    <Intake open={intake} onOpenChange={setIntake} />
  </div>
}
