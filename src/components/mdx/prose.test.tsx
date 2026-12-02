import { renderToStaticMarkup } from "react-dom/server"
import { MemoryRouter } from "react-router"
import { describe, expect, it } from "vitest"

import { Callout, DocCard, TableScroll, proseComponents } from "@/components/mdx/prose"
import { mdxComponents } from "@/mdx_components/mdx-components"

describe("MDX prose adapters", () => {
  it("preserves authored prose semantics", () => {
    const Heading1 = proseComponents.h1
    const Heading = proseComponents.h2
    const Link = proseComponents.a
    const Code = proseComponents.code
    const Pre = proseComponents.pre
    const Quote = proseComponents.blockquote
    const List = proseComponents.ul
    const ListItem = proseComponents.li
    const Table = proseComponents.table

    const markup = renderToStaticMarkup(
      <>
        <Heading1 id="page-section">Page section</Heading1>
        <Heading id="overview">Overview</Heading>
        <Link href="https://runescape.wiki">RuneScape Wiki</Link>
        <Code>ability</Code>
        <Pre>
          <Code>resonance</Code>
        </Pre>
        <Quote>Use defensives.</Quote>
        <List>
          <ListItem>Prepare</ListItem>
        </List>
        <Table>
          <thead>
            <tr>
              <th>Requirement</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Level 50</td>
            </tr>
          </tbody>
        </Table>
      </>
    )

    expect(markup).toContain('id="page-section"')
    expect(markup).toContain('id="overview"')
    expect(markup).toContain('href="https://runescape.wiki"')
    expect(markup).toContain('target="_blank"')
    expect(markup).toContain('rel="noreferrer"')
    expect(markup).toContain("<blockquote")
    expect(markup).toContain("<table")
    expect(markup).toContain('data-slot="table-frame"')
    expect(markup).toContain("<li")
  })

  it("registers TableScroll as the authored MDX table boundary", () => {
    const markup = renderToStaticMarkup(
      <TableScroll aria-label="Scrollable requirements">
        <table>
          <tbody>
            <tr>
              <td>Requirement</td>
            </tr>
          </tbody>
        </table>
      </TableScroll>
    )

    expect(markup).toContain('data-slot="table-frame"')
    expect(markup).toContain("Requirement")
    expect(mdxComponents.TableScroll).toBe(TableScroll)
  })

  it("renders navigation cards as links", () => {
    const markup = renderToStaticMarkup(
      <MemoryRouter>
        <DocCard title="Early Game Progression" href="/guides/early-game" />
      </MemoryRouter>
    )

    expect(markup).toContain('href="/guides/early-game"')
    expect(markup).toContain("Early Game Progression")
    expect(markup).toContain('aria-hidden="true"')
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

  it("renders callouts with a default label and registers them for MDX", () => {
    const markup = renderToStaticMarkup(
      <>
        <Callout type="tip">Drag abilities onto your bars.</Callout>
        <Callout type="warning" title="Careful">Not safe-spottable.</Callout>
      </>
    )

    expect(markup).toContain('data-type="tip"')
    expect(markup).toContain(">Tip</div>")
    expect(markup).toContain(">Careful</div>")
    expect(mdxComponents.Callout).toBe(Callout)
  })
})
