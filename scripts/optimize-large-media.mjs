import fs from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { promisify } from 'node:util'
import { execFile } from 'node:child_process'
import sharp from 'sharp'

const run = promisify(execFile)
const work = 'artifacts/image-migration'
const origin = 'https://media.thersguide.com'
const manifestPath = 'docs/image-migration/optimized-manifest.json'
const mode = process.argv[2] ?? 'prepare'
if (!['prepare', 'upload'].includes(mode)) throw new Error('Expected prepare or upload')
const previous = JSON.parse(await fs.readFile('docs/image-migration/upload-manifest.json', 'utf8'))
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
let manifest
try { manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8')) } catch (error) { if (error.code !== 'ENOENT') throw error }
manifest ??= { bucket: 'thersguide', originalMigration: 'upload-manifest.json', rows: [] }
manifest.skipped = [{ key: 'setup/runescape-wiki/runescape-wiki-header.webp', reason: 'Lossy candidates failed the 36 dB fidelity threshold; retain the verified lossless copy.' }]
const save = () => fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n')
const variants = (key, bytes, extension) => key.replace(/\.webp$/, `-compact-${sha(bytes).slice(0, 10)}.${extension}`)
async function record(row, file, bytes, type, role) {
  const key = variants(row.destinationKey, bytes, type === 'video/mp4' ? 'mp4' : 'webp')
  const localFile = `${work}/${sha(Buffer.from(key))}.${type === 'video/mp4' ? 'mp4' : 'webp'}`
  await fs.writeFile(localFile, bytes)
  return { role, key, url: `${origin}/${key}`, localFile, bytes: bytes.length, sha256: sha(bytes), contentType: type, derivedFrom: file }
}
if (mode === 'prepare') {
  for (const row of previous.rows.filter((row) => (row.sourceMetadata.frames > 1 || row.outputBytes > 250000) && !manifest.skipped.some((entry) => entry.key === row.destinationKey))) {
    if (manifest.rows.some((entry) => entry.originalSourceUrl === row.sourceUrl)) continue
    const sourceFile = `${work}/${sha(Buffer.from(row.sourceUrl))}.source`
    const source = await fs.readFile(sourceFile)
    const files = []
    const animated = row.sourceMetadata.frames > 1
    let metrics
    if (animated) {
      const videoFile = `${work}/${sha(Buffer.from(row.sourceUrl))}-compact.mp4`
      await run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', sourceFile, '-an', '-vf', "scale=w='min(1600,iw)':h=-2:flags=lanczos", '-fps_mode', 'vfr', '-c:v', 'libx264', '-preset', 'slow', '-crf', '26', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', videoFile], { timeout: 600000, windowsHide: true })
      const { stdout } = await run('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', videoFile])
      const probe = JSON.parse(stdout)
      const stream = probe.streams.find((entry) => entry.codec_type === 'video')
      const duration = row.sourceMetadata.delay.reduce((sum, delay) => sum + delay, 0) / 1000
      if (stream.width > 1600 || Math.abs(stream.width / stream.height - row.sourceMetadata.width / row.sourceMetadata.height) > 0.005 || Math.abs(Number(probe.format.duration) - duration) > 0.15 || Number(stream.nb_frames) !== row.sourceMetadata.frames) throw new Error(`Video aspect ratio/frame count/duration changed: ${row.destinationKey}`)
      if (probe.streams.some((entry) => entry.codec_type === 'audio')) throw new Error('Unexpected audio stream')
      const video = await fs.readFile(videoFile)
      const poster = await sharp(source, { page: 0, pages: 1, limitInputPixels: false }).resize({ width: 960, withoutEnlargement: true }).webp({ quality: 75, effort: 6 }).toBuffer()
      files.push(await record(row, sourceFile, video, 'video/mp4', 'video'), await record(row, sourceFile, poster, 'image/webp', 'poster'))
      metrics = { codec: stream.codec_name, durationSeconds: Number(probe.format.duration), originalDurationSeconds: duration, frames: Number(stream.nb_frames), width: stream.width, height: stream.height, crf: 26 }
    } else {
      const sourcePixels = await sharp(source).flatten({ background: '#ffffff' }).raw().toBuffer()
      let candidate
      for (const quality of [82, 86, 90, 94, 98, 100]) {
        const bytes = await sharp(source).webp({ quality, effort: 6, smartSubsample: true }).toBuffer()
        const resultPixels = await sharp(bytes).flatten({ background: '#ffffff' }).raw().toBuffer()
        let squared = 0
        for (let i = 0; i < sourcePixels.length; i++) squared += (sourcePixels[i] - resultPixels[i]) ** 2
        const psnr = 10 * Math.log10(255 ** 2 / (squared / sourcePixels.length))
        candidate = { bytes, quality, psnr }
        if (psnr >= 36) break
      }
      if (candidate.psnr < 36) throw new Error(`Quality threshold not reached: ${row.destinationKey}`)
      if (candidate.bytes.length >= row.outputBytes) throw new Error(`No size improvement: ${row.destinationKey}`)
      const metadata = await sharp(candidate.bytes).metadata()
      if (metadata.width !== row.sourceMetadata.width || metadata.height !== row.sourceMetadata.height) throw new Error('Dimensions changed')
      const sourceAlpha = await sharp(source).ensureAlpha().extractChannel('alpha').raw().toBuffer()
      const outputAlpha = await sharp(candidate.bytes).ensureAlpha().extractChannel('alpha').raw().toBuffer()
      if (!sourceAlpha.equals(outputAlpha)) throw new Error('Transparency changed')
      files.push(await record(row, sourceFile, candidate.bytes, 'image/webp', 'image'))
      metrics = { quality: candidate.quality, psnrDb: candidate.psnr, width: metadata.width, height: metadata.height }
    }
    manifest.rows.push({ originalSourceUrl: row.sourceUrl, previousKey: row.destinationKey, previousBytes: row.outputBytes, originalBytes: row.sourceBytes, route: row.route, kind: animated ? 'video' : 'image', metrics, files, status: 'prepared' })
    await save()
    console.log(`Prepared ${manifest.rows.length}: ${row.destinationKey}`)
  }
} else {
  if (!process.env.R2_MIGRATION_WRANGLER_BIN) throw new Error('Set R2_MIGRATION_WRANGLER_BIN')
  async function cli(args) {
    try { return await run(process.execPath, [process.env.R2_MIGRATION_WRANGLER_BIN, ...args], { timeout: 120000, maxBuffer: 2 * 1024 * 1024, windowsHide: true, env: { ...process.env, CLOUDFLARE_ACCOUNT_ID: '9901ac49926cc19e30eb77a856e08295', WRANGLER_SEND_METRICS: 'false' } }) }
    catch (error) { throw new Error(`${error.stdout ?? ''}\n${error.stderr ?? error.message}`, { cause: error }) }
  }
  for (const row of manifest.rows) {
    for (const file of row.files) {
      if (sha(await fs.readFile(file.localFile)) !== file.sha256) throw new Error('Local hash mismatch')
      let exists = false
      const probe = path.join(work, 'optimized-probe')
      try {
        await cli(['r2', 'object', 'get', `thersguide/${file.key}`, '--remote', '--file', probe])
        if (sha(await fs.readFile(probe)) !== file.sha256) throw new Error('Destination occupied with different bytes')
        exists = true
      } catch (error) { if (!error.message.includes('The specified key does not exist.')) throw error }
      if (!exists) await cli(['r2', 'object', 'put', `thersguide/${file.key}`, '--remote', '--file', file.localFile, '--content-type', file.contentType, '--cache-control', 'public, max-age=31536000, immutable'])
      const response = await fetch(file.url)
      if (!response.ok || response.headers.get('content-type')?.split(';')[0] !== file.contentType || sha(Buffer.from(await response.arrayBuffer())) !== file.sha256) throw new Error('Public verification failed')
      file.verifiedAt = new Date().toISOString()
      await save()
      console.log(`Verified upload: ${file.key}`)
    }
    row.status = 'verified'
    await save()
  }
}
manifest.summary = { optimized: manifest.rows.length, files: manifest.rows.flatMap((row) => row.files).length, previousBytes: manifest.rows.reduce((sum, row) => sum + row.previousBytes, 0), optimizedBytes: manifest.rows.flatMap((row) => row.files).reduce((sum, file) => sum + file.bytes, 0), verified: manifest.rows.filter((row) => row.status === 'verified').length }
await save()
console.log(manifest.summary)
