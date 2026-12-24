// @vitest-environment jsdom

import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'

import { StagingNotice } from '@/components/site/staging-notice'

const renderNotice = (deploymentRole: string) =>
  render(
    <MemoryRouter initialEntries={['/guides/skill-training']}>
      <StagingNotice deploymentRole={deploymentRole} />
    </MemoryRouter>,
  )

describe('StagingNotice', () => {
  it.each(['primary', 'failover'])('does not render on %s', (role) => {
    expect(renderNotice(role).container).toBeEmptyDOMElement()
  })

  it('marks staging and links to the same page on the live site', () => {
    renderNotice('staging')

    expect(screen.getByRole('complementary')).toHaveTextContent('Staging site')
    expect(screen.getByRole('link')).toHaveAttribute(
      'href',
      'https://thersguide.com/guides/skill-training',
    )
  })
})
