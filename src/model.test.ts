import { describe, expect, it } from 'vitest'
import { canMove, gateChecks, load, move, needs, progress, rollups, wsjf } from './model'
import { SEED } from './seed'
import type { Data, Item } from './types'

const d = (): Data => JSON.parse(JSON.stringify(SEED))
const byTitle = (data: Data, t: string) => data.items.find(i => i.title === t)!

describe('model', () => {
  it('scores priority as cost of delay over effort', () => {
    expect(wsjf({ value: 13, urgency: 8, risk: 3, points: 5 })).toBe(4.8)
    expect(wsjf({ value: 1, urgency: 1, risk: 1, points: 0 })).toBe(3)
  })

  it('measures progress when lower is better', () => {
    expect(progress({ name: 'x', unit: 'days', kind: 'leading', better: 'down', baseline: 80, target: 60, history: [80, 70] })).toBe(0.5)
    expect(progress({ name: 'x', unit: '%', kind: 'leading', better: 'up', baseline: 10, target: 10, history: [] })).toBeNull()
    expect(progress({ name: 'x', unit: '%', kind: 'leading', better: 'up', baseline: 10, target: 20, history: [40] })).toBe(1)
  })

  it('blocks a forward move until the gate checks pass, and allows moving back', () => {
    const data = d()
    const it = byTitle(data, 'Discovery call playbook') // in Plan, Go gate not signed
    const r = canMove(it, 'build', data)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.missing).toContain('Sponsor said go')
    expect(canMove(it, 'size', data).ok).toBe(true)
    const signed: Item = { ...it, gates: { ...it.gates, go: true } }
    expect(canMove(signed, 'build', data).ok).toBe(true)
    expect(canMove(signed, 'live', data).ok).toBe(false) // Ready gate still open
  })

  it('checks the owner has room before passing the Capacity gate', () => {
    const data = d()
    const it = byTitle(data, 'Partner certification path')
    const room = gateChecks('capacity', it, data).find(c => c.label === 'Owner has room this season')!
    expect(room.done).toBe(true)
    data.people.find(p => p.id === 'p4')!.capacity = 1
    expect(gateChecks('capacity', it, data).find(c => c.label === 'Owner has room this season')!.done).toBe(false)
  })

  it('counts load by role: owner full, core half, consult one', () => {
    const data = d()
    // p6: owns Manager coaching (5) and Pricing drills (3), core on Discovery (5 -> 3), consult on bootcamp (live, 1)
    expect(load('p6', data, 's1')).toBe(5 + 3 + 3 + 1)
  })

  it('stamps dates when an item moves', () => {
    const it = byTitle(d(), 'Discovery call playbook')
    const m = move(it, 'live')
    expect(m.stop).toBe('live')
    expect(m.live_at).not.toBeNull()
  })

  it('lists sign-offs that are the last check left', () => {
    const n = needs(d(), 's1', new Date('2026-12-14T12:00:00'))
    expect(n.some(x => x.kind === 'signoff' && x.text.startsWith('Discovery call playbook'))).toBe(true)
    expect(n.some(x => x.kind === 'late' && x.text.startsWith('Integration demo certification'))).toBe(true)
  })

  it('rolls KPIs up per name with aligned weekly series', () => {
    const rs = rollups(d().items)
    const win = rs.find(r => r.name === 'Win rate')!
    expect(win.count).toBe(2)
    expect(win.series).toHaveLength(13)
    expect(win.now).toBe(21) // (23 + 19) / 2
    expect(rs[0].kind).toBe('leading')
  })
})
