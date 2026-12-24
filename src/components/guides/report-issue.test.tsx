// @vitest-environment jsdom

import { fireEvent, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ReportIssue } from '@/components/guides/report-issue'
import type { Doc } from '@/lib/content'

// jsdom has no layout, and the open menu scrolls to its selected option.
Element.prototype.scrollIntoView = () => {}

afterEach(() => {
  vi.restoreAllMocks()
})

function setup() {
  const contentRef = createRef<HTMLElement>()
  render(
    <>
      <article ref={contentRef}>Bring a rune pouch.</article>
      <p>Outside the guide</p>
      <ReportIssue
        doc={{ title: 'Combat Basics', path: '/getting-started' } as Doc}
        contentRef={contentRef}
      />
    </>
  )
}
const open = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Report an issue' }))

function choose(reason: string) {
  fireEvent.keyDown(screen.getByLabelText('Reason'), { key: 'ArrowDown' })
  fireEvent.keyDown(screen.getByRole('option', { name: reason }), { key: 'Enter' })
}

describe('ReportIssue', () => {
  it('sends the reason, message and selected text', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response('{"ok":true}'))
    setup()
    window.getSelection()?.selectAllChildren(screen.getByText('Bring a rune pouch.'))
    open()

    expect(screen.getByText('What’s wrong with Combat Basics?')).toBeVisible()
    const submit = screen.getByRole('button', { name: 'Send report' })
    expect(submit).toBeDisabled()
    choose('Outdated')
    fireEvent.change(screen.getByLabelText('What should change?'), {
      target: { value: ' Use the new pouch. ' },
    })
    fireEvent.click(submit)

    expect(await screen.findByText('Thanks for the report')).toBeVisible()
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({
      message: 'Use the new pouch.',
      reason: 'outdated',
      quote: 'Bring a rune pouch.',
      page: '/',
    })
  })

  it('ignores text selected outside the guide and keeps the message on failure', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('{"error":"Please wait"}', { status: 429 })
    )
    setup()
    window.getSelection()?.selectAllChildren(screen.getByText('Outside the guide'))
    open()

    expect(
      screen.queryByRole('button', { name: 'Remove selected text' })
    ).not.toBeInTheDocument()
    choose('Something else')
    const message = screen.getByLabelText('What should change?')
    fireEvent.change(message, { target: { value: 'Broken' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send report' }))

    expect(await screen.findByText('Please wait')).toBeVisible()
    expect(message).toHaveValue('Broken')
  })
})
