const MAX_MESSAGE_LENGTH = 1500
const MAX_QUOTE_LENGTH = 300
const MAX_BODY_BYTES = 10_000
const DELIVERY_TIMEOUT_MS = 8000
const REPORT_REASONS = new Map([
  ['outdated', 'Outdated'],
  ['incorrect', 'Incorrect'],
  ['broken', 'Broken image or link'],
  ['other', 'Something else'],
])
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000
const RATE_LIMIT_REQUESTS = 3

const rateLimits = new Map()

const send = (res, status, body) => {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  })
  res.end(JSON.stringify(body))
}

const requestIp = (req) => {
  // Cloudflare sets this itself. A visitor can prepend to x-forwarded-for.
  const visitor = req.headers['cf-connecting-ip']
  if (typeof visitor === 'string') return visitor
  const forwarded = req.headers['x-forwarded-for']
  if (typeof forwarded === 'string') return forwarded.split(',')[0].trim()
  return req.socket.remoteAddress ?? 'unknown'
}

const sameOriginRequest = (req) => {
  const origin = req.headers.origin
  if (!origin) return true

  try {
    const forwardedHost = req.headers['x-forwarded-host']
    const host = typeof forwardedHost === 'string'
      ? forwardedHost.split(',')[0].trim()
      : req.headers.host
    return Boolean(host) && new URL(origin).host === host
  } catch {
    return false
  }
}

const withinRateLimit = (req, now = Date.now()) => {
  for (const [ip, limit] of rateLimits) {
    if (now - limit.startedAt >= RATE_LIMIT_WINDOW_MS) rateLimits.delete(ip)
  }

  const ip = requestIp(req)
  const current = rateLimits.get(ip)

  if (!current || now - current.startedAt >= RATE_LIMIT_WINDOW_MS) {
    rateLimits.set(ip, { count: 1, startedAt: now })
    return true
  }

  if (current.count >= RATE_LIMIT_REQUESTS) return false
  current.count += 1
  return true
}

const readJsonBody = (req) => new Promise((resolve, reject) => {
  let body = ''
  let tooLarge = false

  req.setEncoding('utf8')
  req.on('data', (chunk) => {
    if (tooLarge) return
    body += chunk
    if (Buffer.byteLength(body, 'utf8') > MAX_BODY_BYTES) {
      tooLarge = true
      body = ''
    }
  })
  req.on('end', () => {
    if (tooLarge) {
      reject(new Error('PAYLOAD_TOO_LARGE'))
      return
    }

    try {
      resolve(JSON.parse(body))
    } catch {
      reject(new Error('INVALID_JSON'))
    }
  })
  req.on('error', reject)
})

export function validateFeedbackPayload(payload) {
  const message = typeof payload?.message === 'string' ? payload.message.trim() : ''
  const page = typeof payload?.page === 'string' && payload.page.startsWith('/')
    ? payload.page.slice(0, 300)
    : '/'

  if (!message) return { error: 'Message is required' }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return { error: `Message must be ${MAX_MESSAGE_LENGTH} characters or fewer` }
  }

  if (payload.reason === undefined) return { message, page }

  // A report about a guide, rather than a general message.
  if (!REPORT_REASONS.has(payload.reason)) return { error: 'Choose what is wrong' }
  const quote = typeof payload.quote === 'string'
    ? payload.quote.replace(/\s+/g, ' ').trim().slice(0, MAX_QUOTE_LENGTH)
    : ''
  return { message, page, reason: payload.reason, quote }
}

const post = async (url, headers, body) => {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(DELIVERY_TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
}

const discordMessage = ({ message, page, reason, quote }) => ({
  username: 'The RS Guide Feedback',
  allowed_mentions: { parse: [] },
  embeds: [{
    title: reason ? 'Guide report' : 'Website feedback',
    description: message,
    color: 0xcc9a63,
    fields: [
      { name: 'Page', value: page },
      ...(reason ? [{ name: 'Reason', value: REPORT_REASONS.get(reason) }] : []),
      ...(quote ? [{ name: 'Selected text', value: quote }] : []),
    ],
  }],
})

// Each destination works without the other, so one outage does not lose a report.
const deliveries = (payload) => {
  const {
    DISCORD_FEEDBACK_WEBHOOK_URL: webhook,
    GUIDE_REPORTS_URL: reportsUrl,
    GUIDE_REPORTS_KEY: reportsKey,
  } = process.env
  return [
    ...(webhook ? [['discord', post(webhook, {}, discordMessage(payload))]] : []),
    ...(payload.reason && reportsUrl && reportsKey
      ? [['guide tools', post(reportsUrl, { authorization: `Bearer ${reportsKey}` }, payload)]]
      : []),
  ]
}

export async function handleFeedbackApi(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('allow', 'POST')
    return send(res, 405, { error: 'Method not allowed' })
  }
  if (!sameOriginRequest(req)) return send(res, 403, { error: 'Request origin is not allowed' })
  if (!withinRateLimit(req)) return send(res, 429, { error: 'Please wait before sending another message' })

  try {
    const payload = validateFeedbackPayload(await readJsonBody(req))
    if ('error' in payload) return send(res, 400, payload)

    const pending = deliveries(payload)
    if (!pending.length) return send(res, 503, { error: 'Feedback is not configured yet' })

    const results = await Promise.allSettled(pending.map(([, delivery]) => delivery))
    results.forEach((result, index) => {
      if (result.status === 'rejected') {
        console.error(`Feedback delivery to ${pending[index][0]} failed: ${result.reason?.message}`)
      }
    })
    if (results.every((result) => result.status === 'rejected')) {
      return send(res, 502, { error: 'Unable to deliver this message right now' })
    }
    return send(res, 200, { ok: true })
  } catch (error) {
    if (error instanceof Error && error.message === 'PAYLOAD_TOO_LARGE') {
      return send(res, 413, { error: 'Message payload is too large' })
    }
    if (error instanceof Error && error.message === 'INVALID_JSON') {
      return send(res, 400, { error: 'Invalid request body' })
    }
    return send(res, 500, { error: 'Unable to send this message right now' })
  }
}
