// New request: the few inputs the Sponsor gate needs, plus the scores that rank it.
import { useState } from 'react'
import { ARCS, FIB, KPI_LIBRARY, wsjf } from '../model'
import { useApp } from '../state'
import { Btn, Field, inputCls, Modal } from '../ui'

export function Intake({ open, onOpenChange }: { open: boolean; onOpenChange(v: boolean): void }) {
  const { data, add, toast, me } = useApp()
  const blank = { title: '', summary: '', arc: ARCS[0].name, sponsor: '', kpi: '', lead: me, points: 3, value: 5, urgency: 3, risk: 3 }
  const [f, setF] = useState(blank)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) =>
    setF(v => ({ ...v, [k]: ['points', 'value', 'urgency', 'risk'].includes(k) ? Number(e.target.value) : e.target.value }))

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const lib = KPI_LIBRARY.find(k => k.name === f.kpi)
    const item = add({
      title: f.title.trim(), summary: f.summary.trim(), story_arc: f.arc, sponsor_name: f.sponsor.trim() || null,
      points: f.points, value: f.value, urgency: f.urgency, risk: f.risk,
      kpi: lib ? { ...lib, baseline: 0, target: 0, history: [] } : null,
    }, f.lead || null)
    toast(`${item.key} added to Ask.`, 'ok', { label: 'Open', href: `#/i/${item.id}` })
    setF(blank)
    onOpenChange(false)
  }

  const fib = FIB.map(n => <option key={n} value={n}>{n}</option>)
  return <Modal open={open} onOpenChange={onOpenChange} title="New request">
    <form onSubmit={submit} className="space-y-4">
      <Field label="What should we build?"><input required autoFocus value={f.title} onChange={set('title')} className={inputCls} placeholder="Discovery call playbook" /></Field>
      <Field label="What problem does it solve?" hint="20 characters or more passes this check"><textarea value={f.summary} onChange={set('summary')} rows={3} className={inputCls} placeholder="Reps skip pain questions and jump straight to demo." /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Story arc"><select value={f.arc} onChange={set('arc')} className={inputCls}>{ARCS.map(a => <option key={a.name}>{a.name}</option>)}</select></Field>
        <Field label="Sponsor"><input value={f.sponsor} onChange={set('sponsor')} className={inputCls} placeholder="Name of the leader backing it" /></Field>
        <Field label="Success KPI"><select value={f.kpi} onChange={set('kpi')} className={inputCls}><option value="">Pick later</option>{KPI_LIBRARY.map(k => <option key={k.name} value={k.name}>{k.name} ({k.kind})</option>)}</select></Field>
        <Field label="Owner"><select value={f.lead} onChange={set('lead')} className={inputCls}><option value="">No owner yet</option>{data.people.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
      </div>
      <div className="rounded-xl bg-canvas p-4">
        <div className="mb-3 flex items-baseline justify-between"><span className="text-xs font-semibold text-gray-700">Priority inputs</span><span className="text-xs text-muted">Priority score <b className="text-ink">{wsjf(f)}</b></span></div>
        <div className="grid grid-cols-4 gap-3">
          <Field label="Value"><select value={f.value} onChange={set('value')} className={inputCls}>{fib}</select></Field>
          <Field label="Urgency"><select value={f.urgency} onChange={set('urgency')} className={inputCls}>{fib}</select></Field>
          <Field label="Risk cut"><select value={f.risk} onChange={set('risk')} className={inputCls}>{fib}</select></Field>
          <Field label="Effort"><select value={f.points} onChange={set('points')} className={inputCls}>{fib}</select></Field>
        </div>
      </div>
      <div className="flex justify-end gap-2"><Btn type="button" onClick={() => onOpenChange(false)}>Cancel</Btn><Btn kind="primary" type="submit">Add to Ask</Btn></div>
    </form>
  </Modal>
}
