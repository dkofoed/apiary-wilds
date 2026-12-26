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

## Phase 1E · Cedar Lake and the surrounding trails

- yard-layout.js defines the shared clearing, shoreline, solid landmarks and camera detail curve. grove-world.mjs and atlas.js use the same coordinates. hike.js checks the trail against the yard obstacles. Lavender and sunflowers moved inland to stay on dry ground.
- grove.mjs, grove-entry.js and walk.js keep the near view during the input transfer, then blend with the trail view over distance or altitude. Preserve the 9 m outward and 8 m inward thresholds to avoid repeated transfers. The side routes and southern path are open. Water still blocks walkers.
- Walking back preserves the traveller’s approach. Fast travel restores the yard and the selected observation point, with a dance prompt for loaded cargo. Walk and Fly launched directly from the overview keep their own exit behaviour.
- atlas.js stages terrain during idle time. The initial 196 cells cover 169 active cells and up to 27 extras once the home window is active. The single-channel 2048 × 2048 meadow texture retains 4 MiB. The save format is unchanged.
- Run node tests/continuity.mjs for terrain parity, staging bounds, the shared bank, solid landmarks and detail curve. tests/yard-input.mjs covers sustained input. tests/world.cjs checks home bearings, forage and delivery. Browser checks included walking out and back, a side exit, soaring over the lake and returning to the launch colony.

## Next

Check frame pacing and memory on physical phones and desktop GPUs during long walks, turns and high flights. Check touch capture across the boundary and orientation changes. The overlapping renderers still change some foliage and controls near the clearing.

**1F** will refine lighting, wildlife, sound and motion using the same route as a regression test. Preserve this performance check through Phase 2 as frame contents and brood age become persistent.
