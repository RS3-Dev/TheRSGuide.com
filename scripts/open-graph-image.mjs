import { promises as fs } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import opentype from 'opentype.js'
import sharp from 'sharp'

export const OPEN_GRAPH_IMAGE_WIDTH = 1200
export const OPEN_GRAPH_IMAGE_HEIGHT = 630

const COLORS = Object.freeze({
  background: '#0a0908',
  bronze: '#cc9a63',
  foreground: '#efe4d2',
  emblem: '#15110d',
  emblemBorder: '#735a3e',
})

// Text is drawn as vector paths from these files, so the image looks the same
// whatever fonts the build machine has installed.
const FONT_FILES = Object.freeze({
  brand: '@fontsource/cinzel/files/cinzel-latin-700-normal.woff',
  title: '@fontsource/source-serif-4/files/source-serif-4-latin-700-normal.woff',
})

const LAYOUT = Object.freeze({
  left: 72,
  top: 72,
  brandSize: 38,
  brandTracking: 2.8,
  brandGap: 40,
  titleSizes: [84, 80, 76, 72, 68, 64, 60, 56],
  titlePreferredMinimum: 68,
  titleLineHeight: 1.08,
  titleMaxLines: 3,
  emblemSize: 270,
  emblemRight: 84,
  emblemGap: 56,
  iconScale: 3,
})

const EMBLEM_X = OPEN_GRAPH_IMAGE_WIDTH - LAYOUT.emblemRight - LAYOUT.emblemSize
const EMBLEM_Y = (OPEN_GRAPH_IMAGE_HEIGHT - LAYOUT.emblemSize) / 2
export const OPEN_GRAPH_TITLE_MAX_WIDTH = EMBLEM_X - LAYOUT.emblemGap - LAYOUT.left

const require = createRequire(import.meta.url)
let fontsPromise

const loadFonts = () => {
  fontsPromise ??= Promise.all(Object.entries(FONT_FILES).map(async ([key, file]) => {
    const data = await fs.readFile(require.resolve(file))
    return [key, opentype.parse(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength))]
  })).then(Object.fromEntries)
  return fontsPromise
}

const round = (value) => Math.round(value * 100) / 100

const capHeight = (font, size) =>
  (font.tables.os2.sCapHeight || font.ascender * 0.7) / font.unitsPerEm * size

const trackedWidth = (font, text, size, tracking = 0) =>
  font.getAdvanceWidth(text, size) + tracking * Math.max(text.length - 1, 0)

const textPath = (font, text, x, baseline, size, tracking = 0) => {
  if (!tracking) return font.getPath(text, x, baseline, size).toPathData(2)
  let cursor = x
  return [...text].map((character) => {
    const data = font.getPath(character, cursor, baseline, size).toPathData(2)
    cursor += font.getAdvanceWidth(character, size) + tracking
    return data
  }).join('')
}

export const missingGlyphs = (font, text) =>
  [...new Set([...text].filter((character) =>
    character.trim() && font.charToGlyph(character).index === 0
  ))]

const wrapWords = (font, words, size, maxWidth) => {
  const lines = []
  for (const word of words) {
    const current = lines.at(-1)
    const candidate = current ? `${current} ${word}` : word
    if (current && font.getAdvanceWidth(candidate, size) > maxWidth) lines.push(word)
    else if (current) lines[lines.length - 1] = candidate
    else lines.push(word)
  }
  return lines
}

const ellipsize = (font, line, size, maxWidth) => {
  let text = line
  while (text && font.getAdvanceWidth(`${text}…`, size) > maxWidth) {
    text = text.slice(0, -1).trimEnd()
  }
  return `${text.replace(/[.,;:!?&]$/, '').trimEnd()}…`
}

/**
 * Picks the title size from measured line widths. Fewer lines win while the
 * text stays at least `titlePreferredMinimum`; otherwise the largest size that
 * fits in three lines.
 */
export const layoutTitle = (font, title, maxWidth = OPEN_GRAPH_TITLE_MAX_WIDTH) => {
  const words = title.trim().split(/\s+/).filter(Boolean)
  const candidates = LAYOUT.titleSizes
    .map((size) => ({ size, lines: wrapWords(font, words, size, maxWidth) }))
    .filter(({ size, lines }) => lines.length <= LAYOUT.titleMaxLines
      && lines.every((line) => font.getAdvanceWidth(line, size) <= maxWidth))
  const preferred = candidates.filter(({ size }) => size >= LAYOUT.titlePreferredMinimum)
  const pool = preferred.length ? preferred : candidates
  if (pool.length) {
    const fewestLines = Math.min(...pool.map(({ lines }) => lines.length))
    return pool.find(({ lines }) => lines.length === fewestLines)
  }

  const size = LAYOUT.titleSizes.at(-1)
  const lines = wrapWords(font, words, size, maxWidth).slice(0, LAYOUT.titleMaxLines)
  const last = lines.length - 1
  lines[last] = ellipsize(font, lines[last], size, maxWidth)
  return { size, lines }
}

const skillIconPath = (root, icon) =>
  /^[a-z]+$/.test(icon) ? path.join(root, 'public', 'skills', `${icon}.png`) : null

