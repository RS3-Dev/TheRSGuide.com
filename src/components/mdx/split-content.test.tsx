import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { WrapContent, WrapMedia } from "@/components/mdx/split-content"
import { mdxComponents } from "@/mdx_components/mdx-components"

describe("WrapContent", () => {
  it("floats media to the requested corner and contains the float", () => {
    const markup = renderToStaticMarkup(
      <WrapContent>
        <WrapMedia side="left" width={30}>
          <img src="/tooltip.png" alt="Tooltip" />
        </WrapMedia>
        <p>Text that flows around the media.</p>
      </WrapContent>
    )

    expect(markup).toContain('data-slot="wrap-content"')
    expect(markup).toContain("flow-root")
    expect(markup).toContain('data-side="left"')
    expect(markup).toContain("md:float-left")
    expect(markup).toContain("--wrap-width:30%")
  })

  it("defaults to the right corner and clamps the width", () => {
    const markup = renderToStaticMarkup(
      <WrapMedia width={95}>
        <img src="/tooltip.png" alt="Tooltip" />
      </WrapMedia>
    )

    expect(markup).toContain("md:float-right")
    expect(markup).toContain("--wrap-width:70%")
  })

  it("is registered for MDX", () => {
    expect(mdxComponents.WrapContent).toBe(WrapContent)
    expect(mdxComponents.WrapMedia).toBe(WrapMedia)
  })
})
