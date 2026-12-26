# Apiary Wilds

The public-facing plan is in [the roadmap](dist/roadmap.html). The static site serves dist directly. Keep test scripts and engineering notes outside dist.

## Phase 1D · active

Cedar Lake loads on demand. The original overview, Walk, Fly and inspection modes remain available. The 3D yard reads a snapshot of the current game and refreshes it after inspection. Keep the benchmark independent of the simulation clock, saved games and colony decisions.

- grove-entry.js owns the yard UI and connection to the game.
- grove.mjs owns camera input, the frame loop, quality changes and renderer recovery. Keep viewport dimensions valid between a quality decision and the next resize. Protect the sky loop from non-finite input.
- grove-world.mjs owns physical positions, obstacles and flight paths. The test route in grove-perf.mjs samples that world on a fixed clock. Its clearance is checked in all six layouts.
- grove-art.mjs prepares shared artwork. A disposable module worker bakes the base ground once where supported. Rebuild shadows when lighting changes. Keep the synchronous fallback for browsers without workers or transferable images.
- grove-gl.mjs draws instanced WebGL2 batches. Five wood faces share a draw and the decorated front uses a second draw. The timer extension is optional. Keep one query pending and discard disjoint samples.
- grove-canvas.mjs is the fallback. It reuses projection records, fades distant flower and grass clusters and reuses the ground pixel buffer. Collision geometry stays unchanged.

## Repeatable checks

Run from the project root with Node.js.

```sh
set -e
for test in tests/*.mjs tests/*.cjs
do
  node "$test"
done
```

Use `node tests/bench.mjs /path/to/previous/dist` and `node tests/bench.mjs` on the same host. Both take the current route through six three-box colonies with 100 flights per colony, 844 × 390 pixels, 60 warm-up frames and 600 counted frames. The drawing surface counts image calls and skips rasterization. JavaScript timing varies by host load. The draw counts are reproducible.

| Build | Canvas image draws | Change from v13 |
| --- | ---: | ---: |
| v13 · 4c5fe32 | 790,845 | baseline |
| Phase 1D | 580,395 | −26.6% |

### Device checks still required

1. Use six hives, Auto quality and morning light. Record browser version, OS, device, orientation, renderer, weather and display size. Record cold entry and warm re-entry times separately.
2. In 3D yard settings run the short test, then two minutes. Repeat with a fixed quality when comparing builds. Auto can change resolution mid-run. Opening another tab cancels the test.
3. Record start and end resolution, average and median FPS, p95 interval, intervals over 100 ms and median time in game code. GPU time covers the WebGL pass only when available. Frame spacing includes browser scheduling delays. Do not add CPU and GPU times together.
4. Target at least 60 median FPS and p95 below 25 ms on desktop, 30 median FPS and p95 below 45 ms on iPhone Safari. Investigate isolated pauses even if the median passes. The remote Canvas preview exhibited long stalls. Physical device results remain open.
5. Walk and turn simultaneously during a quality change. Rotate the phone, background and return, observe entrances, open inspections, add a super and return. Check the correct stack and position after each transition. Track memory over ten entries, exits and lighting changes. Check WebGL loss and the Canvas recovery path.

## Phase 1E · first trail connection

- yard-layout.js supplies hive coordinates and the centre of the home path for both renderers. The path switches out of Cedar Lake at z = 9 m and back at z = 8 m. Keep the one-metre gap to avoid repeated transitions. Tests cover both sides, all colony counts and eight terrain seeds.
- The yard pauses while the trail owns input and sound. An outing started from the yard keeps a return callback through changes of mode. Walk and Fly started from the overview keep their existing exit behaviour. Return from observation restores the selected entrance. Fast travel with loaded cargo opens the dance prompt before returning.
- The 2048 × 2048 meadow texture contains just the green samples read by terrain.js and aerial.js. This reduces the retained array from 16 MiB to 4 MiB. A worker transfers its buffer when available. No save format change.
- Browser checks covered a fourth-colony launch, Soar, Bee eyes, fast travel, return to the same entrance and a walking round trip using Open world. Phone touch capture across the seam and real-device pacing still need hardware checks.

## Next

Extend the shared geometry to the shoreline, trees and terrain. The current path switches renderers with a short fade. Profile the first terrain load, which still creates nearby cells synchronously, before extending the radius.

**1F** will refine lighting, wildlife, sound and motion using the same route as a regression test. Preserve this performance check through Phase 2 as frame contents and brood age become persistent.
