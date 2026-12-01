# Large media compression results

Completed December 1, 2026. This is the active link-replacement pass; the original reference map and first upload manifest remain historical records.

Optimized 36 assets across 9 guide files: 31 screenshots and five animations. Uploaded and verified 41 content-hashed objects (31 WebP images, five MP4 videos, and five WebP posters). All selected website references now point to these verified objects.

## Payload

- Current website source files: 104606868 bytes (99.8 MiB).
- Earlier lossless WebP copies: 76202266 bytes (72.7 MiB).
- Optimized files including posters: 7373670 bytes (7.0 MiB).
- Reduction from original website sources: 93.0%; reduction from staged WebP copies: 90.3%.

| Asset | Original bytes | Earlier WebP bytes | Optimized bytes including poster |
| --- | ---: | ---: | ---: |
| setup/map/lodestonemp4.webp | 43635421 | 35431392 | 1430474 |
| getting-started/combat-settings/action-bar-binding/actionbarswitching24p.webp | 7929051 | 6250044 | 140899 |
| getting-started/tick-system/ticksystem.webp | 7464755 | 4129936 | 1018914 |
| getting-started/combat-settings/targetting/tcfastly.webp | 6774528 | 5404074 | 918228 |
| setup/map/skybox-1.webp | 4781534 | 3183698 | 366490 |
| setup/interface-setup/2kinterface.webp | 4734555 | 3124520 | 471126 |
| setup/map/skybox-2.webp | 3984498 | 2604686 | 235744 |
| setup/interface-setup/1080pinterface.webp | 2775218 | 1824672 | 516934 |
| setup/interface-setup/defaultnewui.webp | 2720233 | 1833862 | 278376 |
| setup/buff-bar/buff-bar-new-ui.webp | 2691160 | 1832368 | 486832 |
| setup/map/worldmap.webp | 1985270 | 1140950 | 275816 |
| getting-started/combat-settings/targetting/radius.webp | 1785044 | 1121662 | 97708 |

## Quality and loading

Static screenshots retain their original dimensions and exact alpha values. Compression uses quality 82–94 with at least 36 dB PSNR measured after compositing transparency over white. Representative UI text, icons, and scene detail were visually compared. The RuneScape Wiki header was excluded after candidate encodes failed the fidelity threshold.

Animations use silent H.264 MP4 with fast-start metadata, CRF 26, and a maximum width of 1600 pixels. Aspect ratio, frame count, and duration were validated. Mid-animation samples were visually compared at matching output dimensions. Videos have still WebP previews, native playback controls, looping, inline playback, deferred source loading near the viewport, offscreen pausing, and no autoplay when reduced motion is enabled.

Each public object passed SHA-256 and content-type checks. R2 object ETags and sizes also matched local files. All five videos returned HTTP 206 with the correct bytes for a range request, and their moov metadata precedes media data for progressive playback. Content-hashed keys use immutable cache headers.

No browser performance trace or real-device playback test was run. File-size savings are measured payload reductions, not measured page-load timings. Playback policy was covered with component tests; actual browser behavior should also be checked in the PR deployment.

## Validation and preservation

- Production build passed.
- Full Vitest suite passed: 50 files, 216 tests.
- Lint passed for the changed scripts and components.
- All selected old references are absent from their guide files; all 41 new URLs are referenced.
- All 343 original objects and all 155 prior WebP copies are unchanged. The bucket contains 539 objects.

## Records

- [Optimized manifest](optimized-manifest.json): original sources, previous keys, new URLs, hashes, sizes, fidelity metrics, and verification timestamps.
- [Storage audit](optimized-storage-audit.json): preservation and video range checks.
- [Compression script](../../scripts/optimize-large-media.mjs): prepare and upload commands.
- [Reference replacement script](../../scripts/apply-optimized-media.mjs): dry run by default; --write applies verified references.

Existing originals and earlier staged copies are retained until after merge and production verification. Other migration destinations remain recorded for the later full reference migration.

Technical references: [web.dev video guidance](https://web.dev/articles/replace-gifs-with-videos), [Sharp WebP output options](https://sharp.pixelplumbing.com/api-output/#webp).
