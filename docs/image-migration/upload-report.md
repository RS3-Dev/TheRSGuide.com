# R2 WebP upload results

This records the first upload stage. See [large media compression results](compression-report.md) for the subsequent optimized assets and website reference replacements.

Completed 2026-12-01T19:39:12.856Z. Bucket: thersguide. Public origin: https://media.thersguide.com.

All 155 mapped destinations are uploaded and publicly verified. Website references have not been replaced. No original objects were modified or removed.

## Results

- Source bytes: 109614987 (104.5 MiB).
- WebP bytes: 79559990 (75.9 MiB).
- Reduction across the mapped images: 27.4% (28.7 MiB).
- 109 route-content copies and 46 general assets.
- All 343 pre-existing bucket objects retained the same keys, sizes, and ETags. The bucket now contains 498 objects.
- Original downloads matched R2 ETags; uploaded objects matched local MD5 ETags and sizes; public URLs matched recorded SHA-256 hashes and image/webp content types.

## Quality and animation

PNG images were converted losslessly. Existing WebP bytes were retained when smaller than re-encoding. Invisible RGB values underneath fully transparent pixels may be normalized; visible pixels and alpha were compared. Entirely opaque alpha channels may be removed without changing appearance.

JPEG candidates use high WebP quality and require at least 40 dB PSNR against decoded original pixels. Two representative UI/text screenshot crops were inspected beside the outputs, along with the two recovered prayer icons. No resizing was applied.

All five animations preserve dimensions, frame counts, per-frame delays, and loop behavior. Four large animations were encoded losslessly with FFmpeg; their original GIF delays were restored in WebP ANMF headers and checked afterward. Six distributed frame samples per large animation passed visible-pixel and alpha comparison. The smaller animation passed a full decoded-pixel comparison. This is sampled visual verification for the four large animations, not a full per-frame pixel comparison.

## Corrected download sources

Two existing website source URLs were already missing from R2. Matching originals existed with the prayer names paired with the opposite timestamps. The upload manifest keeps both the original reference and the actual downloaded URL. Existing website references remain unchanged until the next step.

| Original missing key | Actual existing source key | New key |
| --- | --- | --- |
| 1757006564479-60px-Affliction.webp | 1757006564462-Affliction.webp | getting-started/prayers-curses/60px-affliction.webp |
| 1757006564462-Ruination.webp | 1757006564479-60px-Ruination.webp | getting-started/prayers-curses/ruination.webp |

## Outputs slightly larger than their sources

These three small JPEGs remain at the selected quality threshold. Their combined increase is 1960 bytes.

| Destination | Source bytes | WebP bytes |
| --- | ---: | ---: |
| getting-started/keybinds/5-magic-basics.webp | 6877 | 7944 |
| getting-started/keybinds/5-ranged-basics.webp | 6353 | 7034 |
| getting-started/wm1.webp | 21048 | 21260 |

## Artifacts and next step

- [Upload manifest](upload-manifest.json): verified URLs, original references, resolved sources, hashes, dimensions, frame timing, quality metrics, and status.
- [Storage audit](storage-audit.json): verification that all existing objects are unchanged.
- [Reference map](reference-map.json): original route planning snapshot; its proposed-not-uploaded statuses are historical. The upload manifest is the actual upload record.
- Conversion cache and downloaded originals are in the ignored artifacts/image-migration directory.

Next: replace website references using the verified upload manifest, validate the site, and open the migration PR. Old image cleanup remains deferred until after merge and production verification.

## Repeat verification

Run `node scripts/prepare-r2-images.mjs verify` from the repository root to recheck public URLs. Preparation and upload are separate commands. Upload requires R2_MIGRATION_WRANGLER_BIN set to a pinned Wrangler 4.170.0 entry point and uses the existing login. It checks every destination before writing, skips identical existing objects, and rejects different existing bytes. It provides no deletion command.

Encoding and upload references: [Sharp WebP options](https://sharp.pixelplumbing.com/api-output/#webp), [Wrangler R2 commands](https://developers.cloudflare.com/workers/wrangler/commands/r2/).
