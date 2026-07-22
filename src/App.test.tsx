import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('Concierge first page controls', () => {
  it('keeps first-page controls purposeful and wired to state', () => {
    render(<App />)

    expect(screen.queryByText('Generated Full Menu')).toBeNull()
    expect(screen.getAllByRole('button', { name: 'View Menu' })).toHaveLength(4)

    fireEvent.click(screen.getByRole('button', { name: 'Generate Full Menu' }))
    expect(screen.getByText('Generated Full Menu')).toBeTruthy()
    expect(screen.getByText('Yuzu-cured hamachi with cucumber pearls')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Hide Menu' })).toBeTruthy()

    fireEvent.click(screen.getAllByRole('button', { name: 'View Menu' })[0])
    expect(screen.getByText('Mini tamago and smoked salmon bento')).toBeTruthy()

    fireEvent.change(screen.getByRole('combobox', { name: 'Case' }), {
      target: { value: 'wellness-cruise' },
    })
    expect(screen.queryByText('Generated Full Menu')).toBeNull()
    expect(screen.getAllByRole('button', { name: 'View Menu' })).toHaveLength(4)
    expect(screen.getAllByText('Mediterranean Charter Banquet').length).toBeGreaterThan(0)
    expect(screen.getByText('120')).toBeTruthy()

    fireEvent.change(screen.getByRole('combobox', { name: 'Service' }), {
      target: { value: 'Superyacht' },
    })
    expect(within(screen.getByLabelText('Order snapshot')).getByText('Superyacht')).toBeTruthy()

    fireEvent.change(screen.getByRole('combobox', { name: 'Budget' }), {
      target: { value: 'Premium' },
    })
    expect(screen.getByDisplayValue('Premium')).toBeTruthy()

    const breakfast = screen.getByRole('button', { name: 'Breakfast' })
    expect(breakfast.getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(breakfast)
    expect(breakfast.getAttribute('aria-pressed')).toBe('true')

    const nutFree = screen.getByRole('button', { name: 'nut-free' })
    expect(nutFree.getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(nutFree)
    expect(nutFree.getAttribute('aria-pressed')).toBe('true')

    fireEvent.click(screen.getByRole('button', { name: 'Generate Full Menu' }))
    expect(screen.getByText('Generated Full Menu')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Open Proposal' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Proposal' }))
    expect(screen.getByRole('heading', { name: 'Proposal' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Operations' }))
    expect(screen.getByRole('heading', { name: 'Ops Packet' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Menu Atlas' }))
    expect(screen.getByPlaceholderText('Search menus, chefs, dietary, cuisines')).toBeTruthy()
  })
})
