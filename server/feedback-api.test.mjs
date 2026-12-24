import { Readable } from 'node:stream'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { handleFeedbackApi, validateFeedbackPayload } from './feedback-api.mjs'
import { recordingResponse, responseJson } from './http-test-utils.mjs'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('feedback payload validation', () => {
  it('normalizes valid messages and page paths', () => {
    expect(validateFeedbackPayload({
      message: '  A useful suggestion  ',
      page: '/guides/skill-training?username=Player',
    })).toEqual({
      message: 'A useful suggestion',
      page: '/guides/skill-training?username=Player',
    })
  })

  it('requires a message', () => {
    expect(validateFeedbackPayload({ message: '   ' })).toEqual({
      error: 'Message is required',
    })
  })

  it('rejects messages longer than the Discord-safe limit', () => {
    expect(validateFeedbackPayload({ message: 'a'.repeat(1501) })).toEqual({
      error: 'Message must be 1500 characters or fewer',
    })
  })

  it('does not accept an external page URL', () => {
    expect(validateFeedbackPayload({
      message: 'Hello',
      page: 'https://example.com',
    })).toMatchObject({ page: '/' })
  })
})

describe('guide reports', () => {
  const report = {
    message: 'The quest was renamed.',
    page: '/getting-started',
    reason: 'outdated',
    quote: '  Combat \n Basics ',
  }
  const submit = async (body, ip) => {
    const req = Object.assign(Readable.from([JSON.stringify(body)]), {
      method: 'POST',
      headers: { 'cf-connecting-ip': ip },
      socket: {},
    })
    const res = recordingResponse()
    await handleFeedbackApi(req, res)
    return res
  }
  const configure = () => {
    vi.stubEnv('DISCORD_FEEDBACK_WEBHOOK_URL', 'https://discord.test/hook')
    vi.stubEnv('GUIDE_REPORTS_URL', 'https://tools.test/reports')
    vi.stubEnv('GUIDE_REPORTS_KEY', 'example-key')
    vi.spyOn(console, 'error').mockImplementation(() => {})
  }

  it('validates the reason and tidies the selected text', () => {
    expect(validateFeedbackPayload(report)).toEqual({ ...report, quote: 'Combat Basics' })
    expect(validateFeedbackPayload({ ...report, reason: 'spam' })).toEqual({
      error: 'Choose what is wrong',
    })
    expect(validateFeedbackPayload({ ...report, quote: 'a'.repeat(400) }).quote).toHaveLength(300)
  })

  it('sends reports to Discord and the guide tools, and messages to Discord only', async () => {
    configure()
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response())

    expect((await submit(report, 'both')).status).toBe(200)
    expect(fetchMock).toHaveBeenCalledTimes(2)
    const [discord, tools] = fetchMock.mock.calls
    expect(discord[0]).toBe('https://discord.test/hook')
    expect(discord[1].body).not.toContain('example-key')
    expect(JSON.parse(discord[1].body).embeds[0].fields).toContainEqual({
      name: 'Reason',
      value: 'Outdated',
    })
    expect(tools[0]).toBe('https://tools.test/reports')
    expect(tools[1].headers.authorization).toBe('Bearer example-key')
    expect(JSON.parse(tools[1].body)).toEqual({ ...report, quote: 'Combat Basics' })

    expect((await submit({ message: 'Hello', page: '/' }, 'both')).status).toBe(200)
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it.each(['discord.test', 'tools.test'])('succeeds while %s is down', async (host) => {
    configure()
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (url.includes(host)) throw new Error('offline')
      return new Response()
    })
    expect((await submit(report, host)).status).toBe(200)
  })

  it('reports a failure when nothing was delivered', async () => {
    configure()
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(null, { status: 500 }))
    expect((await submit(report, 'none')).status).toBe(502)
  })

  it('limits each visitor to three messages', async () => {
    configure()
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response())
    for (const status of [200, 200, 200, 429]) {
      expect((await submit(report, 'limited')).status).toBe(status)
    }
    expect((await submit(report, 'someone-else')).status).toBe(200)
  })
})

describe('feedback HTTP boundary', () => {
  it('only accepts same-origin POST requests', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')

    const methodResponse = recordingResponse()
    await handleFeedbackApi({ method: 'GET', headers: {}, socket: {} }, methodResponse)

    expect(methodResponse.status).toBe(405)
    expect(methodResponse.headers.get('allow')).toBe('POST')
    expect(responseJson(methodResponse)).toEqual({ error: 'Method not allowed' })

    const originResponse = recordingResponse()
    await handleFeedbackApi({
      method: 'POST',
      headers: {
        host: 'thersguide.com',
        origin: 'https://example.com',
      },
      socket: { remoteAddress: 'feedback-origin-test' },
    }, originResponse)

    expect(originResponse.status).toBe(403)
    expect(responseJson(originResponse)).toEqual({ error: 'Request origin is not allowed' })
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
