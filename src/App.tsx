import { useCallback, useEffect, useMemo, useState } from 'react'
import { AppCtx, type Ctx } from './ctx'
import { ItemDrawer, NewAskDrawer, SyncDrawer } from './drawers'
import { store, supabase } from './store'
import type { Assignment, Data, Item, Person } from './types'
import { Backlog, Board, Capacity, Home, Intake, MyWork, Readout, Releases, Roadmap, StoryArcs } from './views'

const TABS: [string, string][] = [['home', 'Home'], ['mywork', 'My work'], ['journey', 'Journey'], ['releases', 'Releases'], ['team', 'Team'], ['readout', 'Readout']]
const SUBS: Record<string, [string, string][]> = {
  journey: [['board', 'Board'], ['intake', 'Intake'], ['backlog', 'Backlog']],
  releases: [['monthly', 'Monthly releases'], ['roadmap', 'Roadmap']],
  team: [['arcs', 'Story arcs'], ['capacity', 'Capacity']],
}

function useRoute(): [string, string] {
  const read = () => {
    const [, tab = 'home', sub = ''] = location.hash.split('/')
    const t = TABS.some(x => x[0] === tab) ? tab : 'home'
    return [t, sub || (SUBS[t]?.[0][0] ?? '')] as [string, string]
  }
  const [r, setR] = useState(read)
  useEffect(() => {
    const on = () => { setR(read()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return r
}

function Login() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState<string | null>(null)
  return (
    <div className="panel login">
      <div className="logo" style={{ color: 'var(--text)' }}><span className="mark" style={{ color: '#fff' }}>EO</span>Enablement OS</div>
      {sent ? <div className="small">{sent}</div> : (
        <form onSubmit={async e => { e.preventDefault(); const { error } = await supabase!.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } }); setSent(error ? error.message : 'Check your email for a sign-in link.') }} style={{ display: 'grid', gap: 12 }}>
          <label className="field"><span className="label">Work email</span><input type="email" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" /></label>
          <button className="btn primary">Email me a sign-in link</button>
        </form>
      )}
    </div>
  )
}

