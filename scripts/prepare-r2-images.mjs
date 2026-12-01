import fs from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { promisify } from 'node:util'
import { execFile } from 'node:child_process'
import sharp from 'sharp'

// Additive migration only: deliberately no object deletion or link replacement.
const run = promisify(execFile)
const mode = process.argv[2] ?? 'prepare'
if (!['prepare', 'upload', 'verify'].includes(mode)) throw new Error('Expected prepare, upload, or verify')
const mapPath = 'docs/image-migration/reference-map.json'
const manifestPath = 'docs/image-migration/upload-manifest.json'
const work = path.resolve('artifacts/image-migration')
await fs.mkdir(work, { recursive: true })
const mapBytes = Buffer.from((await fs.readFile(mapPath, 'utf8')).replaceAll('\r\n', '\n'))
const map = JSON.parse(mapBytes)
if (map.bucket !== 'thersguide' || map.publicOrigin !== 'https://media.thersguide.com') throw new Error('Unexpected migration target')
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const mapHash = hash(mapBytes)
let manifest
try { manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8')) } catch (error) { if (error.code !== 'ENOENT') throw error }
manifest ??= { schemaVersion: 1, bucket: map.bucket, publicOrigin: map.publicOrigin, referenceMapSha256: mapHash, rows: [] }
if (manifest.referenceMapSha256 !== mapHash) throw new Error('Reference map changed; reconcile the manifest before continuing')
let saving = Promise.resolve()
function save() {
  const text = JSON.stringify(manifest, null, 2) + '\n'
  saving = saving.then(() => fs.writeFile(`${manifestPath}.tmp`, text)).then(() => fs.rename(`${manifestPath}.tmp`, manifestPath))
  return saving
}
async function pool(items, count, fn) {
  let cursor = 0
  const errors = []
  await Promise.all(Array.from({ length: count }, async () => {
    while (cursor < items.length) {
      const item = items[cursor++]
      try { await fn(item) } catch (error) { errors.push({ key: item.proposedKey ?? item.destinationKey, error: error.message }); console.error('FAILED', errors.at(-1)) }
    }
  }))
  if (errors.length) throw new Error(`${errors.length} operation(s) failed; successful progress is saved`)
}
async function download(url) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const response = await fetch(url, { signal: AbortSignal.timeout(90000), headers: { 'Cache-Control': 'no-cache' } })
    if (response.ok) return { bytes: Buffer.from(await response.arrayBuffer()), contentType: response.headers.get('content-type') }
    if (![429, 500, 502, 503, 504].includes(response.status) || attempt === 2) throw new Error(`HTTP ${response.status}: ${url}`)
  }
}
const pixels = (buffer, page) => sharp(buffer, page === undefined ? { animated: true, limitInputPixels: false } : { page, pages: 1, limitInputPixels: false }).ensureAlpha().raw().toBuffer()
function visibleEqual(a, b) {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i += 4) {
    if (a[i + 3] !== b[i + 3]) return false
    if (a[i + 3] && (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2])) return false
  }
  return true
}
function preserveAnimationDelays(webp, delays) {
  // FFmpeg's WebP encoder normalizes GIF timings. Restore original millisecond
  // delays in each ANMF header without re-encoding or changing the frame pixels.
  let frame = 0
  for (let offset = 12; offset + 8 <= webp.length;) {
    const kind = webp.toString('ascii', offset, offset + 4)
    const size = webp.readUInt32LE(offset + 4)
    if (kind === 'ANMF') {
      if (delays[frame] === undefined) throw new Error('Unexpected extra animation frame')
      webp.writeUIntLE(delays[frame++], offset + 20, 3)
    }
    offset += 8 + size + (size % 2)
  }
  if (frame !== delays.length) throw new Error('Animation frames were merged; cannot restore timings safely')
}
const metadataFields = (m) => ({ width: m.width, height: m.pageHeight ?? m.height, frames: m.pages ?? 1, hasAlpha: m.hasAlpha, delay: m.delay ?? [], loop: m.loop ?? null })
function validateMetadata(original, result) {
  for (const key of ['width', 'height', 'frames']) if (original[key] !== result[key]) throw new Error(`Changed image ${key}: ${original[key]} -> ${result[key]}`)
  if (original.frames > 1 && (JSON.stringify(original.delay) !== JSON.stringify(result.delay) || original.loop !== result.loop)) throw new Error('Animation timing or loop changed')
}
async function cli(args) {
  if (!process.env.R2_MIGRATION_WRANGLER_BIN) throw new Error('Set R2_MIGRATION_WRANGLER_BIN to the installed Wrangler entry point')
  try { return await run(process.execPath, [process.env.R2_MIGRATION_WRANGLER_BIN, ...args], { timeout: 120000, maxBuffer: 2 * 1024 * 1024, env: { ...process.env, CLOUDFLARE_ACCOUNT_ID: '9901ac49926cc19e30eb77a856e08295', WRANGLER_SEND_METRICS: 'false' } }) }
  catch (error) { throw new Error(`${error.stdout ?? ''}\n${error.stderr ?? error.message}`, { cause: error }) }
}
if (mode === 'prepare') {
  const missingSourceOverrides = {
    '1757006564462-Ruination.webp': '1757006564479-60px-Ruination.webp',
    '1757006564479-60px-Affliction.webp': '1757006564462-Affliction.webp',
  }
  await pool([...map.destinations].sort((a, b) => Number(a.conversion === 'animated-webp-review') - Number(b.conversion === 'animated-webp-review')), 1, async (destination) => {
    if (manifest.rows.some((row) => row.destinationKey === destination.proposedKey)) return
    const id = hash(Buffer.from(destination.sourceUrl))
    const sourceFile = path.join(work, `${id}.source`)
    let source
    const downloadUrl = missingSourceOverrides[destination.sourceKey] ? `${map.publicOrigin}/${missingSourceOverrides[destination.sourceKey]}` : destination.sourceUrl
    try { source = await fs.readFile(sourceFile) } catch { source = (await download(downloadUrl)).bytes; await fs.writeFile(sourceFile, source) }
    const sourceMeta = await sharp(source, { limitInputPixels: false }).metadata()
    const original = metadataFields(sourceMeta)
    const outputFile = path.join(work, `${id}.webp`)
    const animated = original.frames > 1
    const sourcePixels = animated ? null : await pixels(source)
    let output
    if (animated) {
      console.log(`Converting animation: ${destination.proposedKey} (${original.frames} frames)`)
      try { output = await fs.readFile(outputFile) } catch {
        await run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', sourceFile, '-an', '-fps_mode', 'passthrough', '-c:v', 'libwebp_anim', '-lossless', '1', '-compression_level', '6', '-loop', String(original.loop ?? 0), outputFile], { timeout: 600000, windowsHide: true })
        output = await fs.readFile(outputFile)
      }
      preserveAnimationDelays(output, original.delay)
    } else output = await sharp(source).webp({ lossless: true, effort: 6 }).toBuffer()
    let encoding = 'lossless-webp'
    let psnr = null
    if (sourceMeta.format === 'webp' && source.length <= output.length) { output = source; encoding = 'existing-webp-preserved' }
    // JPEG is already lossy. Use a high quality candidate only above 40 dB PSNR.
    if (sourceMeta.format === 'jpeg') {
      for (const quality of [90, 95, 100]) {
        const candidate = await sharp(source).webp({ quality, effort: 6, smartSubsample: true }).toBuffer()
        const resultPixels = await pixels(candidate)
        let squared = 0
        for (let i = 0; i < sourcePixels.length; i++) squared += (sourcePixels[i] - resultPixels[i]) ** 2
        const score = squared ? 10 * Math.log10(255 ** 2 / (squared / sourcePixels.length)) : Infinity
        if (score >= 40 && candidate.length < output.length) { output = candidate; encoding = `webp-quality-${quality}`; psnr = score; break }
      }
    }
    const resultMeta = metadataFields(await sharp(output, { limitInputPixels: false }).metadata())
    validateMetadata(original, resultMeta)
    const sampledFrames = animated ? [...new Set([0, 1, Math.floor(original.frames / 4), Math.floor(original.frames / 2), Math.floor(original.frames * 3 / 4), original.frames - 1])] : []
    const pixelExact = animated ? null : sourcePixels.equals(await pixels(output))
    const visiblePixelExact = animated ? null : visibleEqual(sourcePixels, await pixels(output))
    if (!animated && !encoding.startsWith('webp-quality-') && !visiblePixelExact) throw new Error('Lossless conversion changed visible pixels or alpha')
    for (const frame of sampledFrames) if (!visibleEqual(await pixels(source, frame), await pixels(output, frame))) throw new Error(`Animation frame ${frame} differs`)
    await fs.writeFile(outputFile, output)
    manifest.rows.push({ sourceUrl: destination.sourceUrl, sourceKey: destination.sourceKey, downloadedFrom: downloadUrl, sourceOverrideReason: downloadUrl !== destination.sourceUrl ? 'Original key is missing; existing bucket objects have the Affliction/Ruination names paired with the opposite timestamps.' : null, destinationKey: destination.proposedKey, destinationUrl: `${map.publicOrigin}/${destination.proposedKey}`, route: destination.route, sourceBytes: source.length, outputBytes: output.length, sourceSha256: hash(source), outputSha256: hash(output), encoding, pixelExact, visiblePixelExact, sampledFrames, psnrDb: psnr, sourceMetadata: original, outputMetadata: resultMeta, largerThanSource: output.length > source.length, status: 'prepared', preparedAt: new Date().toISOString(), localOutput: path.relative(process.cwd(), outputFile).replaceAll('\\', '/') })
    await save()
    console.log(`Prepared ${manifest.rows.length}/${map.destinations.length}: ${destination.proposedKey}`)
  })
} else if (mode === 'upload') {
  if (manifest.rows.length !== map.destinations.length) throw new Error('Complete preparation before upload')
  // Authenticated GET distinguishes a missing object from access/network failures.
  await pool(manifest.rows, 4, async (row) => {
    const probe = path.join(work, `${hash(Buffer.from(row.destinationKey))}.probe`)
    try {
      await cli(['r2', 'object', 'get', `${map.bucket}/${row.destinationKey}`, '--remote', '--file', probe])
      if (hash(await fs.readFile(probe)) !== row.outputSha256) throw new Error(`Destination occupied by different bytes: ${row.destinationKey}`)
      row.destinationPreflight = 'identical-existing-object'
    } catch (error) {
      if (!error.message.includes('The specified key does not exist.')) throw error
      row.destinationPreflight = 'absent'
    }
    row.preflightAt = new Date().toISOString()
    await save()
  })
  console.log('All destination keys checked; uploading absent copies only.')
  await pool(manifest.rows, 3, async (row) => {
    if (row.destinationPreflight === 'absent') {
      if (hash(await fs.readFile(row.localOutput)) !== row.outputSha256) throw new Error('Local output hash changed')
      await cli(['r2', 'object', 'put', `${map.bucket}/${row.destinationKey}`, '--remote', '--file', row.localOutput, '--content-type', 'image/webp', '--cache-control', 'public, max-age=86400'])
    }
    row.status = 'uploaded'
    row.uploadedAt ??= new Date().toISOString()
    await save()
    console.log(`Uploaded: ${row.destinationKey}`)
  })
} else {
  await pool(manifest.rows, 5, async (row) => {
    if (!['uploaded', 'verified'].includes(row.status)) throw new Error('Image is not uploaded')
    const { bytes, contentType } = await download(row.destinationUrl)
    if (hash(bytes) !== row.outputSha256) throw new Error('Public URL bytes differ from prepared output')
    if (!contentType?.startsWith('image/webp')) throw new Error(`Wrong content type: ${contentType}`)
    validateMetadata(row.outputMetadata, metadataFields(await sharp(bytes, { limitInputPixels: false }).metadata()))
    row.status = 'verified'
    row.publicContentType = contentType
    row.verifiedAt = new Date().toISOString()
    await save()
    console.log(`Verified: ${row.destinationKey}`)
  })
}
manifest.rows.sort((a, b) => a.destinationKey.localeCompare(b.destinationKey))
manifest.summary = { total: manifest.rows.length, prepared: manifest.rows.filter((row) => row.status === 'prepared').length, uploaded: manifest.rows.filter((row) => row.status === 'uploaded').length, verified: manifest.rows.filter((row) => row.status === 'verified').length, sourceBytes: manifest.rows.reduce((sum, row) => sum + row.sourceBytes, 0), outputBytes: manifest.rows.reduce((sum, row) => sum + row.outputBytes, 0), pixelExactImages: manifest.rows.filter((row) => row.pixelExact).length, largerOutputs: manifest.rows.filter((row) => row.largerThanSource).map((row) => row.destinationKey) }
await save()
console.log(JSON.stringify(manifest.summary, null, 2))
