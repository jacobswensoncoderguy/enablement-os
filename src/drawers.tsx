import { useEffect, useState, type ReactNode } from 'react'
import { useApp } from './ctx'
import {
  CAP_LABEL, GATE_AFTER, GATE_LABEL, READINESS, ROLE_POINTS, STOPS, STOP_LABEL, decisionCheck, gateBlocker,
  missingChecks, nextStop, rolePoints, sizeFactor, sizeTotal,
} from './logic'
import { PRIORITIES, STORY_ARCS } from './seed'
import type { Assignment, Cap, FieldChange, GateKey, Item, Level, Role, SponsorLevel, WorkType } from './types'
import { CapTag, Ladder, Pill, fmtMoney, today } from './ui'

function Drawer({ onClose, head, tabs, children }: { onClose: () => void; head: ReactNode; tabs?: ReactNode; children: ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', k)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = '' }
  }, [onClose])
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-modal="true">
        <div className="drawer-head" style={{ position: 'relative' }}>
          <button className="btn ghost x" onClick={onClose} aria-label="Close">Close</button>
          {head}
        </div>
        {tabs ?? <div />}
        <div className="drawer-body">{children}</div>
      </aside>
    </>
  )
}

const CAPS = Object.keys(CAP_LABEL) as Cap[]
const SIZE_Q: [string, string[]][] = [
  ['Reach', ['One team', 'One region or segment', 'Whole field']],
  ['How much is new', ['Update', 'Mostly new', 'All new']],
  ['Teams involved', ['Just us', 'One partner team', 'Several teams']],
  ['Change for the field', ['Know', 'Do differently', 'New process']],
]
const CHANGE: [FieldChange, string][] = [['new_process', 'New process'], ['do_differently', 'Do differently'], ['know', 'Know']]
const ROLES: Role[] = ['lead', 'core', 'consult']

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="field"><span className="label">{label}</span>{children}</label>
}

function SizeQuestions({ size, onChange }: { size: Item['size']; onChange: (s: Item['size']) => void }) {
  return (
    <>
      {SIZE_Q.map(([q, opts], n) => (
        <div key={q} className="field">
          <span className="label">{q}</span>
          <div className="scale">
            {opts.map((o, v) => (
              <button type="button" key={o} className={size[n] === v + 1 ? 'on' : ''} onClick={() => { const s = [...size] as Item['size']; s[n] = v + 1; onChange(s) }}>{o}</button>
            ))}
          </div>
        </div>
      ))}
      <div className="callout info"><span>Total <b className="num">{sizeTotal(size)}</b> of 12 → size factor <b className="num">×{sizeFactor(size)}</b></span><span className="small">Bands: 4-5 ×1, 6-8 ×2, 9-10 ×3, 11-12 ×4.</span></div>
    </>
  )
}

function SponsorFields({ it, set }: { it: Item; set: (p: Partial<Item>) => void }) {
  const missing = missingChecks(it)
  return (
    <>
      <div className="grid-2">
        <Field label="Sponsor"><input value={it.sponsor_name ?? ''} onChange={e => set({ sponsor_name: e.target.value || null })} placeholder="Name" /></Field>
        <Field label="Sponsor level">
          <select value={it.sponsor_level ?? ''} onChange={e => set({ sponsor_level: (e.target.value || null) as SponsorLevel })}>
            <option value="">None yet</option><option value="exec">Exec</option><option value="senior">Senior</option>
          </select>
        </Field>
        <Field label="Revenue number (USD)"><input inputMode="numeric" value={it.revenue_number ?? ''} onChange={e => { const v = e.target.value.replace(/[^\d]/g, ''); set({ revenue_number: v ? Number(v) : null }) }} placeholder="e.g. 250000" /></Field>
        <Field label="Company priority">
          <select value={it.company_priority ?? ''} onChange={e => set({ company_priority: e.target.value || null })}>
            <option value="">Choose</option>{PRIORITIES.map(p => <option key={p}>{p}</option>)}
          </select>
        </Field>
      </div>
      <label className="check"><input type="checkbox" checked={it.commercial} onChange={e => set({ commercial: e.target.checked })} />Commercial: tied to a deal, a number or a launch date</label>
      {missing.length ? <div className="callout danger"><b>Stops at the Sponsor gate</b><span className="small">Missing: {missing.join(', ')}</span></div> : <div className="callout ok"><b>Hard checks pass</b><span className="small">Sponsor, revenue number and company priority are in.</span></div>}
    </>
  )
}

