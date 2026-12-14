import { useMemo, useState } from 'react'
import { useApp } from './ctx'
import {
  BUDGET, CAP_LABEL, GATE_AFTER, GATE_LABEL, READINESS, STEP_LABEL, STOPS, STOP_LABEL, WIP_LIMITS,
  cycleTimes, daysBetween, decidingStep, gateBlocker, impactScore, itemPoints, median, missingChecks, pareto,
  personLoad, pickQuadrant, rankItems, sizeFactor, sponsorLabel,
} from './logic'
import { STORY_ARCS } from './seed'
import type { Cap, Item, Stop } from './types'
import { CapTag, Ladder, Meter, PickPill, Pill, capColor, fmtDate, fmtMoney, fmtMonth, today } from './ui'

type Tone = 'danger' | 'warn'
interface Decision { key: string; title: string; why: string; tone: Tone; action: string; go: () => void }

function useDecisions(): Decision[] {
  const { data, season, seasonItems, openItem } = useApp()
  return useMemo(() => {
    const out: Decision[] = []
    const now = today()
    for (const i of seasonItems) {
      if (i.stop === 'ask') {
        const miss = missingChecks(i)
        const days = daysBetween(i.stop_entered_at, now)
        if (miss.length) out.push({ key: i.id, title: i.title, why: `Missing ${miss.join(', ').toLowerCase()} · at Ask ${days} days`, tone: 'danger', action: 'Open item', go: () => openItem(i.id) })
      }
      if (i.stop === 'plan' && !i.gates.go && i.field_activation && daysBetween(now, i.field_activation) <= 45) {
        out.push({ key: i.id + 'go', title: i.title, why: `Go / no-go not passed · activates ${fmtDate(i.field_activation)}`, tone: 'warn', action: 'Open item', go: () => openItem(i.id) })
      }
    }
    for (const p of data.people) {
      const load = personLoad(p.id, season.id, data.items, data.assignments)
      const cap = p.on_leave ? 0 : p.capacity
      if (load > cap) out.push({ key: p.id, title: `${p.name} over budget`, why: p.on_leave ? `On leave with ${load} points assigned` : `${load} of ${cap} points this season`, tone: 'warn', action: 'See capacity', go: () => { location.hash = '#/team/capacity' } })
    }
    for (const s of STOPS) {
      const lim = WIP_LIMITS[s]
      const n = seasonItems.filter(i => i.stop === s).length
      if (lim && n > lim) out.push({ key: 'wip' + s, title: `${STOP_LABEL[s]} is over its limit`, why: `${n} items against a limit of ${lim}. Finish or pause before pulling more in.`, tone: 'danger', action: 'Open board', go: () => { location.hash = '#/journey/board' } })
    }
    return out.sort((a, b) => (a.tone === b.tone ? 0 : a.tone === 'danger' ? -1 : 1))
  }, [data, season, seasonItems, openItem])
}

function Flow() {
  const { seasonItems } = useApp()
  return (
    <div className="stops">
      {STOPS.map(s => {
        const n = seasonItems.filter(i => i.stop === s).length
        const lim = WIP_LIMITS[s]
        const over = lim != null && n > lim
        return (
          <a key={s} className={`stop ${over ? 'over' : ''}`} href="#/journey/board">
            <span className="label">{STOP_LABEL[s]}</span>
            <span className={`big ${over ? 'danger' : ''}`}>{n}</span>
            <span className={`small ${over ? 'danger' : 'muted'}`}>{lim ? `limit ${lim}` : 'no limit'}</span>
          </a>
        )
      })}
    </div>
  )
}

function CapMix({ items }: { items: Item[] }) {
  const { data } = useApp()
  const totals = new Map<Cap, number>()
  for (const i of items) totals.set(i.capability, (totals.get(i.capability) ?? 0) + itemPoints(i, data.assignments))
  const entries = (Object.keys(CAP_LABEL) as Cap[]).map(c => [c, totals.get(c) ?? 0] as const).filter(e => e[1] > 0)
  const sum = entries.reduce((s, e) => s + e[1], 0) || 1
  return (
    <>
      <div className="stack" role="img" aria-label="Points by capability">
        {entries.map(([c, v]) => <span key={c} style={{ flex: v / sum, background: capColor(c) }} />)}
      </div>
      <div className="legend">
        {entries.map(([c, v]) => <span key={c}><i className="sq" style={{ background: capColor(c) }} />{CAP_LABEL[c]} <b className="num">{v}</b></span>)}
      </div>
    </>
  )
}

