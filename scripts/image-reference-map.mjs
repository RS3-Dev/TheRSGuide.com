import fs from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import ts from 'typescript'
import { buildGuideContent } from './guide-content-plugin.mjs'

// Read-only source analysis. This script never accesses or mutates R2.
const root = process.cwd()
const outputArgument = process.argv.find((argument) => argument.startsWith('--output='))
const output = path.resolve(root, outputArgument?.slice('--output='.length) ?? 'docs/image-migration')
const slash = (value) => value.replaceAll('\\', '/')
const files = new Map()
async function walk(directory) {
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    const absolute = path.join(directory, entry.name)
    if (entry.isDirectory()) await walk(absolute)
    else if (/\.(?:tsx?|jsx?|mjs|json|mdx|css|html)$/.test(entry.name) && !/\.(?:test|spec|d)\.[cm]?[jt]sx?$/.test(entry.name)) {
      files.set(slash(path.relative(root, absolute)), await fs.readFile(absolute, 'utf8'))
    }
  }
}
await walk(path.join(root, 'content'))
await walk(path.join(root, 'src'))
await walk(path.join(root, 'shared'))
files.set('index.html', await fs.readFile('index.html', 'utf8'))
const resolve = (from, specifier) => {
  const base = specifier.startsWith('@/') ? `src/${specifier.slice(2)}`
    : specifier.startsWith('.') ? slash(path.normalize(path.join(path.dirname(from), specifier))) : null
  return base && [base, base.replace(/\.js$/, '.ts'), ...['.ts', '.tsx', '.js', '.jsx', '.json', '.mdx', '/index.ts', '/index.tsx'].map((ext) => base + ext)].find((file) => files.has(file))
}
const dependencies = new Map()
const unresolvedImports = []
for (const [file, text] of files) {
  const specs = new Set()
  if (file.endsWith('.mdx')) {
    for (const match of text.matchAll(/\b(?:from\s*|import\s*)['"]([^'"]+)['"]/g)) specs.add(match[1])
  } else if (/\.[cm]?[jt]sx?$/.test(file)) {
    const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
    function visit(node) {
      if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) specs.add(node.moduleSpecifier.text)
      if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword && node.arguments[0] && ts.isStringLiteral(node.arguments[0])) specs.add(node.arguments[0].text)
      ts.forEachChild(node, visit)
    }
    visit(source)
  }
  dependencies.set(file, [...specs].map((specifier) => {
    const target = resolve(file, specifier)
    if (!target && (specifier.startsWith('@/') || specifier.startsWith('.')) && !/\.(css|svg|png)$/.test(specifier)) unresolvedImports.push({ file, specifier })
    return target
  }).filter(Boolean))
}
const registryFile = 'src/mdx_components/mdx-components.tsx'
const registry = files.get(registryFile)
const components = new Map()
for (const match of registry.matchAll(/const (\w+) = lazy\(\(\) => import\(['"]([^'"]+)['"]\)/g)) components.set(match[1], resolve(registryFile, match[2]))
for (const match of registry.matchAll(/import\s*{([^}]+)}\s*from\s*['"]([^'"]+)['"]/g)) {
  for (const name of match[1].split(',').map((name) => name.trim())) components.set(name, resolve(registryFile, match[2]))
}
const { documents, metadata } = await buildGuideContent(root)
const routeRoots = documents.map((doc) => ({ route: doc.path, file: doc.sourcePath.replace('../../', ''), title: doc.title }))
routeRoots.push({ route: '/', file: 'src/pages/home-page.tsx', title: 'Home' }, { route: '/privacy', file: 'src/pages/privacy-page.tsx', title: 'Privacy' }, { route: '/extras/player', file: 'src/pages/player-page.tsx', title: 'Player' })
const fileRoutes = new Map()
for (const { route, file } of routeRoots) {
  const visited = new Set()
  function trace(current) {
    if (!current || visited.has(current) || current === registryFile || current === 'src/lib/content.ts') return
    visited.add(current)
    if (!fileRoutes.has(current)) fileRoutes.set(current, new Set())
    fileRoutes.get(current).add(route)
    for (const dependency of dependencies.get(current) ?? []) trace(dependency)
    if (current.endsWith('.mdx')) {
      for (const match of files.get(current).matchAll(/<([A-Z]\w*)\b/g)) trace(components.get(match[1]))
    }
  }
  trace(file)
}
const references = []
const dynamicReferences = []
const imageExtension = /\.(png|jpe?g|gif|webp|svg|avif|ico)(?:[?#].*)?$/i
for (const [file, text] of files) {
  for (const match of text.matchAll(/`([^`]*\$\{[^`]*\.(?:png|jpe?g|gif|webp|svg|avif)[^`]*)`/g)) {
    dynamicReferences.push({ file, line: text.slice(0, match.index).split('\n').length, template: match[1], routes: [...(fileRoutes.get(file) ?? [])].sort(), evidence: 'dynamic-template-potential-usage' })
  }
  // Include remote images and public root paths, excluding ordinary page hyperlinks.
  const pattern = /https?:\/\/[^\s"'`<>\]}]+|\/(?:skills|images|og)\/[^\s"'`<>\]}]+/g
  for (const match of text.matchAll(pattern)) {
    const url = match[0].replace(/[),;]+$/, '').replaceAll('&amp;', '&')
    if (!imageExtension.test(url)) continue
    const line = text.slice(0, match.index).split('\n').length
    if (url.includes('${')) continue
    const storage = url.startsWith('https://media.thersguide.com/') ? 'r2' : url.startsWith('/') ? 'local' : 'external'
    const routes = [...(fileRoutes.get(file) ?? [])].sort()
    references.push({ file, line, url, storage, routes, evidence: file.endsWith('.mdx') ? 'direct-content-reference' : 'dependency-reachable-potential-usage' })
  }
}
const grouped = new Map()
for (const reference of references) {
  if (!grouped.has(reference.url)) grouped.set(reference.url, [])
  grouped.get(reference.url).push(reference)
}
function category(url) {
  if (/\/skills\//i.test(url)) return 'skills'
  if (/\/favicon\//i.test(url)) return 'branding'
  if (/\/images\/gui\/mapmarker\.png$/i.test(url)) return 'ui'
  if (/\/leagues-2\/(relics|blessings)\//.test(url)) return `leagues/${url.includes('/relics/') ? 'relics' : 'blessings'}`
  return null
}
const assets = [...grouped].sort(([a], [b]) => a.localeCompare(b)).map(([url, refs]) => ({
  sourceUrl: url,
  sourceKey: refs[0].storage === 'r2' ? decodeURIComponent(new URL(url).pathname.slice(1)) : null,
  storage: refs[0].storage,
  category: category(url) ?? 'route-content',
  routes: [...new Set(refs.flatMap((ref) => ref.routes))].sort(),
  references: refs,
}))
const destinations = []
for (const asset of assets.filter((asset) => asset.storage === 'r2')) {
  const general = asset.category !== 'route-content'
  const scopes = general ? [`assets/${asset.category}`] : asset.routes.map((route) => route === '/' ? 'home' : route.slice(1))
  const name = path.posix.basename(asset.sourceKey).replace(/\.[^.]+$/, '').replace(/^\d{13}-/, '').normalize('NFKD').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'image'
  const extension = path.posix.extname(asset.sourceKey).toLowerCase()
  for (const scope of scopes) destinations.push({
    sourceUrl: asset.sourceUrl, sourceKey: asset.sourceKey,
    route: general ? null : `/${scope === 'home' ? '' : scope}`,
    category: asset.category, proposedKey: `${scope}/${name}${extension === '.svg' ? '.svg' : '.webp'}`,
    conversion: extension === '.svg' ? 'preserve-vector' : extension === '.gif' ? 'animated-webp-review' : 'webp',
    status: 'proposed-not-uploaded',
    review: general ? 'General asset classification proposed; confirm before migration.' : null,
  })
}
const collisions = new Map()
for (const row of destinations) {
  if (!collisions.has(row.proposedKey)) collisions.set(row.proposedKey, new Set())
  collisions.get(row.proposedKey).add(row.sourceUrl)
}
for (const row of destinations) {
  if (collisions.get(row.proposedKey).size > 1) row.proposedKey = row.proposedKey.replace(/\.(webp|svg)$/, `-${createHash('sha256').update(row.sourceUrl).digest('hex').slice(0, 8)}.$1`)
}
const publicAssets = []
async function scanPublic(directory) {
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    const absolute = path.join(directory, entry.name)
    if (entry.isDirectory()) await scanPublic(absolute)
    else if (imageExtension.test(entry.name)) publicAssets.push(`/${slash(path.relative(path.join(root, 'public'), absolute))}`)
  }
}
await scanPublic(path.join(root, 'public'))
const summary = {
  routesScanned: routeRoots.length,
  referenceOccurrences: references.length,
  uniqueR2Images: assets.filter((asset) => asset.storage === 'r2').length,
  uniqueExternalImages: assets.filter((asset) => asset.storage === 'external').length,
  uniqueLiteralLocalImages: assets.filter((asset) => asset.storage === 'local').length,
  publicImageFiles: publicAssets.length,
  proposedDestinations: destinations.length,
  routeSpecificDestinations: destinations.filter((row) => row.route !== null).length,
  generalAssetDestinations: destinations.filter((row) => row.route === null).length,
  multiRouteR2Images: assets.filter((asset) => asset.storage === 'r2' && asset.routes.length > 1).length,
  unmappedR2Images: assets.filter((asset) => asset.storage === 'r2' && !asset.routes.length).map((asset) => asset.sourceUrl),
}
await fs.mkdir(output, { recursive: true })
const mapText = JSON.stringify({ schemaVersion: 1, bucket: 'thersguide', publicOrigin: 'https://media.thersguide.com', summary, assets, destinations, dynamicReferences, publicAssets: publicAssets.sort(), unresolvedImports, metadata }, null, 2) + '\n'
try {
  const uploaded = JSON.parse(await fs.readFile(path.join(output, 'upload-manifest.json'), 'utf8'))
  if (uploaded.referenceMapSha256 !== createHash('sha256').update(mapText).digest('hex')) throw new Error('This map has uploaded assets. Preserve the historical snapshot; use --output=docs/image-migration-next for a new scan.')
} catch (error) { if (error.code !== 'ENOENT') throw error }
await fs.writeFile(path.join(output, 'reference-map.json'), mapText)
const csv = (rows) => rows.map((row) => row.map((value) => `"${String(value ?? '').replaceAll('"', '""')}"`).join(',')).join('\n') + '\n'
await fs.writeFile(path.join(output, 'references.csv'), csv([
  ['storage', 'source_url', 'file', 'line', 'route', 'evidence'],
  ...references.flatMap((ref) => (ref.routes.length ? ref.routes : ['UNRESOLVED']).map((route) => [ref.storage, ref.url, ref.file, ref.line, route, ref.evidence])),
]))
await fs.writeFile(path.join(output, 'destinations.csv'), csv([
  ['source_url', 'source_key', 'route', 'category', 'proposed_key', 'conversion', 'status', 'review'],
  ...destinations.map((row) => [row.sourceUrl, row.sourceKey, row.route ?? 'GENERAL ASSET', row.category, row.proposedKey, row.conversion, row.status, row.review]),
]))
const markdownCell = (value) => String(value ?? '').replaceAll('|', '\\|').replaceAll('\n', ' ')
await fs.writeFile(path.join(output, 'route-map.md'), [
  '# Proposed R2 image destinations', '',
  'Generated by `node scripts/image-reference-map.mjs`. Proposals only; no objects have been uploaded or changed.', '',
  'Each route-content image gets a separate destination for every consuming route. General icons are proposed under `assets/`. Route associations from component imports are potential usage, not proof every image renders on that route.', '',
  '| Route or asset category | Current R2 key | Proposed R2 key | Conversion |',
  '| --- | --- | --- | --- |',
  ...[...destinations].sort((a, b) => a.proposedKey.localeCompare(b.proposedKey)).map((row) => `| ${[row.route ?? row.category, row.sourceKey, row.proposedKey, row.conversion].map(markdownCell).join(' | ')} |`), '',
].join('\n'))
await fs.writeFile(path.join(output, 'README.md'), `# Image reference map

Regenerate from the repository root with \`node scripts/image-reference-map.mjs\`.
This reads source files and writes these reports; it never calls R2 or updates website links.

## Inventory

- ${summary.routesScanned} route roots scanned, including all MDX documents and the home, privacy, and player pages.
- ${summary.uniqueR2Images} unique R2 image URLs, across ${new Set(assets.filter((asset) => asset.storage === 'r2').flatMap((asset) => asset.routes)).size} consuming routes.
- ${summary.routeSpecificDestinations} proposed route-content destinations and ${summary.generalAssetDestinations} proposed general asset destinations.
- ${summary.uniqueExternalImages} unique external image URLs, kept outside the R2 migration.
- ${summary.publicImageFiles} image files in public/, including 29 skill icons. These stay local for this proposal.
- ${dynamicReferences.length} dynamic image templates recorded separately.
- ${summary.unmappedR2Images.length} R2 images without a consuming route; ${unresolvedImports.length} unresolved local module imports.

## Files

- [Route map](route-map.md): readable current-key to proposed-key map.
- [Destinations CSV](destinations.csv): one row per proposed upload, with route, category, and conversion.
- [References CSV](references.csv): source file, line number, URL, consuming route, and evidence for each reference.
- [Complete JSON](reference-map.json): all assets, references, proposed destinations, dynamic templates, public files, and route metadata.
- [Generator](../../scripts/image-reference-map.mjs): reproducible source analysis.

## Placement policy

Page content belongs directly under its current route: for example, compressed/abilities/wm1.jpg becomes getting-started/wm1.webp because the ability breakdown is currently on /getting-started. A screenshot used by two routes receives two destination objects. There are currently no multi-route R2 images classified as route content; multi-route R2 references are general icons.

General asset exceptions are proposed for relic icons (assets/leagues/relics/), blessing icons (assets/leagues/blessings/), and the reusable map marker (assets/ui/). Classification is based on source context and names; it has not been visually audited. Existing local skill icons remain in /skills/. No logo relocation is proposed.

Names are converted to lowercase kebab case, upload timestamps are removed, and colliding proposed names receive a stable source-URL hash. These checks prevent collisions within the map; destination occupancy in R2 must still be checked before upload. SVG stays vector. GIF entries require animated WebP conversion and frame verification; there are ${destinations.filter((row) => row.conversion === 'animated-webp-review').length} such entries. Pixel dimensions, transparency, output size, and readability must be checked during conversion.

## Evidence and limits

Direct MDX references are recorded against the route generated by the existing guide-content plugin. Component and JSON references follow static imports, literal dynamic imports, and only the MDX components named in each document. Dependency associations are conservative: filters, tabs, tiers, and conditional rendering may show only a subset of a JSON file's images. They are labeled dependency-reachable-potential-usage.

All content is included, even documents disabled in navigation or hidden by the current homepage mode. Route metadata is retained in the JSON. Redirect aliases do not get duplicate destinations. Dynamic skill and Open Graph image templates are recorded separately rather than treated as literal filenames. Generated Open Graph images are not R2 objects.

This is a source-reference inventory, not a complete bucket listing or an unused-object deletion list. It does not establish usage by other repositories or external sites, verify every source URL exists, or prove that unreferenced bucket objects are safe to delete. Code comments can appear as source references. Runtime-generated URLs, imports assembled from variables, and nonliteral image paths need separate review if introduced.

No image conversion, R2 upload, link replacement, or deletion has been performed by this step.

For the subsequent conversion/upload stage, see [upload results](upload-report.md) and the [upload manifest](upload-manifest.json). The reference map remains a planning snapshot; the upload manifest records actual storage status.
`)
console.log(JSON.stringify(summary, null, 2))
