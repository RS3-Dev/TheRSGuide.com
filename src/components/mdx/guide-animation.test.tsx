// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GuideAnimation } from './guide-animation'

let reducedMotion = false
let intersect: (entries: { isIntersecting: boolean }[]) => void
const play = vi.fn(() => Promise.resolve())
const pause = vi.fn()
const props = { src: 'https://media.thersguide.com/demo.mp4', poster: 'poster.webp', label: 'Action bar demo', width: 1600, height: 550 }

beforeEach(() => {
  reducedMotion = false
  play.mockClear()
  pause.mockClear()
  vi.stubGlobal('matchMedia', () => ({ matches: reducedMotion, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback: typeof intersect) { intersect = callback }
    observe() {}
    disconnect() {}
  })
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(play)
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(pause)
})

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals() })

describe('GuideAnimation', () => {
  it('defers video downloads until near the viewport and pauses offscreen', () => {
    const { container } = render(<GuideAnimation {...props} />)
    const video = container.querySelector('video')!
    expect(video.hasAttribute('src')).toBe(false)
    expect(video.preload).toBe('none')
    expect(video.poster).toContain('poster.webp')
    act(() => intersect([{ isIntersecting: true }]))
    expect(video.src).toBe(props.src)
    expect(video.autoplay).toBe(true)
    expect(video.controls).toBe(true)
    act(() => intersect([{ isIntersecting: false }]))
    expect(pause).toHaveBeenCalled()
    play.mockClear()
    act(() => intersect([{ isIntersecting: true }]))
    expect(play).toHaveBeenCalled()
  })

  it('provides manual playback without autoplay for reduced motion', () => {
    reducedMotion = true
    const { container } = render(<GuideAnimation {...props} />)
    const video = container.querySelector('video')!
    act(() => intersect([{ isIntersecting: true }]))
    expect(video.src).toBe(props.src)
    expect(video.autoplay).toBe(false)
    expect(video.controls).toBe(true)
    expect(play).not.toHaveBeenCalled()
    expect(video.getAttribute('aria-label')).toBe(props.label)
  })
})