export function Home() {
  const { data, season, seasonItems } = useApp()
  const decisions = useDecisions()
  const revenue = seasonItems.reduce((s, i) => s + (i.revenue_number ?? 0), 0)
  const used = data.people.reduce((s, p) => s + personLoad(p.id, season.id, data.items, data.assignments), 0)
  const capacity = data.people.reduce((s, p) => s + (p.on_leave ? 0 : p.capacity), 0)
  const cycle = median(cycleTimes(data.items))
  return (
    <main>
      <div>
        <div className="label">{season.name} · {season.span}</div>
        <h1>{decisions.length ? `${decisions.length} ${decisions.length === 1 ? 'thing needs' : 'things need'} a decision` : 'Nothing needs a decision'}</h1>
      </div>
      <div className="row cols-home">
        <section className="panel hide-sm">
          <h2>Season outcomes</h2>
          {season.outcomes.map((o, n) => <div key={o} style={{ display: 'flex', gap: 12 }}><span className="num muted">{n + 1}</span>{o}</div>)}
          <div className="small">Theme: {season.theme.map(c => CAP_LABEL[c]).join(' and ')}</div>
        </section>
        <section className="panel stat"><span className="label">Revenue number</span><span className="big">{fmtMoney(revenue)}</span><span className="small">Sum of sponsor numbers on season items</span></section>
        <section className="panel stat"><span className="label">Points used</span><span className={`big ${used > capacity ? 'danger' : ''}`}>{used}/{capacity}</span><span className="small">{data.people.filter(p => !p.on_leave).length} people available × {BUDGET}</span></section>
        <section className="panel stat"><span className="label">Median cycle</span><span className="big">{cycle == null ? 'None' : `${cycle} d`}</span><span className="small">Ask to Live, all finished items</span></section>
      </div>
      <div className="row cols-dec">
        <section className="panel">
          <div className="panel-head"><h2>Needs a decision</h2><span className="num danger">{decisions.length}</span></div>
          <div className="list">
            {decisions.map(d => (
              <div key={d.key} className="list-row">
                <div className="grow"><div className="title">{d.title}</div><div className={`small ${d.tone}`}>{d.why}</div></div>
                <button className="btn sm" onClick={d.go}>{d.action}</button>
              </div>
            ))}
            {!decisions.length && <div className="list-row small">Everything is moving. Nothing is waiting on a person.</div>}
          </div>
        </section>
        <section className="panel">
          <h2>Where the work is</h2>
          <div className="small">Items at each stop against its work-in-progress limit</div>
          <Flow />
        </section>
      </div>
      <section className="panel">
        <h2>Points by platform capability</h2>
        <CapMix items={seasonItems} />
      </section>
    </main>
  )
}

