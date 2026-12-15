import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as never

async function at(hash: string) {
  await act(async () => { location.hash = hash; window.dispatchEvent(new HashChangeEvent('hashchange')) })
}

describe('app pages render on sample data', () => {
  it('renders every page', async () => {
    window.scrollTo = () => {}
    render(<App />)
    expect(await screen.findByText(/Morgan, \d+ things are waiting on you/)).toBeTruthy()
    expect(screen.getByText('Is it paying off?')).toBeTruthy()
    await at('#/board'); expect((await screen.findAllByText(/To move on: Should we take it\?/)).length).toBeGreaterThan(0)
    expect(screen.getByText('Plan & Build')).toBeTruthy()
    await at('#/initiatives'); expect(await screen.findByText('What we take next')).toBeTruthy()
    await at('#/i/i2'); expect(await screen.findByText('Your decision')).toBeTruthy()
    expect(screen.getByRole('button', { name: /Sign Ready and move to Activate & Reinforce/ })).toBeTruthy()
    // Ready gate: 3 of 4 checks done on Manager coaching cadence; marking the last one unlocks Morgan's sign button.
    await at('#/i/i3'); expect(await screen.findByText('3 of 4 checks done')).toBeTruthy()
    const sign = () => screen.getByRole('button', { name: /Sign Ready and move to Activate & Reinforce/ }) as HTMLButtonElement
    expect(sign().disabled).toBe(true)
    const briefed = screen.getByText('Managers briefed').closest('li')!
    await act(async () => { fireEvent.click(within(briefed).getByRole('button', { name: 'Mark done' })) })
    expect(await screen.findByText('Ready to sign')).toBeTruthy()
    expect(sign().disabled).toBe(false)
    await at('#/impact'); expect(await screen.findByText(/2 of 2 early signs are past halfway to goal/)).toBeTruthy()
    await at('#/team'); expect(await screen.findByText(/Fullest first/)).toBeTruthy()
  })
})
