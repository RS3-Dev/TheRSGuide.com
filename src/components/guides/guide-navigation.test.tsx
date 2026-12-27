// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router'
import { describe, expect, it, vi } from 'vitest'

import { GuideNavigation } from './guide-navigation'

function Path() {
  return <output aria-label="Path">{useLocation().pathname}</output>
}

function renderNavigation(path: string, onNavigate?: () => void) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <GuideNavigation onNavigate={onNavigate} />
      <Path />
    </MemoryRouter>,
  )
}

describe('guide navigation', () => {
  it('opens the current branch and marks only the current page', () => {
    renderNavigation('/guides/melee/basic-abilities')
    const current = screen.getAllByRole('link').filter((link) => link.hasAttribute('aria-current'))
    expect(current).toHaveLength(1)
    expect(current[0]).toHaveAttribute('href', '/guides/melee/basic-abilities')
    expect(screen.getByRole('button', { name: 'Collapse Melee' })).toHaveAttribute('aria-expanded', 'true')
  })

  it('expands from the chevron without leaving the page', async () => {
    const user = userEvent.setup()
    renderNavigation('/guides')
    await user.click(screen.getByRole('button', { name: 'Expand Melee' }))
    expect(screen.getByRole('button', { name: 'Collapse Melee' })).toBeVisible()
    expect(screen.getByLabelText('Path')).toHaveTextContent('/guides')
  })

  it('opens the page and its list from the name', async () => {
    const user = userEvent.setup()
    const onNavigate = vi.fn()
    renderNavigation('/guides', onNavigate)
    await user.click(screen.getByRole('link', { name: 'Melee' }))
    expect(screen.getByLabelText('Path')).toHaveTextContent('/guides/melee')
    expect(screen.getByRole('button', { name: 'Collapse Melee' })).toBeVisible()
    expect(onNavigate).toHaveBeenCalledOnce()
  })
})
