import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  buildGuideContent,
  documentPageMetadata,
  guideContentForMode,
  metadataHtml,
  versionedImagePath,
} from './guide-content-plugin.mjs'

const temporaryDirectories = []

afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map((directory) =>
    fs.rm(directory, { recursive: true, force: true })
  ))
})

async function fixtureContent(playerComponent = '<PlayerSearch />') {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'rs-guide-content-'))
  temporaryDirectories.push(root)
  const guidesDirectory = path.join(root, 'content', 'guides')
  const leaguesDirectory = path.join(root, 'content', 'leagues')
  await fs.mkdir(guidesDirectory, { recursive: true })
  await fs.mkdir(leaguesDirectory, { recursive: true })
  await Promise.all([
    fs.writeFile(path.join(guidesDirectory, 'index.mdx'), `---
title: Fixture Guide
navigationTitle: Fixture Navigation
description: A fixture guide used to verify manifest behavior.
header: false
unlisted: true
---
## First heading

Searchable fixture prose.

${playerComponent}

### Second heading
`),
    fs.writeFile(path.join(guidesDirectory, 'meta.json'), JSON.stringify({
      pages: ['index'],
    })),
    fs.writeFile(path.join(leaguesDirectory, 'index.mdx'), `---
title: Fixture League
description: A fixture League guide.
---
League content.
`),
    fs.writeFile(path.join(leaguesDirectory, 'meta.json'), JSON.stringify({
      pages: ['index'],
    })),
  ])
  return buildGuideContent(root)
}

describe('guide content build manifest', () => {
  it.each(['<PlayerSearch />', 'Requires <SkillRequirement skill="Crafting" level={10} />.'])(
    'precomputes route behavior and enables player data for %s', async (playerComponent) => {
    const { documents, metadata } = await fixtureContent(playerComponent)

    expect(documents.find((document) => document.path === '/guides')).toMatchObject({
      title: 'Fixture Guide',
      navigationTitle: 'Fixture Navigation',
      requiresPlayerData: true,
      hasTableOfContents: true,
      showPageHeader: false,
      unlisted: true,
      ogImage: '/og/guides.png',
      ogImageAlt: 'Fixture Guide guide preview',
      socialSection: 'RuneScape Guides',
      searchText: expect.stringContaining('Searchable fixture prose'),
      tableOfContents: [
        { id: 'first-heading', text: 'First heading', level: 2 },
        { id: 'second-heading', text: 'Second heading', level: 3 },
      ],
    })
    expect(metadata).toEqual([
      { sourcePath: '../../content/guides/meta.json', pages: ['index'] },
      { sourcePath: '../../content/leagues/meta.json', pages: ['index'] },
    ])
  })

  it('renders complete social metadata for guide links', () => {
    const html = metadataHtml({
      path: '/guides/mid-game/invention',
      title: 'Invention | The RS Guide',
      description: 'The elite skill that enhances your gear with powerful perks',
      ogImage: '/og/guides-mid-game-invention.png',
      ogImageAlt: 'Invention guide preview',
      generatedOgImage: true,
      section: 'Mid Game',
      type: 'article',
      tags: ['RuneScape', 'Mid Game', 'Guide'],
    }, 'https://thersguide.com')

    expect(html).toContain('<title>Invention | The RS Guide</title>')
    expect(html).toContain('property="og:title" content="The RS Guide | Invention"')
    expect(html).toContain('name="twitter:title" content="The RS Guide | Invention"')
    expect(html).toContain('property="og:image:width" content="1200"')
    expect(html).toContain('property="og:image:alt" content="Invention guide preview"')
    expect(html).toContain('property="article:section" content="Mid Game"')
    expect(html).toContain('property="article:tag" content="RuneScape"')
    expect(html).toContain('name="twitter:card" content="summary_large_image"')
  })

  it('versions generated preview images by content so link caches refresh', () => {
    const first = versionedImagePath('/og/home.png', Buffer.from('first'))
    expect(first).toMatch(/^\/og\/home\.png\?v=[0-9a-f]{10}$/)
    expect(versionedImagePath('/og/home.png', Buffer.from('first'))).toBe(first)
    expect(versionedImagePath('/og/home.png', Buffer.from('second'))).not.toBe(first)
  })

  it('creates fallback preview metadata when a description is omitted', () => {
    expect(documentPageMetadata({
      path: '/fixture',
      title: 'Fixture',
      ogImage: '/fixture.png',
      ogImageAlt: 'Fixture preview',
      generatedOgImage: true,
      socialSection: 'Fixtures',
      socialIcon: 'thieving',
    })).toMatchObject({
      path: '/fixture',
      title: 'Fixture | The RS Guide',
      cardTitle: 'Fixture',
      description: 'Read Fixture on The RS Guide.',
      type: 'article',
      section: 'Fixtures',
      icon: 'thieving',
    })
  })

  it('excludes Leagues documents and metadata outside Leagues mode', async () => {
    const content = await fixtureContent()
    const normalContent = guideContentForMode(content, false)
    const leaguesContent = guideContentForMode(content, true)

    expect(normalContent.documents.some((document) => document.section === 'leagues')).toBe(false)
    expect(normalContent.metadata.some((entry) => entry.sourcePath.includes('/leagues/'))).toBe(false)
    expect(leaguesContent.documents.some((document) => document.section === 'leagues')).toBe(true)
  })

})