const emblemIcon = async (root, icon) => {
  const file = icon && skillIconPath(root, icon)
  if (!file) return null
  try {
    await fs.access(file)
  } catch {
    return null
  }
  // RuneScape icons are small pixel art, so scale them by a whole number with
  // nearest-neighbour sampling to keep the edges crisp.
  const source = sharp(file)
  const { width = 0, height = 0 } = await source.metadata()
  const scaledWidth = width * LAYOUT.iconScale
  const scaledHeight = height * LAYOUT.iconScale
  const png = await source
    .resize(scaledWidth, scaledHeight, { kernel: 'nearest' })
    .png()
    .toBuffer()
  return { width: scaledWidth, height: scaledHeight, data: png.toString('base64') }
}

const renderEmblem = (fonts, image) => {
  const centerX = EMBLEM_X + LAYOUT.emblemSize / 2
  const centerY = EMBLEM_Y + LAYOUT.emblemSize / 2
  const frame = `
    <rect x="${EMBLEM_X - 14}" y="${EMBLEM_Y - 14}" width="${LAYOUT.emblemSize + 28}" height="${LAYOUT.emblemSize + 28}" rx="16" fill="none" stroke="${COLORS.bronze}" stroke-opacity="0.1" stroke-width="2" />
    <rect x="${EMBLEM_X}" y="${EMBLEM_Y}" width="${LAYOUT.emblemSize}" height="${LAYOUT.emblemSize}" rx="10" fill="${COLORS.emblem}" stroke="${COLORS.emblemBorder}" stroke-width="2" />`

  if (image) {
    return `${frame}
    <image x="${round(centerX - image.width / 2)}" y="${round(centerY - image.height / 2)}" width="${image.width}" height="${image.height}" href="data:image/png;base64,${image.data}" />`
  }

  const size = 118
  const tracking = 2
  const width = trackedWidth(fonts.brand, 'RS', size, tracking)
  const baseline = centerY + capHeight(fonts.brand, size) / 2
  return `${frame}
    <path d="${textPath(fonts.brand, 'RS', round(centerX - width / 2), round(baseline), size, tracking)}" fill="${COLORS.bronze}" />`
}

export const openGraphImagePath = (route) => {
  const slug = route.split('/').filter(Boolean).join('-') || 'home'
  return `/og/${slug}.png`
}

export async function renderOpenGraphSvg({ root, title, icon }) {
  const fonts = await loadFonts()
  const normalizedTitle = String(title ?? '').trim() || 'The RS Guide'
  const titleText = layoutTitle(fonts.title, normalizedTitle)
  const lineHeight = titleText.size * LAYOUT.titleLineHeight

  // The brand sits at the top. The title is centred on the emblem, measured from
  // its cap height to the last baseline, but never closer than brandGap to the brand.
  const brandBaseline = LAYOUT.top + capHeight(fonts.brand, LAYOUT.brandSize)
  const titleCap = capHeight(fonts.title, titleText.size)
  const titleHeight = titleCap + lineHeight * (titleText.lines.length - 1)
  const titleTop = Math.max(
    (OPEN_GRAPH_IMAGE_HEIGHT - titleHeight) / 2,
    brandBaseline + LAYOUT.brandGap,
  )
  const firstTitleBaseline = titleTop + titleCap

  let brandX = LAYOUT.left
  const brand = [
    ['THE ', COLORS.foreground],
    ['RS', COLORS.bronze],
    [' GUIDE', COLORS.foreground],
  ].map(([text, fill]) => {
    const data = textPath(fonts.brand, text, round(brandX), round(brandBaseline), LAYOUT.brandSize, LAYOUT.brandTracking)
    brandX += trackedWidth(fonts.brand, text, LAYOUT.brandSize, LAYOUT.brandTracking) + LAYOUT.brandTracking
    return `<path d="${data}" fill="${fill}" />`
  }).join('\n    ')

  const titlePaths = titleText.lines.map((line, index) =>
    textPath(fonts.title, line, LAYOUT.left, round(firstTitleBaseline + index * lineHeight), titleText.size)
  ).join('')

  const label = normalizedTitle
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('"', '&quot;')

  return `<svg width="${OPEN_GRAPH_IMAGE_WIDTH}" height="${OPEN_GRAPH_IMAGE_HEIGHT}" viewBox="0 0 ${OPEN_GRAPH_IMAGE_WIDTH} ${OPEN_GRAPH_IMAGE_HEIGHT}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${label} preview">
    <rect width="${OPEN_GRAPH_IMAGE_WIDTH}" height="${OPEN_GRAPH_IMAGE_HEIGHT}" fill="${COLORS.background}" />
    ${brand}
    <path d="${titlePaths}" fill="${COLORS.foreground}" />
    ${renderEmblem(fonts, await emblemIcon(root, icon))}
  </svg>`
}

export async function generateOpenGraphImage({ root, outputDirectory, title, icon }) {
  const svg = await renderOpenGraphSvg({ root, title, icon })
  await fs.mkdir(path.dirname(outputDirectory), { recursive: true })
  await sharp(Buffer.from(svg))
    .png({ compressionLevel: 9 })
    .toFile(outputDirectory)
}

export const loadOpenGraphFonts = loadFonts
