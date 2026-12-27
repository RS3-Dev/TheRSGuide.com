import { Ban, Check, CircleCheck } from 'lucide-react'
import { Fragment, useState, type ReactElement } from 'react'

import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuTrigger,
} from '@/components/ui/context-menu'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

export type TierOptionMatrixVariant = 'blessing' | 'relic'

export type TierOptionMatrixTier = {
  isSelected?: boolean
  isSpecial?: boolean
  tier: number
}

export type TierOptionMatrixCell = {
  ariaLabel: string
  backgroundColor?: string
  description: string
  detailsAriaLabel?: string
  fallback: string
  id: string
  image?: string
  isBlocked?: boolean
  isSelected: boolean
  label: string
  onViewDetails?: () => void
  onBlockToggle?: () => void
  onSelect?: () => void
  readOnly?: boolean
  relicState?: 'rejuvenated-available' | 'rejuvenated-selected'
  statusLabel?: string
}

export type TierOptionMatrixRow = {
  cells: Array<TierOptionMatrixCell | null>
  id: string
}

type TierOptionMatrixProps = {
  ariaLabel: string
  className?: string
  rows: TierOptionMatrixRow[]
  tiers: TierOptionMatrixTier[]
  variant: TierOptionMatrixVariant
}

function MatrixCell({
  cell,
  isLastRow,
  variant,
}: {
  cell: TierOptionMatrixCell
  isLastRow: boolean
  variant: TierOptionMatrixVariant
}) {
  const [isTooltipOpen, setIsTooltipOpen] = useState(false)
  const isBlessing = variant === 'blessing'
  const isInteractive =
    !cell.isBlocked && !cell.readOnly && Boolean(cell.onSelect)
  const optionAriaLabel = `${cell.ariaLabel}${
    cell.isBlocked
      ? cell.onBlockToggle
        ? ', blocked from randomizer'
        : ', unavailable'
      : ''
  }`
  const cellStyle = isBlessing
    ? { backgroundColor: cell.backgroundColor }
    : undefined
  const cellClassName = cn(
    'group relative flex w-full touch-manipulation select-none flex-col items-center',
    cell.onViewDetails
      ? 'min-h-28 flex-1 justify-start gap-1 px-2 pt-3 pb-1'
      : 'h-full min-h-36 justify-center gap-2 px-2 py-3',
    isBlessing && 'text-white',
    isBlessing &&
      !isInteractive &&
      'focus-visible:z-20 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary',
    isBlessing &&
      isInteractive &&
      'focus-visible:z-20 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary',
    !isBlessing &&
      'transition-colors duration-150 focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset',
    !isBlessing &&
      !cell.relicState &&
      (cell.isSelected
        ? 'text-foreground'
        : 'text-muted-foreground group-hover/tile:text-foreground group-focus-within/tile:text-foreground'),
    cell.isBlocked && 'cursor-not-allowed',
  )
  const contentOpacityClassName = cell.isBlocked
    ? 'opacity-30'
    : isBlessing && !cell.isSelected
      ? 'opacity-70 group-hover/tile:opacity-100! group-focus-within/tile:opacity-100!'
      : 'opacity-100'

  const content = (
    <>
      {cell.isSelected && (
        <Check
          aria-hidden
          className={cn(
            'absolute top-2 right-2 size-4',
            !isBlessing && !cell.relicState && 'text-primary',
          )}
        />
      )}
      {cell.isBlocked && (
        <Ban
          aria-hidden
          className="absolute top-2 right-2 size-4 text-foreground"
        />
      )}
      <span className={cn('flex w-full items-center justify-center', 'h-20')}>
        {cell.image ? (
          <img
            alt=""
            aria-hidden
            className={cn(
              'w-auto max-w-full object-contain transition-opacity',
              'h-20',
              !cell.isSelected &&
                !cell.relicState &&
                (isBlessing
                  ? 'opacity-40 group-hover/tile:opacity-75! group-focus-within/tile:opacity-75!'
                  : 'opacity-65 group-hover/tile:opacity-100! group-focus-within/tile:opacity-100! group-active/tile:opacity-100!'),
            )}
            draggable={false}
            height={100}
            src={cell.image}
            width={100}
          />
        ) : (
          <span
            className={cn(
              'font-display text-2xl leading-none font-semibold transition-opacity',
              contentOpacityClassName,
            )}
          >
            {cell.fallback}
          </span>
        )}
      </span>
      <span
        className={cn(
          'flex min-h-9 items-start justify-center text-center text-meta leading-tight font-semibold transition-opacity',
          isBlessing && contentOpacityClassName,
        )}
      >
        <span className="line-clamp-2">{cell.statusLabel ?? cell.label}</span>
      </span>
    </>
  )

  let trigger: ReactElement
  if (isInteractive) {
    trigger = (
      <button
        aria-label={optionAriaLabel}
        aria-disabled={cell.isBlocked || undefined}
        aria-pressed={cell.isSelected}
        className={cellClassName}
        onClick={cell.onSelect}
        type="button"
      >
        {content}
      </button>
    )
  } else {
    trigger = (
      <div
        aria-label={optionAriaLabel}
        aria-disabled={cell.isBlocked || undefined}
        className={cellClassName}
        tabIndex={0}
      >
        {content}
      </div>
    )
  }

  const tile = (
    <div
      className={cn(
        'group/tile relative flex flex-col border-r border-b border-border transition-[background-color,filter,color] duration-150',
        cell.isBlocked && 'randomizer-option-blocked',
        isBlessing &&
          isInteractive &&
          'hover:brightness-125! focus-within:brightness-125!',
        !isBlessing && !cell.isBlocked && 'hover:bg-muted focus-within:bg-muted',
        cell.relicState === 'rejuvenated-available' &&
          'relic-rejuvenated-available',
        cell.relicState === 'rejuvenated-selected' &&
          'relic-rejuvenated-selected',
        cell.isSelected &&
          !cell.relicState &&
          'z-10 outline-2 -outline-offset-2 outline-primary',
      )}
      style={cellStyle}
    >
      <Tooltip open={isTooltipOpen}>
        <TooltipTrigger
          asChild
          onBlur={() => setIsTooltipOpen(false)}
          onFocus={(event) => {
            if (event.currentTarget.matches(':focus-visible')) {
              setIsTooltipOpen(true)
            }
          }}
          onPointerEnter={(event) => {
            if (event.pointerType === 'mouse') {
              setIsTooltipOpen(true)
            }
          }}
          onPointerLeave={() => setIsTooltipOpen(false)}
        >
          {trigger}
        </TooltipTrigger>
        <TooltipContent
          className="w-60 items-start border border-border bg-popover px-3 py-2.5 text-left ring-0"
          side={isLastRow ? 'bottom' : 'top'}
          sideOffset={10}
        >
          <div className="flex w-full flex-col gap-1">
            <p className="m-0 text-ui font-bold text-popover-foreground">{cell.label}</p>
            <p className="m-0 text-meta leading-snug text-muted-foreground">{cell.description}</p>
          </div>
        </TooltipContent>
      </Tooltip>
      {cell.onViewDetails && (
        <button
          aria-label={
            cell.detailsAriaLabel ??
            `View details for ${cell.statusLabel ?? cell.label}`
          }
          className={cn(
            'mx-auto mb-2 cursor-pointer rounded-sm px-2 py-1 text-meta underline decoration-current/40 underline-offset-4 outline-none hover:decoration-current focus-visible:ring-2 focus-visible:ring-ring',
            isBlessing ? 'text-white/75 hover:text-white' : 'text-muted-foreground hover:text-foreground',
          )}
          onClick={(event) => {
            event.currentTarget.blur()
            cell.onViewDetails?.()
          }}
          type="button"
        >
          Details
        </button>
      )}
    </div>
  )

  if (!cell.onBlockToggle) return tile

  return (
    <ContextMenu
      onOpenChange={(open) => {
        if (open) setIsTooltipOpen(false)
      }}
    >
      <ContextMenuTrigger asChild>{tile}</ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuGroup>
          <ContextMenuItem onSelect={cell.onBlockToggle}>
            {cell.isBlocked ? <CircleCheck /> : <Ban />}
            {cell.isBlocked ? 'Allow in randomizer' : 'Block from randomizer'}
          </ContextMenuItem>
        </ContextMenuGroup>
      </ContextMenuContent>
    </ContextMenu>
  )
}

