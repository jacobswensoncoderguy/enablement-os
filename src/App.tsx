import { ChevronDown, FileText, Gauge, Home as HomeIcon, Kanban, Search, Users } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ARCS, launched } from './model'
import { Board } from './pages/Board'
import { Home } from './pages/Home'
import { Impact } from './pages/Impact'
import { Initiative } from './pages/Initiative'
import { Initiatives } from './pages/Initiatives'
import { Team } from './pages/Team'
import { AppProvider, useApp, useRoute } from './state'
import { store, supabase } from './store'
import type { Data } from './types'
import { Avatar, Btn, cx, inputCls, Toasts } from './ui'

const Mark = () => <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-accent text-[13px] font-bold text-white">E</span>

function Sidebar({ tab }: { tab: string }) {
  const { data, season, setSeason, me, setMe, q, setQ } = useApp()
  const s = data.seasons.find(x => x.id === season)
  const items = data.items.filter(i => i.season === season && !i.backlog)
  const active = tab === 'i' ? 'initiatives' : tab
  const meP = data.people.find(p => p.id === me)
  const nLaunched = launched(items).length, nBuild = items.filter(i => i.stop === 'build').length
  const search = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const on = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); search.current?.focus() } }
    addEventListener('keydown', on)
    return () => removeEventListener('keydown', on)
  }, [])
  const nav = [
    { key: '', href: '#/', label: 'Home', icon: HomeIcon },
    { key: 'board', href: '#/board', label: 'Board', icon: Kanban, n: items.length },
    { key: 'initiatives', href: '#/initiatives', label: 'Initiatives', icon: FileText, n: items.length },
    { key: 'impact', href: '#/impact', label: 'Impact', icon: Gauge },
    { key: 'team', href: '#/team', label: 'Team', icon: Users, n: data.people.length },
  ]
  return <aside className="sticky top-0 flex h-screen w-[232px] shrink-0 flex-col border-r border-line bg-white px-3 py-4">
    <a href="#/" className="flex items-center gap-2.5 px-2"><Mark /><span><span className="block text-[13px] font-semibold leading-4">Enablement OS</span><span className="block text-[11px] leading-4 text-muted">{s?.theme[0] ?? ''}</span></span></a>
    <label className="mt-4 flex h-8 items-center gap-2 rounded-lg border border-line bg-canvas px-2.5 text-muted focus-within:border-accent">
      <Search size={15} />
      <input ref={search} value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') location.hash = '#/initiatives' }} placeholder="Search" aria-label="Search initiatives" className="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-faint" />
      <span className="text-[11px] text-faint">⌘K</span></label>
    <nav className="mt-3 space-y-0.5">{nav.map(n => <a key={n.key} href={n.href} aria-current={active === n.key ? 'page' : undefined}
      className={cx('flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-[13px] font-medium', active === n.key ? 'bg-accent-soft text-accent' : 'text-ink-2 hover:bg-canvas')}>
      <n.icon size={16} /><span className="flex-1">{n.label}</span>{n.n !== undefined && <span className={cx('text-[11px]', active === n.key ? 'text-accent' : 'text-faint')}>{n.n}</span>}</a>)}</nav>
    <div className="mt-6 px-2.5 text-[11px] font-semibold uppercase tracking-wide text-faint">Story arcs</div>
    <ul className="mt-1.5 space-y-0.5">{ARCS.map(a => <li key={a.name}><a href="#/board" className="flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-[13px] text-ink-2 hover:bg-canvas">
      <span className="size-2 rounded-full" style={{ background: a.color }} /><span className="flex-1">{a.name}</span><span className="text-[11px] text-faint">{items.filter(i => i.story_arc === a.name).length}</span></a></li>)}</ul>
    <div className="flex-1" />
    {s && <div className="rounded-xl border border-line bg-canvas p-3">
      <label className="relative flex items-center gap-1 text-[13px] font-semibold">{s.name}<ChevronDown size={13} className="text-muted" />
        <select aria-label="Season" value={season} onChange={e => setSeason(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0">
          {data.seasons.map(x => <option key={x.id} value={x.id}>{x.name} · {x.span}</option>)}</select></label>
      <div className="mt-0.5 text-[11px] text-muted">{s.span}</div>
      <a href="#/impact" className="mt-1 block text-[11px] text-ink-2 hover:text-accent">{nLaunched} activated · {nBuild} in Plan &amp; Build</a>
    </div>}
    <label className="relative mt-3 flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-canvas">
      <Avatar person={meP} size={28} />
      <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-semibold">{meP?.name ?? 'Pick a person'}</span><span className="block truncate text-[11px] text-muted">{meP?.title ?? ''}</span></span>
      <ChevronDown size={15} className="text-muted" />
      <select aria-label="Viewing as" value={me} onChange={async e => { if (e.target.value === '__reset') { await store.reset(); location.reload() } else setMe(e.target.value) }} className="absolute inset-0 cursor-pointer opacity-0">
        {data.people.map(p => <option key={p.id} value={p.id}>View as {p.name}</option>)}
        {store.mode === 'local' && <option value="__reset">Reset sample data</option>}
      </select>
    </label>
  </aside>
}

function Shell() {
  const [tab, id] = useRoute()
  const page = tab === 'board' ? <Board /> : tab === 'initiatives' ? <Initiatives /> : tab === 'i' && id ? <Initiative id={id} /> : tab === 'impact' ? <Impact /> : tab === 'team' ? <Team /> : <Home />
  return <div className="flex min-h-screen bg-canvas text-ink">
    <Sidebar tab={tab ?? ''} />
    <main className="min-w-0 flex-1 px-8 py-7">{page}</main>
    <Toasts />
  </div>
}

function Login() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState<string | null>(null)
  return <div className="grid min-h-screen place-items-center bg-canvas">
    <div className="w-[380px] rounded-2xl border border-line bg-white p-7">
      <div className="mb-5 flex items-center gap-2"><Mark /><span className="text-[15px] font-bold">Enablement OS</span></div>
      {sent ? <p className="text-sm">{sent}</p> : <form className="space-y-3" onSubmit={async e => {
        e.preventDefault()
        const { error } = await supabase!.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } })
        setSent(error ? error.message : 'Check your email for a sign-in link.')
      }}>
        <label className="block text-xs font-semibold text-gray-700">Work email<input type="email" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" className={cx(inputCls, 'mt-1')} /></label>
        <Btn kind="primary" className="w-full py-2">Email me a sign-in link</Btn>
      </form>}
    </div>
  </div>
}

export default function App() {
  const [authed, setAuthed] = useState(!supabase)
  const [data, setData] = useState<Data | null>(null)
  const [err, setErr] = useState<string | null>(null)
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data: s }) => setAuthed(!!s.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setAuthed(!!s))
    return () => sub.subscription.unsubscribe()
  }, [])
  const reload = useCallback(() => store.load().then(d => { setData(d); setErr(null) }, e => setErr(String(e.message ?? e))), [])
  useEffect(() => { if (authed) reload() }, [authed, reload])

  if (!authed) return <Login />
  if (err) return <div className="grid min-h-screen place-items-center"><div className="text-center"><p className="font-semibold">Couldn't load data</p><p className="text-sm text-muted">{err}</p><Btn className="mt-3" onClick={reload}>Try again</Btn></div></div>
  if (!data) return <div className="grid min-h-screen place-items-center text-sm text-muted">Loading</div>
  return <AppProvider initial={data}><Shell /></AppProvider>
}
