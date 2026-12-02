import React, { ReactNode } from "react";

// SplitItem component for individual content sections
export const SplitItem = ({
  children,
  width,
}: {
  children: ReactNode;
  width?: number;
}) => {
  // On mobile, items are full width. On desktop (md+), apply width constraints
  const style = width
    ? ({
        '--split-width': `calc(${width}% - 0.5rem)`,
      } as React.CSSProperties)
    : {};

  const className = width
    ? "min-w-0 w-full md:w-auto md:flex-none md:[flex-basis:var(--split-width)] md:max-w-[var(--split-width)]"
    : "flex-1 min-w-0 w-full md:w-auto";

  return (
    <div className={className} style={style}>
      {children}
    </div>
  );
};

// SplitContent component for side-by-side layouts
export const SplitContent = ({
  children,
}: {
  children: ReactNode;
}) => {
  return (
    <div className="flex flex-col md:flex-row gap-4 items-start">
      {children}
    </div>
  );
};

// Center component for centering content horizontally
export const Center = ({ children }: { children: ReactNode }) => {
  return (
    <div className="flex w-full items-center justify-center">
      {children}
    </div>
  );
};

type WrapSide = "left" | "right";

const clampWrapWidth = (width: number) => Math.min(Math.max(width, 15), 70);

/**
 * Container for text that flows around a <WrapMedia>. It contains the float
 * (flow-root), so headings after it never wrap beside the media.
 */
export const WrapContent = ({ children }: { children: ReactNode }) => {
  return (
    <div data-slot="wrap-content" className="flow-root [&_p]:max-w-none">
      {children}
    </div>
  );
};

/**
 * Media pinned to the top-left or top-right corner of a <WrapContent>. Text
 * beside it fills the remaining width, then uses the full width once it clears
 * the media. On small screens the media stacks above the text instead.
 */
export const WrapMedia = ({
  children,
  side = "right",
  width = 40,
}: {
  children: ReactNode;
  side?: WrapSide;
  /** Percentage of the content width the media takes on desktop (15–70). */
  width?: number;
}) => {
  const style = {
    "--wrap-width": `${clampWrapWidth(width)}%`,
  } as React.CSSProperties;

  return (
    <div
      data-slot="wrap-media"
      data-side={side}
      style={style}
      className={
        "mx-auto mb-4 w-full max-w-sm md:mx-0 md:mt-1.5 md:mb-3 md:w-[var(--wrap-width)] md:max-w-none [&_img]:w-full [&>p]:m-0 " +
        (side === "left" ? "md:float-left md:mr-6" : "md:float-right md:ml-6")
      }
    >
      {children}
    </div>
  );
};
