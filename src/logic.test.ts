import { describe, expect, it } from 'vitest'
import { compareItems, decisionCheck, gateBlocker, impactScore, median, missingChecks, pareto, personLoad, pickQuadrant, rankItems, rolePoints, sizeFactor } from './logic'
import type { Item } from './types'

const base: Item = {
  id: 'x', key: 'EO-0', title: 'Base', summary: '', capability: 'protect', capability2: null, story_arc: 'Arc A',
  work_type: 'launch', level: 'L2', source: 'team', external_key: null, sponsor_name: 'Pat', sponsor_level: 'senior',
  revenue_number: 100000, company_priority: 'P1', commercial: false, field_change: 'do_differently', size: [2, 2, 1, 1],
  stop: 'ask', backlog: false, season: 's1', field_activation: '2027-02-01', release_month: null, readiness: 0,
  gates: { sponsor: false, capacity: false, go: false, ready: false, proven: false }, flags: [], notes: '',
  created_at: '2026-12-01', stop_entered_at: '2026-12-01', live_at: null,
}
const mk = (o: Partial<Item>): Item => ({ ...base, ...o })

describe('size bands', () => {
  it('maps totals to factors at every boundary', () => {
    expect([4, 5, 6, 8, 9, 10, 11, 12].map(t => sizeFactor([t - 3, 1, 1, 1]))).toEqual([1, 1, 2, 2, 3, 3, 4, 4])
  })
  it('role points are weight times factor', () => {
    expect(rolePoints('lead', 3)).toBe(15)
    expect(rolePoints('consult', 4)).toBe(4)
  })
})

describe('hard checks', () => {
  it('lists every missing check', () => {
    expect(missingChecks({ sponsor_name: null, sponsor_level: null, revenue_number: null, company_priority: null })).toEqual(['Senior sponsor', 'Revenue number', 'Company priority'])
    expect(missingChecks(base)).toEqual([])
  })
  it('blocks the sponsor gate until checks pass', () => {
    expect(gateBlocker(mk({ revenue_number: null }))).toMatch(/Revenue number/)
    expect(gateBlocker(mk({}))).toMatch(/not passed/)
    expect(gateBlocker(mk({ gates: { ...base.gates, sponsor: true } }))).toBeNull()
  })
})

describe('seven-step ranking', () => {
  const theme = ['connect' as const]
  it('step 1: exec sponsor beats senior even when everything else is worse', () => {
    const exec = mk({ id: 'a', sponsor_level: 'exec', commercial: false, level: 'L4' })
    const senior = mk({ id: 'b', sponsor_level: 'senior', commercial: true, level: 'L1' })
    expect(compareItems(exec, senior, theme)).toBeLessThan(0)
  })
  it('step 2: commercial wins when sponsors tie', () => {
    expect(compareItems(mk({ commercial: true }), mk({ commercial: false }), theme)).toBeLessThan(0)
  })
  it('step 3: season theme fit, including the second capability', () => {
    expect(compareItems(mk({ capability2: 'connect' }), mk({}), theme)).toBeLessThan(0)
  })
  it('step 4 and 5: change for the field, then level', () => {
    expect(compareItems(mk({ field_change: 'new_process' }), mk({}), theme)).toBeLessThan(0)
    expect(compareItems(mk({ level: 'L1' }), mk({ level: null }), theme)).toBeLessThan(0)
  })
  it('step 6 and 7: earlier activation, then smaller size', () => {
    expect(compareItems(mk({ field_activation: '2027-01-10' }), mk({}), theme)).toBeLessThan(0)
    expect(compareItems(mk({ field_activation: null }), mk({}), theme)).toBeGreaterThan(0)
    expect(compareItems(mk({ size: [1, 1, 1, 1] }), mk({ size: [3, 3, 3, 3] }), theme)).toBeLessThan(0)
  })
  it('rank is deterministic', () => {
    const list = [mk({ id: '1', title: 'B' }), mk({ id: '2', title: 'A' })]
    expect(rankItems(list, theme).map(i => i.title)).toEqual(['A', 'B'])
  })
})

describe('PICK (proposal)', () => {
  it('scores and places items', () => {
    const big = mk({ sponsor_level: 'exec', commercial: true, size: [3, 3, 3, 3] })
    expect(impactScore(big)).toBe(3 + 2 + 2 + 2)
    expect(pickQuadrant(big)).toBe('Challenge')
    expect(pickQuadrant(mk({ sponsor_level: null, level: null, field_change: 'know' }))).toBe('Possible')
    expect(pickQuadrant(mk({ sponsor_level: null, level: null, field_change: 'know', size: [3, 3, 3, 3] }))).toBe('Kill')
  })
})

describe('capacity and decision check', () => {
  const people = [{ id: 'p1', name: 'Morgan', title: '', capacity: 40, on_leave: false }, { id: 'p2', name: 'Priya', title: '', capacity: 40, on_leave: true }]
  const busy = mk({ id: 'i1', size: [3, 3, 3, 3], field_activation: '2027-06-01' }) // factor 4
  const assignments = [{ item_id: 'i1', person_id: 'p1', role: 'lead' as const }] // 20 points
  it('sums load for the season and skips backlog', () => {
    expect(personLoad('p1', 's1', [busy], assignments)).toBe(20)
    expect(personLoad('p1', 's1', [{ ...busy, backlog: true }], assignments)).toBe(0)
  })
  it('fits under budget, conflicts over it, and treats leave as zero capacity', () => {
    const data = { items: [busy], assignments, people }
    const fits = decisionCheck(mk({ id: 'n', story_arc: 'Other' }), [{ person_id: 'p1', role: 'lead' }], data)
    expect(fits.verdict).toBe('fits')
    const over = decisionCheck(mk({ id: 'n', story_arc: 'Other', size: [3, 3, 3, 3] }), [{ person_id: 'p1', role: 'lead' }, { person_id: 'p2', role: 'consult' }], data)
    expect(over.verdict).toBe('conflict')
    // Morgan lands exactly on 40 (20 + lead 5 x4), which fits; Priya is on leave
    expect(over.over.map(o => [o.person.name, o.load])).toEqual([['Priya', 4]])
    expect(over.note).toMatch(/Priya/)
  })
  it('pairs with a close item in the same arc and capability', () => {
    const near = mk({ id: 'i2', field_activation: '2027-02-15' })
    const r = decisionCheck(mk({ id: 'n' }), [], { items: [near], assignments: [], people })
    expect(r.verdict).toBe('pair')
    expect(r.pairWith?.id).toBe('i2')
  })
})

describe('stats', () => {
  it('median and pareto', () => {
    expect(median([5, 1, 3])).toBe(3)
    expect(median([1, 2, 3, 4])).toBe(2.5)
    expect(median([])).toBeNull()
    expect(pareto([['a', 2], ['b', 6], ['c', 0], ['d', 2]])).toEqual([{ label: 'b', value: 6, cum: 60 }, { label: 'a', value: 2, cum: 80 }, { label: 'd', value: 2, cum: 100 }])
  })
})
