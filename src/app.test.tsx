import { act, render, screen } from '@testing-library/react'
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
    expect(await screen.findByText(/Needs a decision/)).toBeTruthy()
    await at('#/board'); expect(await screen.findByText('Season 1 board')).toBeTruthy()
    await at('#/initiatives'); expect(await screen.findByText(/Ranked by priority score/)).toBeTruthy()
    await at('#/i/i2'); expect(await screen.findByText('Next gate: Go')).toBeTruthy()
    expect(screen.getByRole('button', { name: /Move to Build · 1 check left/ })).toBeTruthy()
    await at('#/impact'); expect(await screen.findByText('Return on effort')).toBeTruthy()
    await at('#/team'); expect(await screen.findByText(/points committed this season/)).toBeTruthy()
  })
})