export function MyWork() {
  const { data, season, openItem } = useApp()
  const [pid, setPid] = useState(() => localStorage.getItem('eos-me') ?? data.people[0]?.id)
  const person = data.people.find(p => p.id === pid) ?? data.people[0]
  const mine = data.assignments.filter(a => a.person_id === person.id)
  const items = mine.map(a => ({ a, i: data.items.find(x => x.id === a.item_id) })).filter((x): x is { a: typeof x.a; i: Item } => !!x.i && x.i.season === season.id && !x.i.backlog)
  const load = personLoad(person.id, season.id, data.items, data.assignments)
  const cap = person.on_leave ? 0 : person.capacity
  return (
    <main>
      <div className="row cols-2">
        <label className="field"><span className="label">Person</span>
          <select value={person.id} onChange={e => { setPid(e.target.value); localStorage.setItem('eos-me', e.target.value) }}>
            {data.people.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        <div className="panel">
          <div className="panel-head"><h2>{person.name}</h2><span className="small">{person.title}</span><span className="spacer" /><span className={`num ${load > cap ? 'danger' : ''}`}>{load} / {cap}</span></div>
          <Meter value={load} max={cap} />
          {person.on_leave && <div className="small warn">On leave this season. Any assigned points count as over budget.</div>}
        </div>
      </div>
      {STOPS.filter(s => items.some(x => x.i.stop === s)).map(s => (
        <section key={s} className="panel">
          <h2>{STOP_LABEL[s]}</h2>
          <div className="list">
            {items.filter(x => x.i.stop === s).map(({ a, i }) => (
              <div key={i.id} className="list-row click" onClick={() => openItem(i.id)}>
                <div className="grow"><div className="title ellipsis">{i.title}</div><div className="small"><span className="key">{i.key}</span> · {a.role[0].toUpperCase() + a.role.slice(1)} · activates {fmtDate(i.field_activation)}</div></div>
                <CapTag cap={i.capability} />
                <span className="num">{itemPoints({ ...i }, [a])} pts</span>
              </div>
            ))}
          </div>
        </section>
      ))}
      {!items.length && <div className="panel small">No work assigned this season.</div>}
    </main>
  )
}

export function Board() {
  const { seasonItems, openItem } = useApp()
  const now = today()
  return (
    <main>
      <div className="board">
        {STOPS.map(s => {
          const list = seasonItems.filter(i => i.stop === s)
          const lim = WIP_LIMITS[s]
          const over = lim != null && list.length > lim
          return (
            <section key={s} className={`col ${over ? 'over' : ''}`} aria-label={STOP_LABEL[s]}>
              <div className="col-head"><h3>{STOP_LABEL[s]}</h3><span className={`num small ${over ? 'danger' : ''}`}>{list.length}{lim ? ` / ${lim}` : ''}</span></div>
              {list.map(i => {
                const block = gateBlocker(i)
                const days = daysBetween(i.stop_entered_at, now)
                return (
                  <button key={i.id} className="card" onClick={() => openItem(i.id)}>
                    <div className="key">{i.key}{i.external_key ? ` · ${i.external_key}` : ''}</div>
                    <div className="title">{i.title}</div>
                    <CapTag cap={i.capability} />
                    {(s === 'build' || s === 'live') && <Ladder value={i.readiness} />}
                    <div className="card-foot">
                      <span className="small">{sponsorLabel(i.sponsor_level)} · {days} d here</span>
                      {s !== 'closed' && (block ? <Pill tone={i.stop === 'ask' && missingChecks(i).length ? 'danger' : 'neutral'}>Gate open</Pill> : <Pill tone="ok">Ready to move</Pill>)}
                    </div>
                  </button>
                )
              })}
              {GATE_AFTER[s] && <div className="gate-line">{GATE_LABEL[GATE_AFTER[s]!].toUpperCase()} →</div>}
            </section>
          )
        })}
      </div>
    </main>
  )
}

function PickChart({ items, onOpen }: { items: Item[]; onOpen: (id: string) => void }) {
  // x: size factor 1-4 (effort), y: impact 0-11. Split at factor 3 and impact 6.
  const W = 480, H = 400, pad = 8
  const x = (f: number) => pad + ((f - 0.5) / 4) * (W - 2 * pad)
  const y = (s: number) => H - pad - ((s + 0.5) / 12) * (H - 2 * pad)
  const placed = new Map<string, number>()
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="PICK chart">
      <rect x="0" y="0" width={W} height={H} rx="8" fill="#F9FAFB" />
      <line x1={x(2.5)} x2={x(2.5)} y1="0" y2={H} stroke="#D0D5DD" />
      <line x1="0" x2={W} y1={y(5.5)} y2={y(5.5)} stroke="#D0D5DD" />
      {[['IMPLEMENT', 12, 22, '#0E7C70'], ['CHALLENGE', x(2.5) + 12, 22, '#667085'], ['POSSIBLE', 12, y(5.5) + 22, '#667085'], ['KILL', x(2.5) + 12, y(5.5) + 22, '#B42318']].map(([t, tx, ty, c]) => (
        <text key={t as string} x={tx as number} y={ty as number} fontSize="11" fontWeight="600" letterSpacing=".6" fill={c as string}>{t}</text>
      ))}
      <text x={W - 10} y={H - 10} fontSize="11" textAnchor="end" fill="#667085">More effort →</text>
      <text x="10" y={H / 2} fontSize="11" fill="#667085" transform={`rotate(-90 10 ${H / 2})`} textAnchor="middle">More impact →</text>
      {items.map(i => {
        const k = `${sizeFactor(i.size)}-${impactScore(i)}`
        const n = placed.get(k) ?? 0
        placed.set(k, n + 1)
        const cx = x(sizeFactor(i.size)) + (n % 3) * 20 - 20, cy = y(impactScore(i)) + Math.floor(n / 3) * 20
        return (
          <g key={i.id} onClick={() => onOpen(i.id)} style={{ cursor: 'pointer' }}>
            <title>{`${i.key} ${i.title}: impact ${impactScore(i)}, size ×${sizeFactor(i.size)}`}</title>
            <circle cx={cx} cy={cy} r="11" fill={capColor(i.capability)} />
            <text x={cx} y={cy + 4} fontSize="9" textAnchor="middle" fill="#fff" fontFamily="IBM Plex Mono, monospace">{i.key.slice(3)}</text>
          </g>
        )
      })}
    </svg>
  )
}

