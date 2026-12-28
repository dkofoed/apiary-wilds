# Apiary Wilds

The public-facing plan is in [the roadmap](dist/roadmap.html). The static site serves dist directly. Keep test scripts and engineering notes outside dist.

## Current handoff

The v21 import includes the v20 Cedar Lake rendering changes (source `a196de3`) and v21 terrain occlusion and animal grounding work (source `1b2e86f`). The relevant tests are `tests/rendering.mjs` and `tests/grounding.cjs`. All 14 Node scripts passed on Node 24.24.0 during the import. This verifies the automated scenarios only. Earlier preview timings below describe older builds.

1. Recheck the remaining Phase 1 movement and scenery issues in a browser. Walk from the stands across the tree line and over a ridge, turn back, vary pitch, then fly over the same terrain. Compare cold and warm runs, stationary and moving views, both renderers and a reload. Check contact, shadows, hidden objects and tap targets.
2. Check the 1G route through an inspection, supply pickup, neighbouring apiary and return. Profile any movement stall before extending the flight system. Follow the physical-device checks below. Phase 1 remains open.
3. Next feature, 1H, follows a forager from a specific entrance to a bloom and home. Connect wind, energy, nectar or pollen, recruitment and stores. Test against a seeded control and guard against double delivery after a reload. See the [roadmap](dist/roadmap.html) for the remaining criteria.

## Rendering and diagnostics

Start in the world after the season choice or when loading a save. Keep the automated benchmark independent of colony decisions and the simulation clock.

- walk.js owns the player pose, input, walking, flight, wildlife updates and scene composition. Never change the input owner when crossing a geographic boundary.
- grove-entry.js connects the detail renderer, inspection, observation and benchmark to the simulation. The renderer is retained across management visits and rebuilt when the world key changes.
- grove.mjs supplies the close landscape, entrance camera, graphics recovery and quality adaptation. Keep dimensions valid across orientation changes and bound all sky loops.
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
| Phase 1F | 566,446 | −28.4% |

### Device checks still required

1. Use six hives, Auto quality and morning light. Record browser version, OS, device, orientation, renderer, weather and display size. Record cold entry and warm re-entry times separately.
2. In World settings run the short test, then two minutes. Repeat with a fixed quality when comparing builds. Auto can change resolution mid-run. Opening another tab cancels the test.
3. Record start and end resolution, average and median FPS, p95 interval, intervals over 100 ms and median time in game code. GPU time covers the WebGL pass only when available. Frame spacing includes browser scheduling delays. Do not add CPU and GPU times together.
4. Target at least 60 median FPS and p95 below 25 ms on desktop, 30 median FPS and p95 below 45 ms on iPhone Safari. Investigate isolated pauses even if the median passes. The remote Canvas preview exhibited long stalls. Physical device results remain open.
5. Walk and turn simultaneously during a quality change. Rotate the phone, background and return, observe entrances, open inspections, add a super and return. Check the correct stack and position after each transition. Track memory over ten entries, exits and lighting changes. Check WebGL loss and the Canvas recovery path.

## Phase 1F · continuous landscape

The clearing and the wilderness share one walker and one simulation. The former 8 m and 9 m transfers are gone. A smooth detail weight still blends a local rendering pass with the streamed terrain between 10 and 14 metres, on steep views and at altitude. The same world frame handles both. The observation and benchmark cameras are temporary overlays.

- yard-layout.js defines the bank, stand positions, starting distance and landmarks. atlas.js stages terrain in idle time, with 169 active cells and a small preparation margin. hike.js checks physical obstacles. Renderers share 127 solid landmarks around home and a subset of the same plant instances.
- G.keeper is optional. Check the seed, scene, numeric limits and obstacle map on restore. Refresh the position after movement at ten-second intervals, on pause, on departure and when the page is hidden. A bee sortie leaves the walking pose intact. G.detailLevel stores the quality preference.
- tests/movement.cjs covers 48 round trips, a kilometre-scale hike to Fernwood Point and back, and 3,000 steps using the real two-pointer handlers and simulated surfaces. tests/continuity.mjs checks the bank, terrain data, obstacles and detail curve. tests/yard-input.mjs exercises the observation controls, adaptive detail, rotation and two timed tests.
- Browser checks covered inspecting a hive, switching to observation, flight, walking past the clearing, a reload away from home, returning by foot, management and fast travel. A 20-second benchmark in the remote browser averaged 14 FPS with 12 of 284 frames over 100 ms. This measures the local rendering route and includes browser scheduling delays. It cannot certify device performance.

## Phase 1G · field controls

The walker selects a stand from position and viewing angle. The field kit reads that colony at action time. Smoke is keyed by colony and visit and expires on the same monotonic clock as the inspection. The optional carriedBox in the save reserves exactly one supply. A matching installation consumes that reservation. Players can also install from supplies using the existing tools.

The shed uses the shared yard layout for rendering, collision, front-door routing and sight lines. Near the stands the browser composites the three detail layers directly. Photos and the transition to the wider landscape still use a combined canvas. The Canvas renderer skips covered board faces and uses paint colours for very small details.

A four-hive preview followed the equipment path, installed a second deep, reloaded with a super, returned it, advanced the calendar and carried a smoker countdown into inspection. The second 20-second Canvas test on Auto averaged 27 FPS with p95 of 33 ms and nine intervals over 100 ms. This is a scripted rendering test. The six-hive JavaScript benchmark counts image draws and excludes rasterization. Compare it separately from physical-device tests.

## Phase 1G · pickup and neighbouring yards

The pickup is a parked vehicle for fast travel. The yard layout defines the direction of the approach and the vehicle footprint for collisions. The walker and pickup positions survive reloads. Each neighbour offers one job per seven-visit period, keyed to the world seed and yard. A second completion at that yard unlocks its queen line for the season. Regular queen choices remain available. The keeper test checks 48 jobs across eight seeds.

Foliage groups are prepared alongside terrain during idle time. The view skips distant and off-screen groups before projecting individual plants. The continuity test verifies each tile retains all its plants after grouping.

## Remaining work

Check the ground and foliage blend and frame pacing on desktop GPU and iPhone hardware. Repeat the long route and measure memory over a 30-minute session. Phase 1H deepens flight, 1I covers environmental immersion and 1J verifies performance and reliability. See the public roadmap for later phases.
