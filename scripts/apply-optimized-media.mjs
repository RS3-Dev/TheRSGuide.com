import fs from 'node:fs/promises'

const manifest = JSON.parse(await fs.readFile('docs/image-migration/optimized-manifest.json', 'utf8'))
const references = JSON.parse(await fs.readFile('docs/image-migration/reference-map.json', 'utf8'))
const write = process.argv.includes('--write')
const updates = new Map()
const escapePattern = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

for (const row of manifest.rows) {
  if (row.status !== 'verified' || row.files.some((file) => !file.verifiedAt)) throw new Error(`Asset is not verified: ${row.previousKey}`)
  const asset = references.assets.find((asset) => asset.sourceUrl === row.originalSourceUrl)
  const files = [...new Set(asset.references.filter((ref) => ref.routes.includes(row.route)).map((ref) => ref.file))]
  if (!files.length) throw new Error(`No route source for ${row.previousKey}`)
  for (const file of files) {
    let text = updates.get(file) ?? await fs.readFile(file, 'utf8')
    if (row.kind === 'video') {
      if (!file.endsWith('.mdx')) throw new Error('Video replacement requires an authored MDX image')
      const video = row.files.find((file) => file.role === 'video')
      const poster = row.files.find((file) => file.role === 'poster')
      const pattern = new RegExp(`!\\[([^\\]]*)\\]\\(${escapePattern(row.originalSourceUrl)}\\)`, 'g')
      if (!pattern.test(text)) {
        if (text.includes(video.url)) continue
        throw new Error(`Missing Markdown image: ${file}`)
      }
      pattern.lastIndex = 0
      text = text.replace(pattern, (_, label) => `<GuideAnimation src="${video.url}" poster="${poster.url}" label={${JSON.stringify(label)}} width={${row.metrics.width}} height={${row.metrics.height}} />`)
    } else {
      const image = row.files.find((file) => file.role === 'image')
      if (!text.includes(row.originalSourceUrl)) {
        if (text.includes(image.url)) continue
        throw new Error(`Missing image reference: ${file}`)
      }
      text = text.replaceAll(row.originalSourceUrl, image.url)
    }
    updates.set(file, text)
  }
}
for (const [file, text] of updates) {
  if (write) await fs.writeFile(file, text)
  console.log(`${write ? 'Updated' : 'Would update'} ${file}`)
}
console.log(`${updates.size} files; ${write ? 'references replaced' : 'dry run only'}.`)
