import { describe, expect, it } from 'vitest'
import { approverFor, canMark, canMove, gateChecks, markReady, impactLine, load, needs, progress, rollups, signAndMove, wsjf } from './model'
import { SEED } from './seed'
import type { Data } from './types'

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
    const it = byTitle(data, 'Manager coaching cadence') // Plan & Build, Ready not signed
    const r = canMove(it, 'activate', data)
    expect(r.ok).toBe(false)
    if (!r.ok) { expect(r.gate).toBe('ready'); expect(r.missing).toEqual(['Managers briefed', 'Leader signs off field readiness']) }
    expect(canMove(it, 'scope', data).ok).toBe(true)
    const signed = signAndMove(it, 'ready', 'p1')
    expect(signed.stop).toBe('activate')
    expect(signed.gates.ready?.by).toBe('p1')
    expect(signed.live_at).not.toBeNull()
  })

  it('needs the sponsor go and room on the team before Commit', () => {
    const data = d()
    const pc = byTitle(data, 'Partner certification path')
    expect(gateChecks('commit', pc, data).filter(c => !c.done).map(c => c.label)).toEqual(['Sponsor said go', 'Leader approves the effort'])
    data.people.find(p => p.id === 'p5')!.capacity = 10 // Jordan is core: 8 now + 4 would pass 10
    expect(gateChecks('commit', pc, data).find(c => c.label === 'Team has room this season')!.done).toBe(false)
  })

  it('never has the owner approve their own Commit', () => {
    const data = d()
    expect(approverFor(byTitle(data, 'Product certification v2'), 'commit', data)).toBe('p1')
    expect(approverFor(byTitle(data, 'Integration demo certification'), 'commit', data)).toBe('p2')
  })

  it('counts load from Plan & Build on, by role', () => {
    const data = d()
    // p6: owns Manager coaching (5) and Pricing drills (3), core on Discovery (5 -> 3), consult on bootcamp (1)
    expect(load('p6', data, 's1')).toBe(5 + 3 + 3 + 1)
    expect(load('p5', data, 's1')).toBe(8) // Product cert v2 is still in Scope
  })

  it('says who each thing waits on', () => {
    const n = needs(d(), 's1', new Date('2026-12-15T12:00:00'))
    const of = (t: string) => n.find(x => x.itemId === byTitle(d(), t).id)!
    expect(of('Product certification v2')).toMatchObject({ kind: 'decide', who: 'p1', gate: 'commit' })
    expect(of('Partner certification path')).toMatchObject({ kind: 'go', who: 'L. Chen' })
    expect(of('Integration demo certification')).toMatchObject({ kind: 'late' })
    expect(of('Manager coaching cadence')).toMatchObject({ kind: 'todo', gate: 'ready', text: 'Managers briefed' })
    expect(of('Co-selling play for resellers')).toMatchObject({ kind: 'decide', gate: 'ready' })
    expect(of('Discovery call playbook')).toMatchObject({ kind: 'todo', who: 'p3', text: 'Content built and reviewed' })
    expect(of('Renewal risk playbook')).toMatchObject({ kind: 'review', who: 'M. Okafor' })
    expect(n.filter(x => x.kind === 'request')).toHaveLength(3)
  })

  it('writes the Impact line from launched items only', () => {
    const r = impactLine(d().items)
    expect(r.text).toBe('2 of 2 early signs are past halfway to goal. 0 of 1 business results is.')
    expect(r.count).toBe(3)
    expect(r.notMoving.map(i => i.title)).toEqual(['Renewal risk playbook'])
  })

  it('rolls KPIs up per name with aligned weekly series', () => {
    const rs = rollups(d().items)
    const win = rs.find(r => r.name === 'Win rate')!
    expect(win.count).toBe(2)
    expect(win.series).toHaveLength(13)
    expect(win.now).toBe(21) // (23 + 19) / 2
    expect(rs[0].kind).toBe('leading')
  })

  it('Ready needs all four checks before the leader can sign', () => {
    const data = d()
    const it = byTitle(data, 'Manager coaching cadence')
    const labels = (x: typeof it) => gateChecks('ready', x, data).filter(c => !c.signOff).map(c => [c.label, c.done])
    expect(labels(it)).toEqual([
      ['Content built and reviewed', true], ['Manager guide and scorecard published', true],
      ['Activation date set', true], ['Managers briefed', false]])
    const briefed = markReady(it, 'briefed', 'p6')
    expect(briefed.ready_checks.briefed?.by).toBe('p6')
    const r = canMove(briefed, 'activate', data)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.missing).toEqual(['Leader signs off field readiness'])
    expect(markReady(briefed, 'briefed', null).ready_checks.briefed).toBeUndefined()
  })

  it('the owner cannot count as the content reviewer', () => {
    const data = d()
    const it = byTitle(data, 'Manager coaching cadence') // Taylor (p6) owns it
    expect(canMark('content', it, data, 'p6')).toBe(false)
    expect(canMark('content', it, data, 'p3')).toBe(true)
    expect(canMark('guide', it, data, 'p6')).toBe(true)
    const selfReviewed = markReady(it, 'content', 'p6')
    expect(gateChecks('ready', selfReviewed, data)[0].done).toBe(false)
  })

  it('tells the owner which Ready check is next, and the leader when all pass', () => {
    const data = d()
    const now = new Date('2026-12-15T12:00:00')
    const coaching = byTitle(data, 'Manager coaching cadence')
    const coSell = byTitle(data, 'Co-selling play for resellers')
    const n = needs(data, 's1', now)
    expect(n.find(x => x.itemId === coaching.id)).toMatchObject({ kind: 'todo', who: 'p6', text: 'Managers briefed' })
    expect(n.find(x => x.itemId === coSell.id)).toMatchObject({ kind: 'decide', who: 'p1', gate: 'ready' })
  })
})
