export const MAX_FEEDBACK_LENGTH = 1500

export const reportReasons = {
  outdated: "Outdated",
  incorrect: "Incorrect",
  broken: "Broken image or link",
  other: "Something else",
} as const

export type ReportReason = keyof typeof reportReasons

/** Send a message about the current page. A reason makes it a guide report. */
export async function postFeedback(body: {
  message: string
  reason?: ReportReason
  quote?: string
}) {
  const response = await fetch("/api/feedback", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...body, page: window.location.pathname }),
  })
  if (response.ok) return
  const payload = (await response.json().catch(() => null)) as {
    error?: string
  } | null
  throw new Error(payload?.error || "Unable to send this message right now")
}
