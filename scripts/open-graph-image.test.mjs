import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import sharp from 'sharp'
import { afterEach, describe, expect, it } from 'vitest'
import { socialIcon } from './guide-content-plugin.mjs'
import {
  generateOpenGraphImage,
  layoutTitle,
  loadOpenGraphFonts,
  missingGlyphs,
  OPEN_GRAPH_IMAGE_HEIGHT,
  OPEN_GRAPH_TITLE_MAX_WIDTH,
  openGraphImagePath,
  OPEN_GRAPH_IMAGE_WIDTH,
  renderOpenGraphSvg,
} from './open-graph-image.mjs'

const temporaryDirectories = []

afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map((directory) =>
    fs.rm(directory, { recursive: true, force: true })
  ))
})

const contentTitles = async () => {
  const titles = []
  const walk = async (directory) => {
    for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name)
      if (entry.isDirectory()) await walk(file)
      else if (entry.name.endsWith('.mdx')) {
        const match = /^title:\s*["']?(.+?)["']?\s*$/m.exec(await fs.readFile(file, 'utf8'))
        if (match) titles.push(match[1])
      }
    }
  }
  await walk(path.join(process.cwd(), 'content'))
  return titles
}

describe('Open Graph image generation', () => {
  it('uses stable route-specific image paths', () => {
    expect(openGraphImagePath('/')).toBe('/og/home.png')
    expect(openGraphImagePath('/guides/mid-game/invention')).toBe(
      '/og/guides-mid-game-invention.png',
    )
  })

  it('renders the social preview at the recommended dimensions', async () => {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'rs-guide-og-'))
    temporaryDirectories.push(directory)
    const output = path.join(directory, 'preview.png')

    await generateOpenGraphImage({
      root: process.cwd(),
      outputDirectory: output,
      title: 'Chaotic and Ruinous Weapons',
      icon: 'dungeoneering',
    })

    await expect(sharp(output).metadata()).resolves.toMatchObject({
      format: 'png',
      width: OPEN_GRAPH_IMAGE_WIDTH,
      height: OPEN_GRAPH_IMAGE_HEIGHT,
    })
  })

  it('draws text as paths so output does not depend on installed fonts', async () => {
    const svg = await renderOpenGraphSvg({ root: process.cwd(), title: 'Relics', icon: 'thieving' })

    expect(svg).not.toContain('<text')
    expect(svg).not.toContain('@font-face')
    expect(svg).not.toContain('Gradient')
    expect(svg).toContain('<rect width="1200" height="630" fill="#0a0908" />')
    expect(svg).toContain('href="data:image/png;base64,')
  })

  it('falls back to the monogram for unknown or unsafe icons', async () => {
    for (const icon of [undefined, 'not-a-skill', '../../package']) {
      const svg = await renderOpenGraphSvg({ root: process.cwd(), title: 'Glossary', icon })
      expect(svg).not.toContain('<image')
    }
  })

  it('fits every guide title inside the text column with available glyphs', async () => {
    const { title: font } = await loadOpenGraphFonts()
    const titles = await contentTitles()
    expect(titles.length).toBeGreaterThan(50)

    for (const title of [...titles, 'The RS Guide', 'Player Progression']) {
      const { size, lines } = layoutTitle(font, title)
      expect(missingGlyphs(font, title), title).toEqual([])
      expect(lines.length, title).toBeLessThanOrEqual(3)
      expect(lines.join(' '), title).toBe(title.trim().split(/\s+/).join(' '))
      for (const line of lines) {
        expect(font.getAdvanceWidth(line, size), `${title}: ${line}`)
          .toBeLessThanOrEqual(OPEN_GRAPH_TITLE_MAX_WIDTH)
      }
    }
  })

  it('shrinks and then truncates titles that cannot fit', async () => {
    const { title: font } = await loadOpenGraphFonts()
    const { size, lines } = layoutTitle(font, 'An extraordinarily long title '.repeat(6))
    expect(size).toBe(56)
    expect(lines).toHaveLength(3)
    expect(lines[2].endsWith('…')).toBe(true)
  })
})

describe('social preview icons', () => {
  it('uses the most specific skill or combat style in the route', () => {
    expect(socialIcon(['guides', 'necromancy', 'basic-abilities'])).toBe('necromancy')
    expect(socialIcon(['guides', 'gear-recommendations', 'melee'])).toBe('attack')
    expect(socialIcon(['guides', 'range'])).toBe('ranged')
    expect(socialIcon(['guides', 'mid-game', 'invention'])).toBe('invention')
    expect(socialIcon(['setup', 'glossary'])).toBeNull()
  })

  it('accepts a frontmatter override only for known skills', () => {
    expect(socialIcon(['guides', 'mid-game', 'vault-of-hereditas'], 'thieving')).toBe('thieving')
    expect(socialIcon(['setup', 'glossary'], '../secret')).toBeNull()
  })
})
