// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from './App'

const go = async (hash: string) => { await act(async () => { location.hash = hash; window.dispatchEvent(new HashChangeEvent('hashchange')) }) }

beforeEach(() => { localStorage.clear(); location.hash = ''; window.scrollTo = () => {} })
afterEach(cleanup)

describe('Enablement OS', () => {
  it('home surfaces decisions from the sample data', async () => {
    render(<App />)
    await screen.findByText(/need a decision/)
    expect(screen.getByText('Priya Shah over budget')).toBeTruthy()
    expect(screen.getByText('Alex Kim over budget')).toBeTruthy() // on leave with work assigned
    expect(screen.getByText('Build is over its limit')).toBeTruthy()
    expect(screen.getByText('Field coaching pilot')).toBeTruthy()
  })

  it('intake ranks by the seven steps', async () => {
    render(<App />)
    await screen.findByText(/need a decision/)
    await go('#/journey/intake')
    const rows = await screen.findAllByRole('row')
    const titles = rows.slice(1).map(r => r.querySelector('.title')?.textContent)
    // exec + commercial items first; the no-sponsor ask last
    // all three are exec + commercial + theme fit; step 4 (new process) puts Regional launch kit third, step 6 (earlier date) orders the first two
    expect(titles.slice(0, 3)).toEqual(['Partner onboarding path', 'Hazard alerts launch', 'Regional launch kit'])
    expect(titles[titles.length - 1]).toBe('Field coaching pilot')
  })

  it('an ask with no sponsor cannot pass the sponsor gate until the checks are filled', async () => {
    render(<App />)
    await screen.findByText(/need a decision/)
    fireEvent.click(screen.getAllByText('Open item')[0])
    const dlg = await screen.findByRole('dialog')
    fireEvent.click(within(dlg).getByText('Gates'))
    expect(within(dlg).getByText(/Missing: Senior sponsor, Revenue number/)).toBeTruthy()
    fireEvent.click(within(dlg).getByText('Overview'))
    fireEvent.change(within(dlg).getByPlaceholderText('Name'), { target: { value: 'R. Alvarez' } })
    fireEvent.change(within(dlg).getByDisplayValue('None yet'), { target: { value: 'senior' } })
    fireEvent.change(within(dlg).getByPlaceholderText('e.g. 250000'), { target: { value: '$300,000' } })
    expect(within(dlg).getByText('Hard checks pass')).toBeTruthy()
    fireEvent.click(within(dlg).getByText('Save changes'))
    await screen.findByText('Saved')
    fireEvent.click(within(dlg).getByText('Gates'))
    const gate = within(dlg).getAllByRole('checkbox')[0] as HTMLInputElement
    expect(gate.disabled).toBe(false)
    fireEvent.click(gate)
    await screen.findByText('Sponsor gate passed')
    fireEvent.click(await within(dlg).findByText('Move to Size'))
    await screen.findByText(/moved to Size/)
    const saved = JSON.parse(localStorage.getItem('eos-data-v1')!)
    const item = saved.items.find((i: { title: string }) => i.title === 'Field coaching pilot')
    expect(item.stop).toBe('size')
    expect(item.revenue_number).toBe(300000)
  })

  it('new ask runs the decision check and drafts a sponsor note on conflict', async () => {
    render(<App />)
    await screen.findByText(/need a decision/)
    fireEvent.click(screen.getByText('+ New ask'))
    const dlg = await screen.findByRole('dialog')
    fireEvent.change(within(dlg).getByPlaceholderText('What the field gets'), { target: { value: 'Telematics basics refresher' } })
    fireEvent.change(within(dlg).getAllByRole('combobox')[1], { target: { value: 'Sustainability' } })
    fireEvent.click(within(dlg).getByText('Next'))
    fireEvent.change(within(dlg).getByPlaceholderText('Name'), { target: { value: 'K. Patel' } })
    fireEvent.click(within(dlg).getByText('Next'))
    fireEvent.click(within(dlg).getByText('Whole field'))
    expect(within(dlg).getByText('×2')).toBeTruthy() // 3+1+1+1 = 6
    fireEvent.click(within(dlg).getByText('Next'))
    fireEvent.change(within(dlg).getByDisplayValue('Choose a person'), { target: { value: 'p2' } }) // Priya, already at 42
    expect(within(dlg).getByText('Decision check: Conflict')).toBeTruthy()
    expect(within(dlg).getByText(/Hi K. Patel/)).toBeTruthy()
    fireEvent.click(within(dlg).getByText('Add at Ask'))
    await waitFor(() => expect(JSON.parse(localStorage.getItem('eos-data-v1')!).items.some((i: { title: string }) => i.title === 'Telematics basics refresher')).toBe(true))
    const d = JSON.parse(localStorage.getItem('eos-data-v1')!)
    const it = d.items.find((i: { title: string }) => i.title === 'Telematics basics refresher')
    expect(it.key).toBe('EO-125')
    expect(d.assignments.filter((a: { item_id: string }) => a.item_id === it.id)).toEqual([{ item_id: it.id, person_id: 'p2', role: 'lead' }])
  })

  it('every tab renders', async () => {
    render(<App />)
    await screen.findByText(/need a decision/)
    for (const [h, text] of [['#/mywork', 'Person'], ['#/journey/board', 'SPONSOR GATE →'], ['#/journey/backlog', 'Legacy portal retirement'], ['#/releases/monthly', 'January 2027 release'], ['#/releases/roadmap', 'Season 2'], ['#/team/arcs', 'Partner growth'], ['#/team/capacity', 'Capacity · Season 1'], ['#/readout', 'What slowed work down']] as const) {
      await go(h)
      expect((await screen.findAllByText(text)).length).toBeGreaterThan(0)
    }
  })
})
