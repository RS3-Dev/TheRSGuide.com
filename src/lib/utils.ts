import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// Teach tailwind-merge the component type scale from src/index.css, so
// text-ui/text-meta count as font sizes and not as text colors.
const twMerge = extendTailwindMerge({
  extend: { theme: { text: ["ui", "meta"] } },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
