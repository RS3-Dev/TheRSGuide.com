import { useState } from 'react';

import { TableFrame } from '@/components/ui/table';
import { cn } from '@/lib/utils';

interface LegendItem {
  id: string;
  name: string;
  description: string;
  hoverImage: string;
  icon?: string;
}

interface InteractiveLegendProps {
  baseImage: string;
  items: LegendItem[];
}

export function InteractiveLegend({ baseImage, items }: InteractiveLegendProps) {
  const [activeItem, setActiveItem] = useState<string | null>(null);
  const [lockedItem, setLockedItem] = useState<string | null>(null);

  const hasIcons = items.some((item) => item.icon);

  const handlePreview = (itemId: string | null) => {
    if (!lockedItem) {
      setActiveItem(itemId);
    }
  };

  const handleToggle = (itemId: string) => {
    if (lockedItem === itemId) {
      setLockedItem(null);
      setActiveItem(null);
    } else {
      setLockedItem(itemId);
      setActiveItem(itemId);
    }
  };

  const displayedItem = items.find((item) => item.id === (lockedItem || activeItem));
  const currentImage = displayedItem?.hoverImage || baseImage;

  return (
    <div className="grid select-none grid-cols-1 items-start gap-4 md:grid-cols-[1fr_2fr]">
      <figure className="m-0">
        <img
          src={currentImage}
          alt={displayedItem ? `Preview highlighting ${displayedItem.name}` : 'Interactive preview'}
          className="block w-full rounded-lg border"
        />
        <figcaption className="mt-2 text-center text-xs text-muted-foreground">
          <span className="md:hidden">Tap a row to update the image</span>
          <span className="hidden md:inline">Hover or focus a row to preview, click to lock</span>
        </figcaption>
      </figure>

      <TableFrame>
        <table>
          <thead>
            <tr>
              {hasIcons && <th className="w-12">Icon</th>}
              <th>Name</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const isLocked = lockedItem === item.id;
              const isActive = !lockedItem && activeItem === item.id;

              return (
                <tr
                  key={item.id}
                  className={cn(
                    'cursor-pointer',
                    isActive && 'bg-muted',
                    isLocked && 'bg-primary/15 hover:bg-primary/20'
                  )}
                  onMouseEnter={() => handlePreview(item.id)}
                  onMouseLeave={() => handlePreview(null)}
                  onClick={() => handleToggle(item.id)}
                >
                  {hasIcons && <td className="text-center text-xl">{item.icon || ''}</td>}
                  <td className="font-semibold">
                    <button
                      type="button"
                      aria-pressed={isLocked}
                      onFocus={() => handlePreview(item.id)}
                      onBlur={() => handlePreview(null)}
                      onClick={(event) => {
                        event.stopPropagation();
                        handleToggle(item.id);
                      }}
                      className="-mx-1 rounded-sm px-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {item.name}
                    </button>
                  </td>
                  <td>{item.description}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </TableFrame>
    </div>
  );
}
