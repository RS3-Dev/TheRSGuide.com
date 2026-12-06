import { renderToStaticMarkup } from "react-dom/server"
import { MemoryRouter } from "react-router"
import { describe, expect, it } from "vitest"

import { TableScroll, proseComponents } from "@/components/mdx/prose"

describe("MDX prose adapters", () => {
  it("routes internal links locally and opens external links safely", () => {
    const Link = proseComponents.a
    const markup = renderToStaticMarkup(
      <MemoryRouter>
        <Link href="/guides">Guides</Link>
        <Link href="https://runescape.wiki">Wiki</Link>
      </MemoryRouter>,
    )
    expect(markup).toMatch(/<a[^>]*href="\/guides"[^>]*>Guides<\/a>/)
    expect(markup).toMatch(/<a[^>]*href="https:\/\/runescape.wiki"[^>]*target="_blank"[^>]*rel="noreferrer"/)
    expect(markup.match(/target="_blank"/g)).toHaveLength(1)
  })

  it("keeps selected columns on one line in headers and cells while descriptions wrap", () => {
    const markup = renderToStaticMarkup(
      <TableScroll nowrapColumns={[1, 2]}>
        <table>
          <thead><tr><th>Icon</th><th>Prayer</th><th>Effect</th></tr></thead>
          <tbody><tr><td>Icon</td><td>Eclipsed Soul</td><td>A long healing description</td></tr></tbody>
        </table>
      </TableScroll>,
    )
    const cells = [...markup.matchAll(/<(?:th|td)\b([^>]*)>/g)].map((match) => match[1])
    expect(cells.map((attributes) => attributes.includes('data-nowrap="true"')))
      .toEqual([true, true, false, true, true, false])
    expect(markup).not.toContain("nowrapColumns=")
  })

  it("accounts for merged cells when applying column wrapping", () => {
    const markup = renderToStaticMarkup(
      <TableScroll nowrapColumns={[3]}>
        <table><tbody><tr><td colSpan={2}>Two columns</td><td>Keep together</td></tr></tbody></table>
      </TableScroll>,
    )
    expect(markup).toContain('<td colSpan="2">Two columns</td>')
    expect(markup).toContain('<td data-nowrap="true">Keep together</td>')
  })
})
