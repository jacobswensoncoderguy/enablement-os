// One initiative: its KPI, the next gate's checks, its priority, team and details. Every edit flows to the board and the reports.
import { ArrowLeft, Check, Diamond, Flag, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { approverFor, ARCS, canMark, FIB, fmt, GATE_AFTER, GATE_LABEL, GATE_Q, gateChecks, kpiNow, KPI_LIBRARY, leadOf, leaderId, load, loadIf, markReady, money, nextGate, progress, roleCost, STOP_LABEL, STOPS, wsjf } from '../model'
import { useApp } from '../state'
import type { GateKey, Item, ReadyKey, Role } from '../types'
import { ArcTag, Avatar, Btn, cx, day, Dial, Field, fullName, inputCls, Panel, Pill, stopTone } from '../ui'

// Text input that saves when you leave it.
function Edit({ value, onSave, area, ...p }: { value: string; onSave(v: string): void; area?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) {
  const [v, setV] = useState(value)
  const [last, setLast] = useState(value)
  if (value !== last) { setLast(value); setV(value) }
  const commit = () => { if (v !== value) onSave(v) }
  return area
    ? <textarea value={v} onChange={e => setV(e.target.value)} onBlur={commit} rows={3} className={inputCls} placeholder={p.placeholder} />
    : <input {...p} value={v} onChange={e => setV(e.target.value)} onBlur={commit} onKeyDown={e => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} className={cx(inputCls, p.className)} />
}

export function Initiative({ id }: { id: string }) {
  const app = useApp()
  const { data, me, save, moveTo, signOff, setLead, setTeam, toast, ask } = app
  const it = data.items.find(i => i.id === id)
  const [reading, setReading] = useState('')
  const [addWho, setAddWho] = useState('')
  const [proofFor, setProofFor] = useState<ReadyKey | null>(null)
  const [proof, setProof] = useState('')
  if (!it) return <div className="py-20 text-center text-muted">That initiative isn't here. <a className="text-accent" href="#/initiatives">See all initiatives</a></div>

  const up = (patch: Partial<Item>) => save({ ...it, ...patch })
  const si = STOPS.indexOf(it.stop)
  const next = STOPS[si + 1], prev = STOPS[si - 1]
  const g = nextGate(it)
  const checks = g ? gateChecks(g, it, data) : []
  const open = checks.filter(c => !c.done && !c.signOff)
  const approver = g ? approverFor(it, g, data) : ''
  const iSign = approver === me
  const leadId = leadOf(it.id, data.assignments)
  const team = data.assignments.filter(a => a.item_id === it.id)
  const k = it.kpi
  const pr = progress(k)

  const signedLine = (gk: GateKey) => { const r = it.gates[gk]; return r ? ` · ${fullName(data, r.by).split(' ')[0]}, ${day(r.at)}` : '' }
  const mark = (key: ReadyKey, on: boolean, proof?: string) => {
    if (on && !canMark(key, it, data, me)) { toast(`${fullName(data, me).split(' ')[0]} owns ${it.title}, so someone else reviews the content.`, 'warn'); return }
    save(markReady(it, key, on ? me : null, proof))
    setProofFor(null); setProof('')
  }
  const asked = g ? data.asks.find(a => a.item_id === it.id && a.to_id === approver && a.kind === 'signoff' && !a.done_at) : undefined
  const goFix = (fix?: string) => document.getElementById(`sec-${fix}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })

  return <div>
    <a href="#/initiatives" className="inline-flex items-center gap-1 text-[13px] text-muted hover:text-ink"><ArrowLeft size={14} />Initiatives</a>
    <header className="mt-2 flex flex-wrap items-start gap-3">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted"><span className="font-semibold">{it.key}</span><ArcTag arc={it.story_arc} /><Pill tone={stopTone(it.stop)}>{STOP_LABEL[it.stop]}</Pill>{it.stop !== 'request' && <Pill>Value ÷ effort {wsjf(it)}</Pill>}{it.flags.map(f => <Pill key={f} tone="bad">{f}</Pill>)}</div>
        <Edit value={it.title} onSave={v => v.trim() && up({ title: v.trim() })} aria-label="Title" className="mt-2 border-transparent bg-transparent px-0 text-[22px] font-bold tracking-tight hover:border-line focus:px-2" />
      </div>
      <div className="flex gap-2 pt-6">
        {prev && <Btn kind="ghost" onClick={() => moveTo(it, prev) && toast(`Moved back to ${STOP_LABEL[prev]}.`)}>Back to {STOP_LABEL[prev]}</Btn>}
        <Btn kind="ghost" onClick={() => { up({ flags: it.flags.includes('Blocked') ? it.flags : [...it.flags, 'Blocked'] }); toast(`Blocker raised. ${fullName(data, leaderId(data))} sees it on Home.`) }}><Flag size={14} />Raise a blocker</Btn>
        <Btn kind="ghost" onClick={() => { up({ backlog: true }); toast(`${it.title} stopped. It stays in the backlog.`); location.hash = '#/initiatives' }}>Stop this work</Btn>
      </div>
    </header>

    <ol className="mt-5 flex items-center rounded-xl border border-line bg-white px-4 py-3" aria-label="Stops">
      {STOPS.map((s, i) => <li key={s} className="flex flex-1 items-center last:flex-none">
        <span className={cx('flex items-center gap-2 text-[13px] font-semibold', i < si ? 'text-good' : i === si ? 'text-accent' : 'text-muted')}>
          <span className={cx('grid size-6 place-items-center rounded-full text-[11px]', i < si ? 'bg-good-soft' : i === si ? 'bg-accent text-white' : 'bg-cell')}>{i < si ? <Check size={13} /> : i + 1}</span>{STOP_LABEL[s]}</span>
        {GATE_AFTER[s] && <span className="mx-3 flex flex-1 items-center gap-1.5"><span className="h-px flex-1 bg-line" /><span className={cx('inline-flex items-center gap-1 text-[11px] font-semibold', it.gates[GATE_AFTER[s]!] ? 'text-good' : 'text-gold')}><Diamond size={10} fill="currentColor" />{GATE_LABEL[GATE_AFTER[s]!]}{signedLine(GATE_AFTER[s]!)}</span><span className="h-px flex-1 bg-line" /></span>}
      </li>)}
    </ol>

    <div className="mt-5 grid grid-cols-[minmax(0,1fr)_340px] gap-5">
      <div className="space-y-5">
        <Panel title="What success looks like" sub="The one number this initiative should move. It feeds the Impact page." right={k && <Pill tone={k.kind === 'leading' ? 'good' : 'accent'}>{k.kind === 'leading' ? 'Leading signal' : 'Lagging result'}</Pill>}>
          <div id="sec-kpi" />
          {!k ? <div className="flex items-center gap-3"><span className="text-sm text-muted">No KPI yet.</span>
            <select defaultValue="" onChange={e => { const l = KPI_LIBRARY.find(x => x.name === e.target.value); if (l) up({ kpi: { ...l, baseline: 0, target: 0, history: [] } }) }} className={cx(inputCls, 'w-72')} aria-label="Pick a KPI">
              <option value="" disabled>Pick a KPI</option>{KPI_LIBRARY.map(x => <option key={x.name}>{x.name}</option>)}</select></div>
            : <>
              <div className="grid grid-cols-[1.4fr_1fr_1fr_1fr] items-end gap-4">
                <Field label="KPI"><select value={k.name} onChange={e => { const l = KPI_LIBRARY.find(x => x.name === e.target.value)!; up({ kpi: { ...k, ...l } }) }} className={inputCls}>{KPI_LIBRARY.map(x => <option key={x.name}>{x.name}</option>)}</select></Field>
                <Field label="Baseline"><Edit type="number" value={String(k.baseline)} onSave={v => up({ kpi: { ...k, baseline: Number(v) } })} /></Field>
                <div><div className="text-xs font-semibold text-gray-700">Now</div><div className="mt-1 py-1.5 text-2xl font-bold">{fmt(kpiNow(k), k.unit)}</div></div>
                <Field label="Target"><Edit type="number" value={String(k.target)} onSave={v => up({ kpi: { ...k, target: Number(v) } })} /></Field>
              </div>
              {k.history.length > 1 && <div className="mt-4 h-48"><ResponsiveContainer>
                <LineChart data={k.history.map((v, i) => ({ w: `W${i + 1}`, v }))} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid stroke="#EEF0F3" vertical={false} />
                  <XAxis dataKey="w" tick={{ fontSize: 11, fill: '#9CA3AF' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                  <YAxis tick={{ fontSize: 11, fill: '#9CA3AF' }} tickLine={false} axisLine={false} domain={['auto', 'auto']} tickFormatter={(v: number) => String(Math.round(v * 10) / 10)} />
                  <Tooltip formatter={v => fmt(Number(v), k.unit)} />
                  <ReferenceLine y={k.target} ifOverflow="extendDomain" stroke="#5B5BD6" strokeDasharray="5 4" label={{ value: 'Target', fontSize: 11, fill: '#5B5BD6', position: 'insideTopRight' }} />
                  <Line dataKey="v" name={k.name} stroke={k.kind === 'leading' ? '#16A34A' : '#4338CA'} strokeWidth={2.5} dot={false} isAnimationActive={false} />
                </LineChart></ResponsiveContainer></div>}
              <form className="mt-4 flex items-center gap-2" onSubmit={e => { e.preventDefault(); if (reading === '' || isNaN(Number(reading))) return; up({ kpi: { ...k, history: [...k.history, Number(reading)] } }); setReading(''); toast(`Logged ${fmt(Number(reading), k.unit)} for ${k.name}.`) }}>
                <input type="number" step="any" value={reading} onChange={e => setReading(e.target.value)} placeholder={`This week's ${k.name.toLowerCase()}`} className={cx(inputCls, 'w-64')} aria-label="This week's reading" />
                <Btn type="submit" className="whitespace-nowrap"><Plus size={14} />Log reading</Btn>
                <span className="text-xs text-muted">{k.history.length} weekly readings</span>
              </form>
            </>}
        </Panel>

        {g && <Panel title={iSign ? 'Your decision' : `Next: ${GATE_LABEL[g]}`} sub={`${GATE_Q[g]} ${fullName(data, approver)} signs.`}
          right={<Pill tone={open.length ? 'gold' : 'good'}>{open.length ? `${checks.length - 1 - open.length} of ${checks.length - 1} checks done` : 'Ready to sign'}</Pill>}>
          <ul className="divide-y divide-line">
            {checks.filter(c => !c.signOff).map(c => <li key={c.label} className="flex items-center gap-3 py-2.5">
              <span className={cx('grid size-5 place-items-center rounded-full', c.done ? 'bg-good text-white' : 'border-2 border-gray-300')}>{c.done && <Check size={12} strokeWidth={3} />}</span>
              <span className={cx('flex-1 text-[13px]', c.done ? 'text-muted' : 'font-medium')}>{c.label}{c.label === 'Sponsor said go' && it.sponsor_go ? `: ${it.sponsor_go}` : ''}
                {c.record && <span className="font-normal">{` · ${fullName(data, c.record.by).split(' ')[0]}, ${day(c.record.at)}`}</span>}
                {c.record?.proof && <> · {/^https?:\/\//.test(c.record.proof) ? <a className="font-normal text-accent hover:underline" href={c.record.proof} target="_blank" rel="noreferrer">proof</a> : <span className="font-normal">{c.record.proof}</span>}</>}
                {c.mark && proofFor === c.mark && <form className="mt-2 flex gap-2" onSubmit={e => { e.preventDefault(); mark(c.mark!, true, proof) }}>
                  <input autoFocus className={inputCls + ' flex-1'} placeholder="Link to the proof: doc, file or recording (optional)" value={proof} onChange={e => setProof(e.target.value)} />
                  <Btn kind="primary" type="submit">Mark done</Btn><Btn kind="ghost" type="button" onClick={() => { setProofFor(null); setProof('') }}>Cancel</Btn></form>}
                {c.mark === 'content' && !c.done && c.record && <span className="block text-xs font-normal text-gold">The owner marked this. Someone else needs to review it.</span>}
                {c.label === 'Team has room this season' && <span className="block text-xs font-normal text-muted">{loadIf(it, data).map(x => `${x.person.name.split(' ')[0]} ${x.after} of ${x.person.capacity}`).join(' · ') || 'Name an owner first'}</span>}</span>
              {c.mark ? (c.done ? <Btn kind="ghost" onClick={() => mark(c.mark!, false)}>Undo</Btn> : proofFor !== c.mark && <Btn kind="ghost" onClick={() => { if (canMark(c.mark!, it, data, me)) { setProofFor(c.mark!); setProof('') } else mark(c.mark!, true) }}>Mark done</Btn>)
                : !c.done && <Btn kind="ghost" onClick={() => goFix(c.fix)}>Fix</Btn>}
            </li>)}
          </ul>
          <div className="mt-3 flex items-center gap-2 border-t border-line pt-3">
            {iSign ? <><Btn kind="primary" disabled={open.length > 0} onClick={() => signOff(it, g)}><Check size={14} />Sign {GATE_LABEL[g]} and move to {STOP_LABEL[next]}</Btn>
              {open.length > 0 && <span className="text-xs text-muted">Finish the checks above first.</span>}</>
              : <><Btn disabled={!!asked} onClick={() => { ask(it.id, approver, 'signoff', `${it.title} is ready for your ${GATE_LABEL[g]} sign-off.`); toast(`Asked ${fullName(data, approver).split(' ')[0]}. It shows on their Home.`) }}>{asked ? `Asked ${day(asked.created_at)}` : `Ask ${fullName(data, approver).split(' ')[0]} to sign off`}</Btn>
                <span className="text-xs text-muted">Only {fullName(data, approver)} can sign this gate.</span></>}
          </div>
        </Panel>}

        <Panel title="Problem and notes">
          <div id="sec-summary" className="space-y-4">
            <Field label="What problem does it solve?"><Edit area value={it.summary} onSave={v => up({ summary: v })} placeholder="Describe the problem in a sentence or two." /></Field>
            <Field label="Notes"><Edit area value={it.notes} onSave={v => up({ notes: v })} placeholder="Decisions, links, open questions." /></Field>
          </div>
        </Panel>
      </div>

      <aside className="space-y-5">
        <Panel title="Progress to target">
          <div className="flex flex-col items-center"><Dial pct={pr ?? 0} value={pr === null ? 'n/a' : `${Math.round(pr * 100)}%`} unit={k ? `${fmt(k.baseline, k.unit)} to ${fmt(k.target, k.unit)}` : 'Pick a KPI'} color={k?.kind === 'lagging' ? '#4338CA' : '#16A34A'} /></div>
        </Panel>

        <Panel title="Value ÷ effort" sub="Value, urgency and risk cut added up, then divided by effort. Higher goes first." right={<span className="text-2xl font-bold">{wsjf(it)}</span>}>
          <div id="sec-priority" className="grid grid-cols-4 gap-2">
            {(['value', 'urgency', 'risk', 'points'] as const).map(f => <Field key={f} label={{ value: 'Value', urgency: 'Urgency', risk: 'Risk cut', points: 'Effort' }[f]}>
              <select value={it[f]} onChange={e => up({ [f]: Number(e.target.value) })} className={cx(inputCls, 'px-2')}>{FIB.map(n => <option key={n}>{n}</option>)}</select></Field>)}
          </div>
        </Panel>

        <Panel title="Team" sub="The owner carries full effort, core members half, consultants one point.">
          <div id="sec-team" className="space-y-2.5">
            {team.sort((a, b) => (a.role === 'lead' ? -1 : b.role === 'lead' ? 1 : 0)).map(a => {
              const p = data.people.find(x => x.id === a.person_id); if (!p) return null
              const l = load(p.id, data, it.season), over = l > p.capacity
              return <div key={a.person_id} className="flex items-center gap-2.5">
                <Avatar person={p} size={28} />
                <div className="min-w-0 flex-1"><div className="truncate text-[13px] font-semibold">{p.name}</div><div className={cx('text-[11px]', over ? 'font-semibold text-bad' : 'text-muted')}>{l} of {p.capacity} pts this season{over && ' · over'}</div></div>
                <select value={a.role} onChange={e => setTeam(it.id, team.map(x => x.person_id === a.person_id ? { ...x, role: e.target.value as Role } : (e.target.value === 'lead' && x.role === 'lead' ? { ...x, role: 'core' } : x)))} className="rounded-md border border-line px-1.5 py-1 text-xs" aria-label={`${p.name} role`}>
                  <option value="lead">Owner</option><option value="core">Core</option><option value="consult">Consult</option></select>
                <button onClick={() => setTeam(it.id, team.filter(x => x.person_id !== a.person_id))} className="rounded p-1 text-muted hover:bg-cell" aria-label={`Remove ${p.name}`}><X size={14} /></button>
              </div>
            })}
            <div className="flex gap-2 pt-1">
              <select value={addWho} onChange={e => setAddWho(e.target.value)} className={cx(inputCls, 'py-1.5')} aria-label="Add a person">
                <option value="">Add a person</option>{data.people.filter(p => !team.some(a => a.person_id === p.id)).map(p => <option key={p.id} value={p.id}>{p.name} ({roleCost(leadId ? 'core' : 'lead', it.points)} pts)</option>)}</select>
              <Btn disabled={!addWho} onClick={() => { leadId ? setTeam(it.id, [...team, { item_id: it.id, person_id: addWho, role: 'core' }]) : setLead(it.id, addWho); setAddWho('') }}>Add</Btn>
            </div>
          </div>
        </Panel>

        <Panel title="Details">
          <div id="sec-details" className="space-y-3">
            <div id="sec-sponsor" className="space-y-3"><Field label="Sponsor"><Edit value={it.sponsor_name ?? ''} onSave={v => up({ sponsor_name: v.trim() || null })} placeholder="Leader backing it" /></Field>
              <Field label="Sponsor go" hint="Where and when they said yes"><Edit value={it.sponsor_go ?? ''} onSave={v => up({ sponsor_go: v.trim() || null })} placeholder="e.g. Said go by email, Dec 9" /></Field></div>
            <Field label="Activation date"><input type="date" value={it.field_activation ?? ''} onChange={e => up({ field_activation: e.target.value || null })} className={inputCls} /></Field>
            <Field label="Influenced pipeline" hint={it.revenue_number ? money(it.revenue_number) : ''}><Edit type="number" value={String(it.revenue_number ?? '')} onSave={v => up({ revenue_number: v ? Number(v) : null })} placeholder="Dollars" /></Field>
            <Field label="Story arc"><select value={it.story_arc} onChange={e => up({ story_arc: e.target.value })} className={inputCls}>{ARCS.map(a => <option key={a.name}>{a.name}</option>)}</select></Field>
            <Field label="Season"><select value={it.season} onChange={e => up({ season: e.target.value })} className={inputCls}>{data.seasons.map(s => <option key={s.id} value={s.id}>{s.name} · {s.span}</option>)}</select></Field>
            
          </div>
        </Panel>
      </aside>
    </div>
  </div>
}
