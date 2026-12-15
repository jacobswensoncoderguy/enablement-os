// New request: four plain questions. No scores here; the person who scopes it adds effort and value.
import { useState } from 'react'
import { ARCS } from '../model'
import { useApp } from '../state'
import { Btn, Field, fullName, inputCls, Modal } from '../ui'

export function Intake({ open, onOpenChange }: { open: boolean; onOpenChange(v: boolean): void }) {
  const { data, add, toast, me } = useApp()
  const blank = { title: '', summary: '', change: '', arc: ARCS[0].name, sponsor: '', by: '' }
  const [f, setF] = useState(blank)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF(v => ({ ...v, [k]: e.target.value }))

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const item = add({
      title: f.title.trim(), summary: f.summary.trim(), notes: f.change.trim() ? `What should change: ${f.change.trim()}` : '',
      story_arc: f.arc, sponsor_name: f.sponsor.trim() || null, requested_by: fullName(data, me),
    }, null)
    toast(`${item.title} sent. It waits in Request for the leader to take it.`, 'ok', { label: 'Open', href: `#/i/${item.id}` })
    setF(blank)
    onOpenChange(false)
  }

  return <Modal open={open} onOpenChange={onOpenChange} title="Ask the enablement team for help" sub="Four questions. The team scores effort and value later.">
    <form onSubmit={submit} className="space-y-4">
      <Field label="1. What do you need?"><input required autoFocus value={f.title} onChange={set('title')} className={inputCls} placeholder="Discovery call playbook" /></Field>
      <Field label="2. What problem is it solving?" hint="A sentence or two"><textarea required value={f.summary} onChange={set('summary')} rows={3} className={inputCls} placeholder="Reps skip pain questions and jump straight to demo." /></Field>
      <Field label="3. What should change if it works?"><input value={f.change} onChange={set('change')} className={inputCls} placeholder="More first calls turn into a second meeting" /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="4. Who is backing it?"><input value={f.sponsor} onChange={set('sponsor')} className={inputCls} placeholder="Leader who will say go" /></Field>
        <Field label="Story arc"><select value={f.arc} onChange={set('arc')} className={inputCls}>{ARCS.map(a => <option key={a.name}>{a.name}</option>)}</select></Field>
      </div>
      <div className="flex justify-end gap-2"><Btn type="button" onClick={() => onOpenChange(false)}>Cancel</Btn><Btn kind="primary" type="submit">Send request</Btn></div>
    </form>
  </Modal>
}