export default function App() {
  const [tab, sub] = useRoute()
  const [data, setData] = useState<Data | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [authed, setAuthed] = useState(!supabase)
  const [seasonId, setSeasonId] = useState('s1')
  const [itemId, setItemId] = useState<string | null>(null)
  const [drawer, setDrawer] = useState<'new' | 'sync' | null>(null)
  const [toastMsg, setToast] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [armReset, setArmReset] = useState(false)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data: s }) => setAuthed(!!s.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setAuthed(!!s))
    return () => sub.subscription.unsubscribe()
  }, [])
  const reload = useCallback(() => store.load().then(d => { setData(d); setErr(null) }, e => setErr(String(e.message ?? e))), [])
  useEffect(() => { if (authed) reload() }, [authed, reload])

  const toast = useCallback((m: string) => { setToast(m); window.setTimeout(() => setToast(t => (t === m ? null : t)), 2600) }, [])
  const guard = useCallback(async (fn: () => Promise<void>, msg?: string) => {
    try { await fn(); await reload(); if (msg) toast(msg) } catch (e) { toast(`Not saved: ${(e as Error).message}`) }
  }, [reload, toast])

  const ctx: Ctx | null = useMemo(() => {
    if (!data) return null
    const season = data.seasons.find(s => s.id === seasonId) ?? data.seasons[0]
    return {
      data, season,
      seasonItems: data.items.filter(i => i.season === season.id && !i.backlog),
      openItem: (id: string) => { setDrawer(null); setItemId(id) },
      newAsk: () => { setItemId(null); setDrawer('new') },
      saveItem: (item: Item, msg?: string) => guard(() => store.saveItem(item), msg),
      setTeam: (id: string, team: Assignment[]) => guard(() => store.setTeam(id, team), 'Team saved'),
      savePerson: (p: Person) => guard(() => store.savePerson(p), 'Saved'),
      toast,
    }
  }, [data, seasonId, guard, toast])

  if (!authed) return <Login />
  if (err) return <div className="panel login"><b>Couldn't load data</b><span className="small">{err}</span><button className="btn" onClick={reload}>Try again</button></div>
  if (!ctx) return <div className="panel login small">Loading…</div>

  const hits = q.trim().length > 1 ? ctx.data.items.filter(i => {
    const s = q.toLowerCase()
    const people = ctx.data.assignments.filter(a => a.item_id === i.id).map(a => ctx.data.people.find(p => p.id === a.person_id)?.name ?? '')
    return [i.title, i.key, i.external_key ?? '', i.sponsor_name ?? '', ...people].some(v => v.toLowerCase().includes(s))
  }).slice(0, 8) : []

  const view = (() => {
    if (tab === 'mywork') return <MyWork />
    if (tab === 'journey') return sub === 'intake' ? <Intake /> : sub === 'backlog' ? <Backlog /> : <Board />
    if (tab === 'releases') return sub === 'roadmap' ? <Roadmap /> : <Releases />
    if (tab === 'team') return sub === 'capacity' ? <Capacity /> : <StoryArcs />
    if (tab === 'readout') return <Readout />
    return <Home />
  })()

  return (
    <AppCtx.Provider value={ctx}>
      <header className="topbar">
        <a href="#/home" className="logo" style={{ color: '#fff', textDecoration: 'none' }}><span className="mark">EO</span><span className="name">Enablement OS</span></a>
        <select className="season-select" value={ctx.season.id} onChange={e => setSeasonId(e.target.value)} aria-label="Season">
          {ctx.data.seasons.map(s => <option key={s.id} value={s.id}>{s.name} · {s.span}</option>)}
        </select>
        <div className="search">
          <input type="search" placeholder="Search items, people, GTM keys" value={q} onChange={e => setQ(e.target.value)} aria-label="Search" />
          {hits.length > 0 && (
            <div className="search-results">
              {hits.map(i => <button key={i.id} onClick={() => { setQ(''); ctx.openItem(i.id) }}><span className="key">{i.key}</span><span className="ellipsis">{i.title}</span></button>)}
            </div>
          )}
        </div>
        <button className="sync" onClick={() => setDrawer('sync')}>{store.mode === 'supabase' ? 'Live data' : 'Sample data'} · GTM HQ sync off</button>
        <button className="btn primary" onClick={ctx.newAsk}>+ New ask</button>
      </header>
      <nav className="tabs">{TABS.map(([k, l]) => <a key={k} href={`#/${k}`} className={tab === k ? 'on' : ''}>{l}</a>)}</nav>
      {SUBS[tab] && (
        <nav className="subnav"><h2>{TABS.find(t => t[0] === tab)?.[1]}</h2>{SUBS[tab].map(([k, l]) => <a key={k} href={`#/${tab}/${k}`} className={`seg ${sub === k ? 'on' : ''}`}>{l}</a>)}</nav>
      )}
      {view}
      <nav className="bottombar">{TABS.map(([k, l]) => <a key={k} href={`#/${k}`} className={tab === k ? 'on' : ''}><i />{l}</a>)}</nav>
      {itemId && <ItemDrawer key={itemId} id={itemId} onClose={() => setItemId(null)} />}
      {drawer === 'new' && <NewAskDrawer onClose={() => setDrawer(null)} onCreated={id => { setDrawer(null); setItemId(id) }} />}
      {drawer === 'sync' && <SyncDrawer mode={store.mode} onClose={() => setDrawer(null)} />}
      {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
      {store.mode === 'local' && tab === 'home' && (
        <div style={{ textAlign: 'center', padding: '0 0 calc(96px + env(safe-area-inset-bottom,0px))' }}>
          <button className="btn ghost sm" onClick={() => { if (!armReset) { setArmReset(true); return } setArmReset(false); guard(() => store.reset(), 'Sample data reset') }}>{armReset ? 'Tap again to reset sample data' : 'Reset sample data'}</button>
        </div>
      )}
    </AppCtx.Provider>
  )
}