function TierHeader({ tier: { isSpecial, tier } }: { tier: TierOptionMatrixTier }) {
  return (
    <div className="flex items-center justify-center border-r border-b bg-card px-1 py-2 text-center text-meta leading-tight font-semibold text-muted-foreground">
      {isSpecial ? `God Tier ${tier}` : `Tier ${tier}`}
    </div>
  )
}

export function TierOptionMatrix({
  ariaLabel,
  className,
  rows,
  tiers,
  variant,
}: TierOptionMatrixProps) {
  return (
    <div
      aria-label={ariaLabel}
      className={cn('mt-4 pb-1 md:overflow-x-auto', className)}
    >
      <div className="border-t border-l md:hidden">
        {tiers.map((tier, tierIndex) => (
          <section
            className="grid"
            key={tier.tier}
            style={{
              gridTemplateColumns: `3.25rem repeat(${rows.filter((row) => row.cells[tierIndex]).length}, minmax(0, 1fr))`,
            }}
          >
            <TierHeader tier={tier} />
            {rows.flatMap((row) => {
              const cell = row.cells[tierIndex]
              return cell
                ? [
                    <MatrixCell
                      cell={cell}
                      isLastRow={false}
                      key={row.id}
                      variant={variant}
                    />,
                  ]
                : []
            })}
          </section>
        ))}
      </div>

      <div
        className="hidden min-w-[54rem] border-t border-l md:grid"
        style={{
          gridTemplateColumns: `repeat(${tiers.length}, minmax(6.75rem, 1fr))`,
        }}
      >
        {tiers.map((tier) => (
          <TierHeader key={tier.tier} tier={tier} />
        ))}

        {rows.map((row, rowIndex) => (
          <Fragment key={row.id}>
            {row.cells.map((cell, tierIndex) =>
              cell ? (
                <MatrixCell
                  cell={cell}
                  isLastRow={rowIndex === rows.length - 1}
                  key={cell.id}
                  variant={variant}
                />
              ) : (
                <div
                  aria-hidden
                  className="border-r border-b"
                  key={`empty-${tiers[tierIndex]?.tier}`}
                />
              ),
            )}
          </Fragment>
        ))}
      </div>
    </div>
  )
}
