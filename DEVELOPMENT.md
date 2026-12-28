# Apiary Wilds

The public-facing plan is in [the roadmap](dist/roadmap.html). The static site serves dist directly. Keep test scripts and engineering notes outside dist.

## Current handoff

This work builds on the v21 handoff `49725ff`. The tested game revision is `ced1141`. The baseline passed 14 Node scripts. All 24 scripts and syntax checks passed on Node 24.24.0 at the tested revision. The game keeps the original save key. Use a separate local origin for experiments. Test migrations with a copy of a save before rollout. GitHub and the hosted game have separate release histories. After each tested milestone, verify main, deploy its matching `dist/` tree to the existing game and check the live version. Preserve the current audience and save key.

### What to play

- Walk toward an angled stand. Watch the shadow, tap area and crest as the ground occludes it. Stand 04 stays red and numbered through inspection. Open a hive, pull a frame, check its mark, flip, hang, retrieve and swap. Reload and look in the new slot.
- Use Observe → Fly at a living colony. Sample a bloom, return to the correct landing board and dance. Check entrance traffic, then advance five days and look for the recruited stores in that colony's visit report and Journal. The reserve is a game budget of 480 equivalent metres between confirmed sources including wind and the loaded return. It does not meter free flight. Reload resumes at the last sampled flower. A route lasts up to three visits within the season.
- Buy a matched deep or super with the final supply. Fit it in an inspection or through Tools. A stale confirmation cannot consume another box. Check the stack after reloading.
- World settings → Field session starts a bounded recorder. Its clock excludes inspections, menus, hidden time and scripted walks. The report counts completed inspections and samples JS heap when available. Record it before reloading. Heap estimates omit GPU memory.

### Measurements

The paired Node benchmark used the route and settings below. Both versions made 342,401 image draws and allocated zero image buffers during the measured interval. This comparison does not establish a frame rate improvement.

| Node CPU time in ms, median / p95 | v21 baseline | ced1141 |
| --- | ---: | ---: |
| Total | 4.17 / 6.22 | 3.99 / 6.53 |
| Scene | 3.29 / 4.86 | 3.15 / 5.31 |
| Water | 1.04 / 1.72 | 1.07 / 1.91 |

- At `ad9b986`, 11 paired aerial launches at 600 × 410 with seed 7123 took a median 46.61 ms cold and 12.15 ms after staging. Idle preparation cost 28.10 ms in aggregate. Warm paint was 12.59 ms. Run `node tests/canopy.cjs --bench`. Immediate and staged terrain buffers matched.
- At `c049147`, `node tests/comb.cjs --bench` measured new deep faces at 1.22 / 2.07 ms and repeated flips at 0.03 / 0.07 ms. This only measures cell layout. The cache retains at most four face patterns and recalculates contents using live values.
- Cloud Chromium, Canvas, 1363 × 936 viewport, morning, four colonies, Apr 11, 17 °C. The v21 Auto 20-second walk at 650 × 446 had median 1 FPS, p95 1,017 ms and 20 of 25 intervals over 100 ms. The two-minute Low walk with the `c503eb3` diagnostics at 640 × 440 had median 1 FPS, p95 1,017 ms and 122 of 156 intervals over 100 ms. None of those 122 followed more than 100 ms of measured game work. Median game work was 6.5 ms and p95 was 25.3 ms. Rasterization, compositing and scheduling remain unresolved. Different settings and durations preclude a before/after comparison.
- In the cloud preview, 50 open/close cycles at Poppy showed estimated JS heap of 35 MiB initially and 34 MiB after 10, 30 and 50 cycles. Only 14 seconds of world time elapsed outside inspections. The 30-minute recorder test uses synthetic timestamps. Neither result certifies long-session stability.

### Verification boundary and next task

Phase 1 remains open. The Canvas preview covered Poppy's pollen flight and reload, Violet's angled return, recruitment, a 96 m climb, Bluebell Wood, the shed reservation and refund across reload, and closing Aster with the cover off at the same 1.5 m position. The browser session stopped before the final frame swap and visit report checks. The final changes to equipment, frame handling and flight feedback rely on automated checks. The Mesa llvmpipe GLES 3 test sampled the atlas selection expression for all six normals. A full browser WebGL2 run and subjective audio comparison remain outstanding.

1. Resume with a visual check of marked comb on both sides at phone width, a swap and reload, then a last-supply installation and the visit report after recruitment. Recheck the same saved ridge and forest route in Canvas and WebGL2, including turns, pitch, cold and warm entry, and a return from altitude.
2. Run the desktop GPU and physical iPhone protocol below, including 30 minutes of world time and 50 inspections on each device. Capture a trace of every reproducible interval above 100 ms. Retain the phase gate until the results pass.
3. Keep frame identity separate from local IDs. The persistent `mark` travels with contents. The local `id` is still used for box depth, queen and swarm-cell references. Older saves acquire marks once. The current model stores 21 age cohorts, food and drawn fraction per frame. Area patterns and worker coverage are derived. Persistent per-area cohorts, full physical inventory and the longer calendar remain open.

## Rendering and diagnostics

Start in the world after the season choice or when loading a save. Keep the automated benchmark independent of colony decisions and the simulation clock.

- walk.js owns the player pose, input, walking, flight, wildlife updates and scene composition. Never change the input owner when crossing a geographic boundary.
- grove-entry.js connects the detail renderer, inspection, observation and benchmark to the simulation. The renderer is retained across management visits and rebuilt when the world key changes.
- grove.mjs supplies the close landscape, entrance camera, graphics recovery and quality adaptation. Keep dimensions valid across orientation changes and bound all sky loops.
- grove-world.mjs owns physical positions, obstacles and flight paths. The test route in grove-perf.mjs samples that world on a fixed clock. Its clearance is checked in all six layouts.
- grove-art.mjs prepares shared artwork. A disposable module worker bakes the base ground once where supported. Rebuild shadows when lighting changes. Keep the synchronous fallback for browsers without workers or transferable images.
- grove-gl.mjs draws instanced WebGL2 batches. One wood batch selects the front, rear and side atlas entries per instance. The timer extension is optional. Keep one query pending and discard disjoint samples.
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
