import type { IncomingMessage, ServerResponse } from 'node:http'

export type FeedbackPayload =
  | { message: string; page: string; reason?: string; quote?: string }
  | { error: string }

export function validateFeedbackPayload(payload: unknown): FeedbackPayload

export function handleFeedbackApi(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void>