export function Intake() {
  const { seasonItems, season, openItem, newAsk } = useApp()
  const queue = rankItems(seasonItems.filter(i => i.stop === 'ask' || i.stop === 'size' || i.stop === 'plan'), season.theme)
  return (
    <main>
      <div className="row cols-intake">
        <section className="panel pick">
          <h2>Impact against effort</h2>
          <div className="small">PICK chart. Impact from the ranking factors, effort from the size factor. Tap a dot to open it.</div>
          <PickChart items={queue} onOpen={openItem} />
          <div className="small muted">Scoring is a proposal for you to confirm: sponsor (exec 3, senior 2) + commercial 2 + change for the field (3/2/1) + level (L1 3 to L4 0). High impact is 6 or more of 11; high effort is size ×3 or more.</div>
        </section>
        <section className="panel tight">
          <div className="panel-head" style={{ padding: '16px 20px' }}><h2>Ranked queue</h2><span className="spacer" /><button className="btn sm primary" onClick={newAsk}>+ New ask</button></div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>#</th><th>Item</th><th className="hide-sm">Capability</th><th>Sponsor</th><th className="hide-sm">Level</th><th>Size</th><th>PICK</th><th className="hide-sm">Ahead of next by</th></tr></thead>
              <tbody>
                {queue.map((i, n) => {
                  const next = queue[n + 1]
                  const step = next ? decidingStep(i, next, season.theme) : 0
                  return (
                    <tr key={i.id} className="click" onClick={() => openItem(i.id)}>
                      <td className="num muted">{n + 1}</td>
                      <td><div className="title">{i.title}</div><div className="key">{i.key} · {STOP_LABEL[i.stop]}</div></td>
                      <td className="hide-sm"><CapTag cap={i.capability} /></td>
                      <td className={i.sponsor_level ? '' : 'danger'}>{sponsorLabel(i.sponsor_level)}</td>
                      <td className="num hide-sm">{i.level ?? 'None'}</td>
                      <td className="num">×{sizeFactor(i.size)}</td>
                      <td><PickPill q={pickQuadrant(i)} /></td>
                      <td className="small hide-sm">{next ? `${step}. ${STEP_LABEL[step] || 'Tie'}` : ''}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="small" style={{ padding: '12px 20px' }}>Order: sponsor level, commercial, season theme, change for the field, level, earliest activation, smaller size.</div>
        </section>
      </div>
    </main>
  )
}

export function Backlog() {
  const { data, openItem, saveItem } = useApp()
  const list = data.items.filter(i => i.backlog)
  return (
    <main>
      <section className="panel">
        <div className="panel-head"><h2>Backlog</h2><span className="small">Asks parked until a season has room or a sponsor steps in</span></div>
        <div className="list">
          {list.map(i => (
            <div key={i.id} className="list-row">
              <div className="grow click" onClick={() => openItem(i.id)} style={{ cursor: 'pointer' }}><div className="title">{i.title}</div><div className="small"><span className="key">{i.key}</span> · {sponsorLabel(i.sponsor_level)} sponsor · size ×{sizeFactor(i.size)}</div></div>
              <CapTag cap={i.capability} />
              <button className="btn sm" onClick={() => saveItem({ ...i, backlog: false }, `${i.key} is back at ${STOP_LABEL[i.stop]}`)}>Bring back</button>
            </div>
          ))}
          {!list.length && <div className="list-row small">Backlog is empty.</div>}
        </div>
      </section>
    </main>
  )
}

export function Releases() {
  const { seasonItems, openItem } = useApp()
  const months = [...new Set(seasonItems.map(i => i.release_month).filter((m): m is string => !!m))].sort()
  return (
    <main>
      {months.map(m => {
        const list = seasonItems.filter(i => i.release_month === m)
        const ready = list.filter(i => i.readiness >= 4).length
        return (
          <section key={m} className="panel">
            <div className="panel-head"><h2>{fmtMonth(m)} release</h2><span className="spacer" /><span className="small">{ready} of {list.length} at Do or Prove</span></div>
            <div className="list">
              {list.map(i => (
                <div key={i.id} className="list-row click" onClick={() => openItem(i.id)}>
                  <div className="grow"><div className="title ellipsis">{i.title}</div><div className="small"><span className="key">{i.key}</span> · {STOP_LABEL[i.stop]} · activates {fmtDate(i.field_activation)}</div></div>
                  <div style={{ width: 260, maxWidth: '100%' }}><Ladder value={i.readiness} /></div>
                </div>
              ))}
            </div>
          </section>
        )
      })}
      <div className="small">Readiness ladder: {READINESS.slice(1).join(', ')}.</div>
    </main>
  )
}

export function Roadmap() {
  const { data, openItem } = useApp()
  return (
    <main>
      <div className="row cols-2">
        {data.seasons.map(s => {
          const items = data.items.filter(i => i.season === s.id && !i.backlog)
          return (
            <section key={s.id} className="panel">
              <div className="panel-head"><h2>{s.name}</h2><span className="small">{s.span} · theme {s.theme.map(c => CAP_LABEL[c]).join(', ')}</span></div>
              {(Object.keys(CAP_LABEL) as Cap[]).filter(c => items.some(i => i.capability === c)).map(c => (
                <div key={c} style={{ display: 'grid', gap: 6 }}>
                  <CapTag cap={c} />
                  {items.filter(i => i.capability === c).map(i => (
                    <div key={i.id} className="small" style={{ cursor: 'pointer', paddingLeft: 4 }} onClick={() => openItem(i.id)}><span className="key">{i.key}</span> {i.title} · {STOP_LABEL[i.stop]}</div>
                  ))}
                </div>
              ))}
            </section>
          )
        })}
      </div>
    </main>
  )
}

export function StoryArcs() {
  const { data, seasonItems } = useApp()
  return (
    <main>
      <div className="row cols-2">
        {STORY_ARCS.map(a => {
          const items = seasonItems.filter(i => i.story_arc === a.name)
          const pts = items.reduce((s, i) => s + itemPoints(i, data.assignments), 0)
          const owner = data.people.find(p => p.id === a.owner)
          return (
            <section key={a.name} className="panel">
              <div className="panel-head"><h2>{a.name}</h2><span className="spacer" /><span className="num">{pts} pts</span></div>
              <div className="small">Owner: {owner?.name ?? 'None'} · {items.length} items this season</div>
              <div className="stops" style={{ gridTemplateColumns: 'repeat(6, 1fr)' }}>
                {STOPS.map(s => <div key={s} className="stop"><span className="label">{STOP_LABEL[s]}</span><span className="num">{items.filter(i => i.stop === s).length}</span></div>)}
              </div>
            </section>
          )
        })}
      </div>
    </main>
  )
}

export function Capacity() {
  const { data, season, savePerson } = useApp()
  const rows = data.people.map(p => ({ p, load: personLoad(p.id, season.id, data.items, data.assignments), cap: p.on_leave ? 0 : p.capacity }))
  return (
    <main>
      <section className="panel tight">
        <div className="panel-head" style={{ padding: '16px 20px' }}><h2>Capacity · {season.name}</h2><span className="small">{BUDGET} points per person per season. Lead 5, Core 3, Consult 1, times the size factor.</span></div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Person</th><th>Load</th><th style={{ width: '40%' }}>Budget</th><th>On leave</th></tr></thead>
            <tbody>
              {rows.map(({ p, load, cap }) => (
                <tr key={p.id}>
                  <td><div className="title">{p.name}</div><div className="small">{p.title}</div></td>
                  <td className={`num ${load > cap ? 'danger' : ''}`}>{load} / {cap}</td>
                  <td><Meter value={load} max={cap} /></td>
                  <td><label className="check"><input type="checkbox" checked={p.on_leave} onChange={e => savePerson({ ...p, on_leave: e.target.checked })} /><span className="small">{p.on_leave ? 'Yes' : 'No'}</span></label></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  )
}

function ParetoChart({ rows, unit }: { rows: { label: string; value: number; cum: number }[]; unit: string }) {
  const W = 640, rowH = 30, H = rows.length * rowH + 24, labelW = 170, max = Math.max(1, ...rows.map(r => r.value))
  const bx = (v: number) => (v / max) * (W - labelW - 110)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Pareto chart" style={{ width: '100%', height: 'auto' }}>
      {rows.map((r, n) => (
        <g key={r.label} transform={`translate(0 ${n * rowH})`}>
          <text x="0" y="19" fontSize="12" fill="#475467">{r.label}</text>
          <rect x={labelW} y="6" width={Math.max(2, bx(r.value))} height="18" rx="3" fill={n === 0 || r.cum <= 80 ? '#0E7C70' : '#D0D5DD'} />
          <text x={labelW + bx(r.value) + 6} y="19" fontSize="12" fill="#101828" fontFamily="IBM Plex Mono, monospace">{r.value} {unit}</text>
          <text x={W} y="19" fontSize="12" textAnchor="end" fill="#667085" fontFamily="IBM Plex Mono, monospace">{r.cum}%</text>
        </g>
      ))}
    </svg>
  )
}

export function Readout() {
  const { data, seasonItems } = useApp()
  const byArc = pareto(STORY_ARCS.map(a => [a.name, seasonItems.filter(i => i.story_arc === a.name).reduce((s, i) => s + itemPoints(i, data.assignments), 0)]))
  const flagCounts = new Map<string, number>()
  for (const i of data.items) for (const f of i.flags) flagCounts.set(f, (flagCounts.get(f) ?? 0) + 1)
  const byFlag = pareto([...flagCounts.entries()])
  const times = cycleTimes(data.items)
  const live = data.items.filter(i => i.live_at)
  const months = new Map<string, number>()
  for (const i of live) months.set(i.live_at!.slice(0, 7), (months.get(i.live_at!.slice(0, 7)) ?? 0) + 1)
  return (
    <main>
      <div className="row cols-home">
        <section className="panel hide-sm"><h2>Season readout</h2><div className="small">What moved, where the points went, and what slowed work down. Green bars are the few groups that make up about 80% of the total (Pareto).</div></section>
        <section className="panel stat"><span className="label">Finished</span><span className="big">{live.length}</span><span className="small">Items that reached Live</span></section>
        <section className="panel stat"><span className="label">Median cycle</span><span className="big">{median(times) ?? 'None'} d</span><span className="small">Ask to Live</span></section>
        <section className="panel stat"><span className="label">Per month</span><span className="big">{[...months.values()].join(' · ') || 'None'}</span><span className="small">Throughput by month went live</span></section>
      </div>
      <div className="row cols-2">
        <section className="panel"><h2>Points by story arc</h2><ParetoChart rows={byArc} unit="pts" /></section>
        <section className="panel"><h2>What slowed work down</h2><ParetoChart rows={byFlag} unit="items" /><div className="small">Causes noted on items. Fix the top one or two first.</div></section>
      </div>
      <section className="panel sources">
        <h3>Methods used</h3>
        <span>Ranking, gates, sizing and points: Jake's Enablement Framework v2.</span>
        <span>PICK chart: <a href="https://phf.org/tools-resources/pick-chart/" target="_blank" rel="noreferrer">Public Health Foundation</a>, <a href="https://en.wikipedia.org/wiki/PICK_chart" target="_blank" rel="noreferrer">overview</a>.</span>
        <span>Smaller size wins ties, Cost of Delay: <a href="https://framework.scaledagile.com/wsjf/" target="_blank" rel="noreferrer">SAFe WSJF</a>.</span>
        <span>Work-in-progress limits and cycle time: <a href="https://www.pmi.org/disciplined-agile/developer/practice-controlling-work-in-process" target="_blank" rel="noreferrer">PMI Disciplined Agile</a>, <a href="https://www.infoq.com/articles/how-kanban-works" target="_blank" rel="noreferrer">InfoQ on Kanban</a>.</span>
        <span>Pareto chart: <a href="https://asq.org/quality-resources/pareto" target="_blank" rel="noreferrer">ASQ</a>.</span>
      </section>
    </main>
  )
}

export const STOP_OPTIONS: Stop[] = STOPS
