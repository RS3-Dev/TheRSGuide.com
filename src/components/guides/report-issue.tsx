import { type FormEvent, type RefObject, useRef, useState } from "react"
import { FlagIcon, XIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import type { Doc } from "@/lib/content"
import {
  MAX_FEEDBACK_LENGTH,
  postFeedback,
  type ReportReason,
  reportReasons,
} from "@/lib/feedback"

const MAX_QUOTE_LENGTH = 300

function ReportIssue({
  doc,
  contentRef,
}: {
  doc: Doc
  contentRef: RefObject<HTMLElement | null>
}) {
  const [open, setOpen] = useState(false)
  const [quote, setQuote] = useState("")
  const pressed = useRef("")

  const selectedText = () => {
    const selection = window.getSelection()
    if (!selection?.rangeCount || selection.isCollapsed) return ""
    const { commonAncestorContainer } = selection.getRangeAt(0)
    return contentRef.current?.contains(commonAncestorContainer)
      ? selection
          .toString()
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, MAX_QUOTE_LENGTH)
      : ""
  }

  return (
    <div className="mt-12 mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm text-muted-foreground">
      <span>Something wrong on this page?</span>
      <Button
        variant="outline"
        size="sm"
        // Pressing a button can clear the selection before the click.
        onPointerDown={() => {
          pressed.current = selectedText()
        }}
        onClick={() => {
          setQuote(selectedText() || pressed.current)
          pressed.current = ""
          setOpen(true)
        }}
      >
        <FlagIcon data-icon="inline-start" />
        Report an issue
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[calc(100svh-2rem)] gap-5 overflow-y-auto p-6 sm:max-w-lg">
          <ReportForm
            title={doc.title}
            quote={quote}
            onRemoveQuote={() => setQuote("")}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}

function ReportForm({
  title,
  quote,
  onRemoveQuote,
}: {
  title: string
  quote: string
  onRemoveQuote: () => void
}) {
  const [reason, setReason] = useState<ReportReason>()
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [state, setState] = useState<"writing" | "sending" | "sent">("writing")
  const sending = state === "sending"

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!reason || !message.trim() || sending) return
    setState("sending")
    setError("")
    try {
      await postFeedback({
        message: message.trim(),
        reason,
        ...(quote ? { quote } : {}),
      })
      setState("sent")
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to send this message right now"
      )
      setState("writing")
    }
  }

  if (state === "sent") {
    return (
      <>
        <DialogHeader>
          <DialogTitle className="font-display text-xl">
            Thanks for the report
          </DialogTitle>
          <DialogDescription role="status">
            The guide team has it now.
          </DialogDescription>
        </DialogHeader>
        <DialogClose asChild>
          <Button className="justify-self-end">Done</Button>
        </DialogClose>
      </>
    )
  }

  return (
    <form className="grid min-w-0 gap-5" onSubmit={submit}>
      <DialogHeader>
        <DialogTitle className="pr-8 font-display text-xl leading-tight">
          What’s wrong with {title}?
        </DialogTitle>
        <DialogDescription>
          Your report goes to the people who maintain this guide.
        </DialogDescription>
      </DialogHeader>
      {quote && (
        <div className="flex items-start gap-2 border-l-2 border-primary pl-3 text-sm">
          <q className="line-clamp-3 min-w-0 flex-1 [overflow-wrap:anywhere]">
            {quote}
          </q>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Remove selected text"
            title="Remove selected text"
            onClick={onRemoveQuote}
          >
            <XIcon />
          </Button>
        </div>
      )}
      <fieldset
        className="m-0 flex min-w-0 flex-wrap gap-2 border-0 p-0"
        disabled={sending}
      >
        <legend className="mb-2 p-0 text-sm font-medium">Reason</legend>
        {Object.entries(reportReasons).map(([value, label]) => (
          <label
            key={value}
            className="cursor-pointer rounded-lg border px-3 py-1.5 text-sm transition-colors hover:bg-muted has-checked:border-primary has-checked:bg-primary/10 has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
          >
            <input
              className="sr-only"
              type="radio"
              name="report-reason"
              required
              value={value}
              checked={reason === value}
              onChange={() => setReason(value as ReportReason)}
            />
            {label}
          </label>
        ))}
      </fieldset>
      <Field data-invalid={!!error}>
        <FieldLabel htmlFor="report-message">What should change?</FieldLabel>
        <Textarea
          id="report-message"
          className="min-h-28 resize-y"
          value={message}
          onChange={(event) => {
            setMessage(event.target.value)
            setError("")
          }}
          maxLength={MAX_FEEDBACK_LENGTH}
          rows={4}
          disabled={sending}
          aria-invalid={!!error}
        />
        <FieldDescription>
          Please do not include passwords or other private information.
        </FieldDescription>
        {error && <FieldError>{error}</FieldError>}
      </Field>
      <Button
        className="justify-self-end"
        type="submit"
        disabled={!reason || !message.trim() || sending}
      >
        {sending && <Spinner data-icon="inline-start" aria-hidden="true" />}
        {sending ? "Sending…" : "Send report"}
      </Button>
    </form>
  )
}

export { ReportIssue }
