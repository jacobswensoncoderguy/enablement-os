// Kanban: stops across, story arcs down. Drag a card to move it; gates stop moves that aren't ready.
import { DndContext, DragOverlay, KeyboardSensor, PointerSensor, closestCorners, useDroppable, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ChevronDown, ChevronRight, Diamond, Plus, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { ARCS, arcStyle, GATE_AFTER, GATE_LABEL, STOP_HINT, STOP_LABEL, STOPS } from '../model'
import { useApp } from '../state'
import type { Item, Stop } from '../types'
import { Btn, cx, ItemCard, PageHead, Select } from '../ui'
import { Intake } from './Intake'

const cellId = (stop: Stop, arc: string) => `cell|${stop}|${arc}`

function Card({ item }: { item: Item }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id })
  return <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} {...attributes} {...listeners}
    className={cx('cursor-grab touch-none active:cursor-grabbing', isDragging && 'opacity-30')} data-testid={`card-${item.id}`}>
    <ItemCard item={item} hideArc />
  </div>
}

function Cell({ stop, arc, items }: { stop: Stop; arc: string; items: Item[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: cellId(stop, arc) })
  return <div ref={setNodeRef} data-cell={`${stop}|${arc}`} className={cx('min-h-24 space-y-2 rounded-lg p-1.5 transition-colors', isOver ? 'bg-accent-soft outline-2 outline-dashed outline-accent/50' : 'bg-cell/30')}>
    <SortableContext items={items.map(i => i.id)} strategy={verticalListSortingStrategy}>
      {items.map(i => <Card key={i.id} item={i} />)}
    </SortableContext>
  </div>
}

export function Board() {
  const { data, season, save, moveTo } = useApp()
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
    .filter(i => !q || i.title.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => a.rank - b.rank), [data, season, who, arcF, q])

  const arcs = [...ARCS.map(a => a.name), ...new Set(items.map(i => i.story_arc).filter(n => !ARCS.some(a => a.name === n)))]
    .filter(n => items.some(i => i.story_arc === n))

  function where(id: string): { stop: Stop; arc: string; before?: Item } | null {
    if (id.startsWith('cell|')) { const [, stop, arc] = id.split('|'); return { stop: stop as Stop, arc } }
    const it = data.items.find(i => i.id === id)
    return it ? { stop: it.stop, arc: it.story_arc, before: it } : null
  }

  function onEnd(e: DragEndEvent) {
    setActive(null)
    const it = data.items.find(i => i.id === e.active.id)
    const to = e.over && where(String(e.over.id))
    if (!it || !to || to.before?.id === it.id) return
    const cell = items.filter(i => i.stop === to.stop && i.story_arc === to.arc && i.id !== it.id)
    const rank = to.before ? to.before.rank - 0.5 : (cell.length ? Math.max(...cell.map(i => i.rank)) + 1 : 0)
    const patch = { story_arc: to.arc, rank }
    if (to.stop !== it.stop) moveTo(it, to.stop, patch)
    else save({ ...it, ...patch })
  }

  const count = (s: Stop) => items.filter(i => i.stop === s).length
  const seasonName = data.seasons.find(s => s.id === season)?.name ?? ''

  return <div>
    <PageHead title={`${seasonName} board`} sub="Drag a card to move it. A card moves forward only when its gate checks pass.">
      <label className="relative"><Search size={15} className="absolute left-2.5 top-2.5 text-muted" />
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search" className="w-48 rounded-lg border border-line bg-white py-1.5 pl-8 pr-3 text-[13px] outline-none focus:border-accent" /></label>
      <Select value={who} onChange={setWho} options={[['all', 'Everyone'], ...data.people.map(p => [p.id, p.name] as [string, string])]} />
      <Select value={arcF} onChange={setArcF} options={[['all', 'All story arcs'], ...ARCS.map(a => [a.name, a.name] as [string, string])]} />
      <Btn kind="primary" onClick={() => setIntake(true)}><Plus size={15} />New request</Btn>
    </PageHead>

    <DndContext sensors={sensors} collisionDetection={closestCorners}
      onDragStart={e => setActive(data.items.find(i => i.id === e.active.id) ?? null)} onDragCancel={() => setActive(null)} onDragEnd={onEnd}>
      <div className="overflow-x-auto pb-4">
        <div className="min-w-[1080px]">
          <div className="sticky top-0 z-10 grid grid-cols-6 gap-3 bg-canvas pb-2">
            {STOPS.map(s => <div key={s} className="rounded-lg border border-line bg-white px-3 py-2">
              <div className="flex items-center gap-2"><span className="text-[13px] font-bold">{STOP_LABEL[s]}</span><span className="rounded-full bg-cell px-1.5 text-[11px] font-semibold text-muted">{count(s)}</span></div>
              <div className="mt-0.5 flex items-center justify-between text-[11px] text-muted"><span>{STOP_HINT[s]}</span>
                {GATE_AFTER[s] && <span className="inline-flex items-center gap-1 font-semibold text-gold"><Diamond size={10} fill="#D4A017" stroke="#D4A017" />{GATE_LABEL[GATE_AFTER[s]!]}</span>}</div>
            </div>)}
          </div>
          {arcs.map(arc => {
            const a = arcStyle(arc), mine = items.filter(i => i.story_arc === arc), closed = shut.includes(arc)
            return <section key={arc} className="mt-3">
              <button onClick={() => setShut(s => closed ? s.filter(x => x !== arc) : [...s, arc])} className="mb-2 flex items-center gap-2 text-[13px] font-semibold">
                {closed ? <ChevronRight size={15} /> : <ChevronDown size={15} />}
                <span className="size-2.5 rounded-full" style={{ background: a.color }} />{arc}
                <span className="font-normal text-muted">{mine.length} initiatives · {mine.reduce((s, i) => s + i.points, 0)} pts</span>
              </button>
              {!closed && <div className="grid grid-cols-6 gap-3">
                {STOPS.map(s => <Cell key={s} stop={s} arc={arc} items={mine.filter(i => i.stop === s)} />)}
              </div>}
            </section>
          })}
          {!arcs.length && <p className="mt-10 text-center text-sm text-muted">Nothing matches these filters.</p>}
        </div>
      </div>
      <DragOverlay>{active && <div className="w-[200px]"><ItemCard item={active} dragging /></div>}</DragOverlay>
    </DndContext>
    <Intake open={intake} onOpenChange={setIntake} />
  </div>
}