function TeamEditor({ item, team, setTeam }: { item: Item; team: Assignment[]; setTeam: (t: Assignment[]) => void }) {
  const { data } = useApp()
  const f = sizeFactor(item.size)
  const free = data.people.filter(p => !team.some(t => t.person_id === p.id))
  const result = decisionCheck(item, team, data)
  const [copied, setCopied] = useState(false)
  return (
    <>
      <div className="list">
        {team.map((t, n) => {
          const p = data.people.find(x => x.id === t.person_id)
          return (
            <div key={t.person_id} className="list-row">
              <div className="grow"><div className="title">{p?.name}</div><div className="small">{p?.title}{p?.on_leave ? ' · on leave' : ''}</div></div>
              <select value={t.role} onChange={e => { const c = [...team]; c[n] = { ...t, role: e.target.value as Role }; setTeam(c) }} style={{ minHeight: 44, borderRadius: 8, border: '1px solid var(--border-strong)', padding: '0 8px', fontSize: 16 }}>
                {ROLES.map(r => <option key={r} value={r}>{r[0].toUpperCase() + r.slice(1)} ({ROLE_POINTS[r]})</option>)}
              </select>
              <span className="num">{rolePoints(t.role, f)}</span>
              <button className="btn ghost sm" onClick={() => setTeam(team.filter(x => x.person_id !== t.person_id))} aria-label={`Remove ${p?.name}`}>Remove</button>
            </div>
          )
        })}
      </div>
      {free.length > 0 && (
        <Field label="Add person">
          <select value="" onChange={e => e.target.value && setTeam([...team, { item_id: item.id, person_id: e.target.value, role: team.length ? 'core' : 'lead' }])}>
            <option value="">Choose a person</option>{free.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </Field>
      )}
      <div className={`callout ${result.verdict === 'conflict' ? 'danger' : result.verdict === 'pair' ? 'warn' : 'ok'}`}>
        <b>Decision check: {result.verdict === 'pair' ? 'Pair' : result.verdict === 'fits' ? 'Fits' : 'Conflict'}</b>
        <span className="small">{result.verdict === 'conflict' ? `Over budget: ${result.over.map(o => `${o.person.name} at ${o.load}`).join(', ')}.` : result.note}</span>
        {result.verdict === 'pair' && result.over.length > 0 && <span className="small">Also over budget: {result.over.map(o => o.person.name).join(', ')}.</span>}
        {result.verdict === 'conflict' && (
          <>
            <span className="label" style={{ marginTop: 6 }}>Draft note to the sponsor</span>
            <span className="small" style={{ whiteSpace: 'pre-wrap', color: 'var(--text)' }}>{result.note}</span>
            <button className="btn sm" onClick={() => { navigator.clipboard?.writeText(result.note).then(() => setCopied(true), () => setCopied(false)) }}>{copied ? 'Copied' : 'Copy note'}</button>
          </>
        )}
      </div>
      <div className="small muted">Pair rule is a proposal: same story arc and capability, activating within 30 days.</div>
    </>
  )
}

export function ItemDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const { data, saveItem, setTeam } = useApp()
  const saved = data.items.find(i => i.id === id)
  const [tab, setTab] = useState<'overview' | 'gates' | 'team' | 'gtm' | 'notes'>('overview')
  const [it, setIt] = useState<Item | undefined>(saved)
  const [team, setTeamDraft] = useState<Assignment[]>(() => data.assignments.filter(a => a.item_id === id))
  useEffect(() => { setIt(saved) }, [saved])
  if (!it || !saved) return null
  const set = (p: Partial<Item>) => setIt({ ...it, ...p })
  const dirty = JSON.stringify(it) !== JSON.stringify(saved)
  const teamDirty = JSON.stringify(team) !== JSON.stringify(data.assignments.filter(a => a.item_id === id))
  const blocker = gateBlocker(it)
  const nxt = nextStop(it.stop)
  const gate = GATE_AFTER[it.stop]
  const move = async () => {
    if (!nxt || blocker) return
    await saveItem({ ...it, stop: nxt, stop_entered_at: today(), live_at: nxt === 'live' ? today() : it.live_at }, `${it.key} moved to ${STOP_LABEL[nxt]}`)
  }
  const head = (
    <>
      <div className="key">{it.key}{it.external_key ? ` · ${it.external_key}` : ''} · {STOP_LABEL[it.stop]}{it.backlog ? ' · Backlog' : ''}</div>
      <h2 style={{ fontSize: 20, lineHeight: '26px', paddingRight: 70 }}>{it.title}</h2>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <CapTag cap={it.capability} />{it.capability2 && <CapTag cap={it.capability2} />}
        <Pill tone="neutral">{it.level ?? 'No level'}</Pill><Pill tone="neutral">×{sizeFactor(it.size)}</Pill>
      </div>
    </>
  )
  const tabs = (
    <div className="drawer-tabs">
      {([['overview', 'Overview'], ['gates', 'Gates'], ['team', 'Team and points'], ['gtm', 'GTM HQ tasks'], ['notes', 'Notes']] as const).map(([k, l]) => (
        <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>
      ))}
    </div>
  )
  return (
    <Drawer onClose={onClose} head={head} tabs={tabs}>
      {tab === 'overview' && (
        <>
          <Field label="Title"><input value={it.title} onChange={e => set({ title: e.target.value })} /></Field>
          <div className="grid-2">
            <Field label="Capability"><select value={it.capability} onChange={e => set({ capability: e.target.value as Cap })}>{CAPS.map(c => <option key={c} value={c}>{CAP_LABEL[c]}</option>)}</select></Field>
            <Field label="Second capability"><select value={it.capability2 ?? ''} onChange={e => set({ capability2: (e.target.value || null) as Cap | null })}><option value="">None</option>{CAPS.map(c => <option key={c} value={c}>{CAP_LABEL[c]}</option>)}</select></Field>
            <Field label="Story arc"><select value={it.story_arc} onChange={e => set({ story_arc: e.target.value })}>{STORY_ARCS.map(a => <option key={a.name}>{a.name}</option>)}</select></Field>
            <Field label="Level"><select value={it.level ?? ''} onChange={e => set({ level: (e.target.value || null) as Level })}><option value="">None</option>{['L1', 'L2', 'L3', 'L4'].map(l => <option key={l}>{l}</option>)}</select></Field>
            <Field label="Field activation"><input type="date" value={it.field_activation ?? ''} onChange={e => set({ field_activation: e.target.value || null })} /></Field>
            <Field label="Change for the field"><select value={it.field_change} onChange={e => set({ field_change: e.target.value as FieldChange })}>{CHANGE.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
          </div>
          <SponsorFields it={it} set={set} />
          <div className="field"><span className="label">Readiness: {READINESS[it.readiness]}</span><Ladder value={it.readiness} />
            <input type="range" min={0} max={5} value={it.readiness} onChange={e => set({ readiness: Number(e.target.value) })} aria-label="Readiness" style={{ accentColor: 'var(--signal)' }} /></div>
          <SizeQuestions size={it.size} onChange={size => set({ size })} />
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn primary" disabled={!dirty} onClick={() => saveItem(it, 'Saved')}>Save changes</button>
            <button className="btn" onClick={() => saveItem({ ...it, backlog: !it.backlog }, it.backlog ? 'Back in the season' : 'Moved to backlog')}>{it.backlog ? 'Bring back from backlog' : 'Move to backlog'}</button>
          </div>
        </>
      )}
      {tab === 'gates' && (
        <>
          <div className="list">
            {STOPS.slice(0, -1).map((s, n) => {
              const g = GATE_AFTER[s] as GateKey
              const reached = STOPS.indexOf(it.stop) >= n
              return (
                <div key={g} className="list-row">
                  <div className="grow"><div className="title">{GATE_LABEL[g]}</div><div className="small">Between {STOP_LABEL[s]} and {STOP_LABEL[STOPS[n + 1]]}{g === 'sponsor' ? ' · needs the three hard checks' : ''}</div></div>
                  <label className="check"><input type="checkbox" disabled={!reached || (g === 'sponsor' && missingChecks(it).length > 0)} checked={it.gates[g]} onChange={e => saveItem({ ...it, gates: { ...it.gates, [g]: e.target.checked } }, `${GATE_LABEL[g]} ${e.target.checked ? 'passed' : 'reopened'}`)} /><span className="small">Passed</span></label>
                </div>
              )
            })}
          </div>
          {nxt ? (
            <div className={`callout ${blocker ? 'warn' : 'ok'}`}>
              <b>{blocker ? `Can't move to ${STOP_LABEL[nxt]} yet` : `Ready for ${STOP_LABEL[nxt]}`}</b>
              <span className="small">{blocker ?? `${gate ? GATE_LABEL[gate] : ''} passed.`}</span>
              <button className="btn primary" disabled={!!blocker || dirty} onClick={move}>Move to {STOP_LABEL[nxt]}</button>
              {dirty && <span className="small">Save your overview changes first.</span>}
            </div>
          ) : <div className="callout ok"><b>Closed</b></div>}
        </>
      )}
      {tab === 'team' && (
        <>
          <TeamEditor item={it} team={team} setTeam={setTeamDraft} />
          <button className="btn primary" disabled={!teamDirty} onClick={() => setTeam(id, team)}>Save team</button>
        </>
      )}
      {tab === 'gtm' && (
        <div className="callout info">
          <b>{it.external_key ? `Linked to ${it.external_key}` : 'Not linked to GTM HQ'}</b>
          <span className="small">Source: {it.source === 'gtm_hq' ? 'GTM HQ' : it.source === 'jira' ? 'Jira' : 'Team'}. The two-way Jira sync is not connected in this build, so tasks show here once it is.</span>
          <span className="small">Revenue number: {fmtMoney(it.revenue_number)}</span>
        </div>
      )}
      {tab === 'notes' && (
        <>
          <Field label="Notes"><textarea value={it.notes} onChange={e => set({ notes: e.target.value })} /></Field>
          <Field label="What slowed this down (comma separated)"><input value={it.flags.join(', ')} onChange={e => set({ flags: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })} placeholder="Late content, Scope change" /></Field>
          <button className="btn primary" disabled={!dirty} onClick={() => saveItem(it, 'Saved')}>Save notes</button>
        </>
      )}
    </Drawer>
  )
}

export function NewAskDrawer({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const { data, season, saveItem, setTeam } = useApp()
  const nextNum = Math.max(100, ...data.items.map(i => Number(i.key.slice(3)) || 0)) + 1
  const [step, setStep] = useState(0)
  const [it, setIt] = useState<Item>(() => ({
    id: `n${Date.now().toString(36)}`, key: `EO-${nextNum}`, title: '', summary: '', capability: season.theme[0] ?? 'other', capability2: null,
    story_arc: STORY_ARCS[0].name, work_type: 'launch', level: 'L2', source: 'team', external_key: null, sponsor_name: null, sponsor_level: null,
    revenue_number: null, company_priority: null, commercial: false, field_change: 'do_differently', size: [1, 1, 1, 1], stop: 'ask', backlog: false,
    season: season.id, field_activation: null, release_month: null, readiness: 0,
    gates: { sponsor: false, capacity: false, go: false, ready: false, proven: false }, flags: [], notes: '',
    created_at: today(), stop_entered_at: today(), live_at: null,
  }))
  const [team, setTeamDraft] = useState<Assignment[]>([])
  const set = (p: Partial<Item>) => setIt({ ...it, ...p })
  const steps = ['What it is', 'Sponsor and checks', 'Size', 'Team and decision']
  const canNext = step !== 0 || it.title.trim().length > 2
  const submit = async (backlog: boolean) => {
    const item = { ...it, title: it.title.trim(), backlog, release_month: it.field_activation ? it.field_activation.slice(0, 7) : null }
    await saveItem(item, backlog ? `${item.key} added to backlog` : `${item.key} added at Ask`)
    await setTeam(item.id, team.map(t => ({ ...t, item_id: item.id })))
    onCreated(item.id)
  }
  const head = (
    <>
      <div className="label">New ask · step {step + 1} of 4</div>
      <h2 style={{ fontSize: 20, lineHeight: '26px' }}>{steps[step]}</h2>
      <div className="steps">{steps.map((s, n) => <span key={s} className={n <= step ? 'on' : ''} />)}</div>
    </>
  )
  return (
    <Drawer onClose={onClose} head={head}>
      {step === 0 && (
        <>
          <Field label="Title"><input value={it.title} onChange={e => set({ title: e.target.value })} placeholder="What the field gets" autoFocus /></Field>
          <Field label="Summary"><textarea value={it.summary} onChange={e => set({ summary: e.target.value })} placeholder="Who asked, what changes for sellers" /></Field>
          <div className="grid-2">
            <Field label="Capability"><select value={it.capability} onChange={e => set({ capability: e.target.value as Cap })}>{CAPS.map(c => <option key={c} value={c}>{CAP_LABEL[c]}</option>)}</select></Field>
            <Field label="Story arc"><select value={it.story_arc} onChange={e => set({ story_arc: e.target.value })}>{STORY_ARCS.map(a => <option key={a.name}>{a.name}</option>)}</select></Field>
            <Field label="Work type"><select value={it.work_type} onChange={e => set({ work_type: e.target.value as WorkType })}><option value="run">Run</option><option value="launch">Launch</option><option value="build">Build</option><option value="break_fix">Break-fix</option></select></Field>
            <Field label="Level"><select value={it.level ?? ''} onChange={e => set({ level: (e.target.value || null) as Level })}><option value="">None</option>{['L1', 'L2', 'L3', 'L4'].map(l => <option key={l}>{l}</option>)}</select></Field>
            <Field label="Field activation"><input type="date" value={it.field_activation ?? ''} onChange={e => set({ field_activation: e.target.value || null })} /></Field>
            <Field label="Change for the field"><select value={it.field_change} onChange={e => set({ field_change: e.target.value as FieldChange })}>{CHANGE.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
          </div>
        </>
      )}
      {step === 1 && <SponsorFields it={it} set={set} />}
      {step === 2 && <SizeQuestions size={it.size} onChange={size => set({ size })} />}
      {step === 3 && <TeamEditor item={it} team={team} setTeam={setTeamDraft} />}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {step > 0 && <button className="btn" onClick={() => setStep(step - 1)}>Back</button>}
        {step < 3 && <button className="btn primary" disabled={!canNext} onClick={() => setStep(step + 1)}>Next</button>}
        {step === 3 && <button className="btn primary" onClick={() => submit(false)}>Add at Ask</button>}
        {step === 3 && <button className="btn" onClick={() => submit(true)}>Add to backlog</button>}
      </div>
    </Drawer>
  )
}

export function SyncDrawer({ onClose, mode }: { onClose: () => void; mode: string }) {
  return (
    <Drawer onClose={onClose} head={<h2 style={{ fontSize: 20 }}>Sync with GTM HQ</h2>}>
      <div className="callout info">
        <b>Not connected in this build</b>
        <span className="small">Push and pull with GTM HQ runs through Jira. Items carry their GTM HQ or Jira key so the sync can match them once it is connected.</span>
        <span className="small">Data source right now: {mode === 'supabase' ? 'Supabase' : 'sample data saved in this browser'}.</span>
      </div>
    </Drawer>
  )
}
