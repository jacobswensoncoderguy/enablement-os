// Team capacity: one column per person. Drag a card to another person to change its owner.
import { DndContext, DragOverlay, PointerSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { useMemo, useState } from 'react'
import { COUNTS, leadOf, load, roleCost } from '../model'
import { useApp } from '../state'
import type { Item, Person } from '../types'
import { Avatar, Bar, cx, ItemCard, PageHead } from '../ui'

function Drag({ item }: { item: Item }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: item.id })
  return <div ref={setNodeRef} {...attributes} {...listeners} className={cx('cursor-grab touch-none', isDragging && 'opacity-30')} data-testid={`tcard-${item.id}`}><ItemCard item={item} /></div>
}

function Column({ person, items }: { person: Person | null; items: Item[] }) {
  const { data, season } = useApp()
  const { setNodeRef, isOver } = useDroppable({ id: person?.id ?? 'none' })
  const l = person ? load(person.id, data, season) : 0
  const over = person && l > person.capacity
  const waiting = person ? data.assignments.filter(a => a.person_id === person.id && data.items.some(i => i.id === a.item_id && i.season === season && !i.backlog && i.stop === 'scope'))
    .reduce((s, a) => s + roleCost(a.role, data.items.find(i => i.id === a.item_id)!.points), 0) : 0
  const ifAll = l + waiting
  const helping = person ? data.assignments.filter(a => a.person_id === person.id && a.role !== 'lead' && data.items.some(i => i.id === a.item_id && i.season === season && !i.backlog && COUNTS.includes(i.stop))).length : 0
  return <div ref={setNodeRef} data-col={person?.id ?? 'none'} className={cx('flex w-64 shrink-0 flex-col rounded-xl border p-3 transition-colors', isOver ? 'border-accent bg-accent-soft' : 'border-line bg-white')}>
    <div className="flex items-center gap-2.5">
      <Avatar person={person} size={32} />
      <div className="min-w-0 flex-1"><div className="truncate text-[13px] font-bold">{person?.name ?? 'No owner'}</div><div className="truncate text-[11px] text-muted">{person?.title ?? 'Needs someone to own it'}</div></div>
    </div>
    {person && <div className="mt-3">
      <div className="mb-1 flex justify-between text-[11px]"><span className={over ? 'font-semibold text-bad' : 'text-muted'}>{l} of {person.capacity} pts{over && ' · over capacity'}</span><span className="text-muted">{helping ? `helps on ${helping}` : ''}</span></div>
      <Bar pct={l / person.capacity} color={over ? '#DC2626' : l / person.capacity > 0.85 ? '#D97706' : '#16A34A'} />
      {waiting > 0 && <div className={cx('mt-1 text-[11px]', ifAll > person.capacity ? 'font-semibold text-bad' : 'text-muted')}>{ifAll} of {person.capacity} if waiting work is committed{ifAll > person.capacity && ' · over'}</div>}
    </div>}
    <div className="mt-3 flex-1 space-y-2">{items.map(i => <Drag key={i.id} item={i} />)}
      {!items.length && <p className="rounded-lg border border-dashed border-line p-4 text-center text-xs text-muted">Drop a card here</p>}</div>
  </div>
}

export function Team() {
  const { data, season, setLead, toast } = useApp()
  const [active, setActive] = useState<Item | null>(null)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))
  const live = useMemo(() => data.items.filter(i => i.season === season && !i.backlog && i.stop !== 'close').sort((a, b) => a.rank - b.rank), [data.items, season])
  const owned = (pid: string | null) => live.filter(i => leadOf(i.id, data.assignments) === pid)
  const people = [...data.people].sort((a, b) => load(b.id, data, season) / b.capacity - load(a.id, data, season) / a.capacity)

  function onEnd(e: DragEndEvent) {
    setActive(null)
    const it = data.items.find(i => i.id === e.active.id)
    if (!it || !e.over) return
    const to = e.over.id === 'none' ? null : String(e.over.id)
    if (to === leadOf(it.id, data.assignments)) return
    setLead(it.id, to)
    const p = data.people.find(x => x.id === to)
    toast(p ? `${p.name} now owns ${it.title}.` : `${it.title} has no owner now.`)
  }

  const total = data.people.reduce((s, p) => s + load(p.id, data, season), 0), cap = data.people.reduce((s, p) => s + p.capacity, 0)
  return <div>
    <PageHead title="Team" sub={`${total} of ${cap} points in Plan & Build or Activate & Reinforce this season. Fullest first. Drag a card to another person to hand it over.`} />
    <DndContext sensors={sensors} onDragStart={e => setActive(data.items.find(i => i.id === e.active.id) ?? null)} onDragCancel={() => setActive(null)} onDragEnd={onEnd}>
      <div className="flex gap-3 overflow-x-auto pb-4">
        {people.map(p => <Column key={p.id} person={p} items={owned(p.id)} />)}
        <Column person={null} items={owned(null)} />
      </div>
      <DragOverlay>{active && <div className="w-60"><ItemCard item={active} dragging /></div>}</DragOverlay>
    </DndContext>
  </div>
}
