import { BarChart3, FileText, Gauge, Home as HomeIcon, Kanban, RotateCcw, Users } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { ARCS } from './model'
import { Board } from './pages/Board'
import { Home } from './pages/Home'
import { Impact } from './pages/Impact'
import { Initiative } from './pages/Initiative'
import { Initiatives } from './pages/Initiatives'
import { Team } from './pages/Team'
import { AppProvider, useApp, useRoute } from './state'
import { store, supabase } from './store'
import type { Data } from './types'
import { Btn, cx, inputCls, Toasts } from './ui'

const NAV = [
  { href: '#/', key: '', label: 'Home', icon: HomeIcon },
  { href: '#/board', key: 'board', label: 'Board', icon: Kanban },
  { href: '#/initiatives', key: 'initiatives', label: 'Initiatives', icon: FileText },
  { href: '#/impact', key: 'impact', label: 'Impact', icon: Gauge },
  { href: '#/team', key: 'team', label: 'Team', icon: Users },
]

function Sidebar({ tab }: { tab: string }) {
  const { data, season, me, setMe } = useApp()
  const s = data.seasons.find(x => x.id === season)
  const active = tab === 'i' ? 'initiatives' : tab
  return <aside className="sticky top-0 flex h-screen w-[232px] shrink-0 flex-col border-r border-line bg-white px-3 py-4">
    <a href="#/" className="mb-6 flex items-center gap-2 px-2"><span className="grid size-7 place-items-center rounded-lg bg-accent text-white"><BarChart3 size={16} /></span><span className="text-[15px] font-bold tracking-tight">Enablement OS</span></a>
    <nav className="space-y-0.5">{NAV.map(n => <a key={n.key} href={n.href} className={cx('flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-semibold', active === n.key ? 'bg-accent-soft text-accent' : 'text-gray-600 hover:bg-cell')}><n.icon size={16} />{n.label}</a>)}</nav>
    <div className="mt-7 px-2.5 text-[11px] font-semibold uppercase tracking-wide text-muted">Story arcs</div>
    <ul className="mt-2 space-y-0.5">{ARCS.map(a => <li key={a.name} className="flex items-center gap-2.5 px-2.5 py-1.5 text-[13px] text-gray-600"><span className="size-2 rounded-full" style={{ background: a.color }} />{a.name}</li>)}</ul>
    <div className="flex-1" />
    {s && <div className="mb-3 rounded-lg bg-canvas p-3"><div className="text-[13px] font-bold">{s.name}</div><div className="text-xs text-muted">{s.span}</div></div>}
    <label className="px-1 text-[11px] font-semibold text-muted">Viewing as
      <select value={me} onChange={e => setMe(e.target.value)} className="mt-1 w-full rounded-lg border border-line bg-white px-2 py-1.5 text-[13px] font-medium text-ink">{data.people.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
    <div className="mt-2 px-1 text-[11px] text-muted">{store.mode === 'supabase' ? 'Live data' : 'Sample data in this browser'}
      {store.mode === 'local' && <button className="ml-1 inline-flex items-center gap-0.5 font-semibold text-accent" onClick={async () => { await store.reset(); location.reload() }}><RotateCcw size={11} />Reset</button>}</div>
  </aside>
}

function Shell() {
  const [tab, id] = useRoute()
  const page = tab === 'board' ? <Board /> : tab === 'initiatives' ? <Initiatives /> : tab === 'i' && id ? <Initiative id={id} /> : tab === 'impact' ? <Impact /> : tab === 'team' ? <Team /> : <Home />
  return <div className="flex min-h-screen bg-canvas text-ink">
    <Sidebar tab={tab ?? ''} />
    <main className="min-w-0 flex-1 px-7 py-6">{page}</main>
    <Toasts />
  </div>
}

function Login() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState<string | null>(null)
  return <div className="grid min-h-screen place-items-center bg-canvas">
    <div className="w-[380px] rounded-2xl border border-line bg-white p-7">
      <div className="mb-5 flex items-center gap-2"><span className="grid size-7 place-items-center rounded-lg bg-accent text-white"><BarChart3 size={16} /></span><span className="text-[15px] font-bold">Enablement OS</span></div>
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
