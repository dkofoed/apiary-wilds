# Apiary Wilds

The public-facing plan is in [the roadmap](dist/roadmap.html). The static site serves dist directly. Keep test scripts and engineering notes outside dist.

## Current handoff

The v28 calendar and winter update builds on v27 at `4ec2605`. The tested Git tree for `dist/` is `c9d75fc00ef5ccde65f9c4f780cf835928627778`. All 28 test scripts and game syntax checks passed on Node 24.24.0. The game keeps the original save key. Use a separate local origin for experiments. Test migrations with a copy of a save before rollout. GitHub and the hosted game have separate release histories. After each tested milestone, verify main, deploy its matching `dist/` tree to the existing game and check the live version. Preserve the current audience and save key.

### A full year in v28

From **Apiary → Next visit**, step a day, finish the visit or skip to the next decision. New reports, deadlines, losses and mite checks interrupt a long advance. A deliberate day or visit can still pass a deadline. At October 23 review the yard before committing to winter. Wrap a colony or give 2 kg of accessible feed for one supply. On April 1 select a surviving queen’s daughter for a new first colony, or choose three new families. Only the lineage and season record carry into the new yard.

- `G.day` remains the visit number. `visitStep` counts days inside a partially completed visit. Keep the destination visit and step for seeded draws. Census, equipment deliveries, in-season weather and report generation still use visit boundaries. Journal dates can be fractional visits. Every active colony advances on the same day before the next tick. The 205 field days and 160 winter days share one clock.
- Winter uses frame positions across stacked boxes, a temperature and population dependent cluster radius, stored feed, honey, emerging brood, queen status, mite pressure and a late willow window. Thresholds and quantities are gameplay assumptions. The cluster can move laterally on mild days. Food locations within a frame and the vertical path through each seam remain approximations. The winter screen is a management view. The field renderer stays paused.
- `node tests/calendar.cjs` compares eight full six-stand years and eight managed nuc seasons across speeds and reloads. All eight managed nucs had a queen in spring. In a separate food stress fixture, each colony started with 16,000 workers, 6.4 kg of honey and no brood. Of 24 colonies, 0 survived without help and 24 survived responsive feeding with ample supplies. These fixtures exercise mechanics and do not estimate real survival rates.
- Checked 640 six-stand v27 saves (64 seeds, first ten visit starts, carrying a box or frame). Round trips preserved the serialized saves. The next visit matched all physical colony data. In two comparisons an optional report differed because the existing limit on concurrent reports now sees the whole yard after the daily updates. Do not expect future reports or journal ordering to match v27.
- Node 24.24.0 on this runner, interleaved over those 640 pairs, five-day simulation median / p95 was 0.96 / 1.88 ms in v27 and 0.88 / 1.80 ms in v28. A separate 64-seed skip with six insulated 18,000-worker colonies and ample feed took 10.93 / 16.74 ms for 160 days, maximum 43.58 ms. These timings exclude DOM, storage and rendering. They do not verify frame rate.
- Browser preview resumed the previous five-colony save on April 16. Reloading April 17 left four days to the next visit. The decision jump stopped April 21 with a report due. After the unattended colonies failed, installed Briar on October 13. A November 5 alert showed 0.3 of 2.0 kg reachable. Reload preserved insulation, 2 kg of added feed and the disabled repeat action. Briar survived on 12 kg of added feed and Hazel inherited her line. No game errors appeared in the console. Physical touch, Safari and reference GPU checks remain open.

### Moving boxes and the smoker in v27

Lift both covers on a healthy stack with an empty top box. Choose **Hive tools → Remove top box**. The bottom deep stays on the stand. Return any frames in hand or on the rest first. Check the tag and ten marks, lift the box, close the hive, then select the carried box to walk to the shed. Collect a stored box to fit it at another suitable colony. Only an unused purchase earns a refund. The smoker travels separately and starts in the field kit. Stowing it never prolongs or cancels smoke already applied.

- Local desktop browser on the v26 Apr 16 save, zero supplies. Dahlia blocked removal with the lid in place. Removing B15 exposed B14. Reloading during inspection put the player at Dahlia with B15 in hand. Stored the smoker and B15, reloaded and took B15 to Poppy. It became the fourth box with #152 still in slot 10. The missing smoker gave directions and no calming effect. **Get smoker** led back to the shed. Collected it and smoked Poppy from the yard. The inspection opened calm. No game console errors or warnings seen. Physical phone, sustained performance and GPU checks remain open.
- `node tests/shed.cjs` checks 120 reloads across 20 full yards, including changing the depth of a super, old reservations, wax, food, health, refunds, duplicate actions and tag repair. `node tests/inspection.cjs` checks removal with covers on, a parked or held frame and interruption before and after commit. The lift animation has no ownership effect until it completes.
- Generated 32 v26 six-stand saves with either a prepaid deep, prepaid super, spare deep on the rack or purchased super frame in hand. Compared each with the migrated save at load and after ten five-day visits with no further interventions. All 352 serialized states matched after omitting only the new box tags and counter. Peak additional length was 121 characters.
- Keep `h.boxTags` in stack order. A removed box moves to `G.boxTag` with its ten `boxFrames` and a `usedBox` flag, or to a single entry in `shedBoxes`. Local frame IDs are reassigned on installation. Permanent marks and wax travel in slot order. Restoring previous stack height does not give repeated expansion credit or lower swarm pressure. Only smoker location is saved. Smoke itself expires in 30 seconds or on a new visit or reload.

### Spare frames in v26

Choose **Apiary → Equipment shed**, walk to the door and open it. Buy a drawn deep for one supply. Choose a compatible colony, then **Find slot → Inspect → Swap**. Fit the spare. Tap the carried mark in the yard to walk back to the shed. Store the removed frame, reload and take it out again.

- On the local desktop browser an Apr 16 save from v25 opened at Poppy. Walked to the shed, paid one of eight supplies for #121 and walked to Aster. Flipped #106 in the lower deep, slot 6, and fitted #121 on side B. Reloading before reassembly returned to Aster at 2.0 m with #106 in hand. Stored it, reloaded, took it out and stored it again with seven supplies. The shed excluded Aster from routes for super #122. Returning it unused took supplies from six back to seven. No game warnings or errors observed. The physical phone and desktop GPU checks remain open.
- Installed a nuc on the fifth stand, fitted deep #133–#142, then reserved super #143–#152 with the last supply. Reloaded at the shed with zero supplies and the same ten marks. Walked to Dahlia, fitted the super, confirmed the stack grew from 20 to 30 frames, then lifted #143 in slot 1 of the super.
- `node tests/equipment.cjs` checks 144 saves across 24 six-stand yards, including paid v25 boxes. All marks have one location. The largest increase after one deep exchange and storage was 273 serialized characters in this fixture, including journal entries. `node tests/inspection.cjs` fits a spare with another frame on the rest, refuses the relocated cage and replays the confirmation before an interrupted reload.
- In 24 paired package starts (seeds 1–24), fitting one drawn deep in slot 6 increased mean day-five brood from 618.1 to 675.2 cells. Sixteen pairs produced more brood with drawn comb. No brood, bees or food are granted on fitting. One supply per drawn spare is a balance choice. The rack only accepts empty frames. An unused purchase may be refunded once, while a previously installed frame can be stored and reused for free.
- `carriedBox` keeps the v25 depth and `boxFrames` contains the ten marked frames from checkout. The two supers use different local IDs even when bought before choosing a stand. A single `carriedFrame` is mutually exclusive with a box. Only a matching `frameReceipt` permits a refund. Fitting consumes that receipt and puts the displaced frame in hand. The rack is `shedFrames`. Keep all three locations in `restoreMarks`. Quick box purchases from Hive tools remain available.

### Working room in v25

Open a brood box. Choose **Make space** (M) to hang an outer frame, then pull a numbered bar by drag, tap or key (0 selects 10). Flip it, return it and choose **Close gap** (M). A direct lift and manual **Hang frame** still work. **Close hive** returns both frames and the boxes. Only a committed swap changes the saved order.

- The local desktop browser showed #031 on the rest and an amber 1. Dragging slot 6 on Poppy’s lower deep exposed #035. The counts for eggs, larvae and capped workers were 100 / 375 / 625 on A and 203 / 352 / 650 on B. Returned both frames, used M and 6, then reloaded with both out. The yard resumed 3.7 m from Poppy and reopening showed ten available slots. No game console warnings or errors. This checks input and visible states. The remote browser was slow and physical touch and GPU frame pacing remain unverified.
- `node tests/inspection.cjs` samples 21 positions for each of 90 pairs of resting and lifted frames. It exercises all 13 boxes in a six-stand fixture, including a caged package, nuc and deadout. It checks protected frames, interrupted returns, an occupied slot and automatic reassembly. The pointer fixture selects projected targets by action and does not measure finger accuracy.
- An unsmoked cancelled pull used to raise the seed 5 fixture’s alarm from 0.056 to 0.112. Cancelling a replacement also raised transient heat from 0.29 to 0.58. Both now stay unchanged. For play balance, hanging an outer frame automatically and lifting a second frame each incur 45% of the usual lift disturbance while unsmoked. This is a game tuning choice. There is no saved change to frame locations while making room.
- On the first full run, `tests/yard-input.mjs` counted one draw over 100 ms in the mock walk, then zero on a repeat. Its 600 intervals were simulated but its CPU clock included real host delays. The test now scripts both clocks for that check, including 120 ms of work on the first and last draws. Only the first has a following interval. This tests attribution, not performance. The game timers and standalone benchmarks are unchanged.

### Living comb

Lift a deep frame and note the mark, slot and side. Use Zoom on a larva, swap the frame, reload while holding it and find the mark in its new slot. Advance five days and inspect the same cell. A surviving day-six larva should now be under a capping on day 11. The legend counts brood on the exposed face. Each store estimate is a share of the frame total based on available drawn cells.

- In local Canvas at 1363 × 936, Poppy's lower deep #035 moved from slot 5 to 6. Side A showed 428 larvae and 608 capped workers, side B showed 400 and 700, both unchanged after an interrupted inspection and reload. Zoom at (448, 402) on side A showed a day-six larva on Apr 11 and a day-11 capped worker on Apr 16. That visit also reported Poppy's 579 g recruited pollen separately from Violet's 1,508 g nectar and 594 g pollen. No game console errors seen.
- `node tests/areas.cjs` follows 517 eggs through emergence, then checks 252 visits across six seeds with established colonies, a package and a nuc. It checks every surviving age count, drawn capacity, food allocation, save round trips and read-only rendering. The existing mark transfer test also compares the saved areas across trades and splits.
- Paired v23/v24 runs used seeds 1–12 with three established colonies plus a nuc, package and nuc, 30 supplies before purchases and no later interventions. Loaded each v23 starting save in v24. All 504 visit states matched after omitting only the new areas. Peak extra serialized length was 13,259 characters. Across 492 five-day advances per build, median / p95 CPU was 0.25 / 2.61 ms in v23 and 0.32 / 2.84 ms in v24 on this host. These exclude rendering.
- `node tests/comb.cjs --bench` measured new face layout at 1.12 / 3.94 ms median / p95 and cached flips at 0.016 / 0.043 ms. This excludes painting and does not predict device FPS.

### Clearing to forest in v23

Walk backwards along the path facing the stands on High. Cross 10 m, reload partway through the 10–14 m blend and return. Grass, flowers and ground resolution should keep the selected quality. Beyond the clearing, follow individual clumps as they fade. Check a crest at walking speed and again at rest. Verify that the shadow and tap region disappear with the hidden stand.

- At x = 0, z = 9.9999 → 10.0001 → 9.9999 m, four colonies, 1360 × 920, pitch 0.1, High, the Canvas mock counted 490 → 329 → 490 image calls in v22 and 490 → 490 → 490 in v23, excluding final composition. The first crossing sizes one blend canvas. Recrossing leaves all dimensions unchanged. The extra detail has a cost. A separate 64-frame sweep starting at z = 10.5 m with 5 mm steps averaged 317 then 450 image calls. Median local scene work increased from 2.97 to 3.95 ms on this host, excluding rasterization and the distant pass. GPU cost remains unmeasured.
- The former 28.46 m home cutoff could remove visible flowers. A test follows one 15.5 m from home as the player backs from 28.4 to 33.6 m. It now fades by its own 18 m limit. The shared 4 m bins use the final plant coordinates.
- Run `node tests/terrain-resize.cjs --bench /path/to/v22/dist` and again without the directory. Seed 42, four colonies, constant grain sample 114, 1360 × 920 viewport, alternating 920 and 562 px terrain widths, z = 10–13.75 m. After 16 warm-up frames, 64 frames at pitch 0.14 and 0.95 allocated 8,512 and 7,360 terrain Int32Arrays in v22 and zero in v23. Both pixel sequences matched across builds. Retained mask capacity follows the widest buffer seen. The regression also compares active columns against fresh renders after resizing. Timing varied enough that no speedup is claimed.
- Cloud Chromium Canvas, Apr 11, 17 °C, morning, four colonies. The 20 s High diagnostic at 1363 × 936 averaged 2 FPS both times. Median FPS was 4 then 3, p95 frame interval 1,017 then 1,033 ms. Game work median / p95 was 13.1 / 40.1 then 16.9 / 107.0 ms. Of 28 then 30 intervals above 100 ms, zero then two followed over 100 ms in game code. The scripted route runs the local scene alone. It does not exercise the world crossfade. A separate manual walk crossed 10 m. A reload at 11 m restored the same flowers, view and distance.
- The two-minute Low walk on that save at 640 × 440 returned to 11 m. Median and average were 1 FPS, with p95 interval 1,017 ms and 121 of 148 intervals above 100 ms. None of those followed over 100 ms in game code. Game work measured 7.7 ms median and 16.6 ms p95. The cloud preview still stalls. No game console errors were observed.

### What to play

- Walk toward an angled stand. Watch the shadow, tap area and crest as the ground occludes it. Stand 04 stays red and numbered through inspection. Open a hive, pull a frame, check its mark, flip, hang, retrieve and swap. Reload and look in the new slot.
- Use Observe → Fly at a living colony. Sample a bloom, return to the correct landing board and dance. Check entrance traffic, then advance five days and look for the recruited stores in that colony's visit report and Journal. The reserve is a game budget of 480 equivalent metres between confirmed sources including wind and the loaded return. It does not meter free flight. Reload resumes at the last sampled flower. A route lasts up to three visits within the season.
- Buy a matched deep or super with the final supply. Fit it in an inspection or through Tools. A stale confirmation cannot consume another box. Check the stack after reloading.
- World settings → Field session starts a bounded recorder. Its clock excludes inspections, menus, hidden time and scripted walks. The report counts completed inspections and samples JS heap when available. Record it before reloading. Heap estimates omit GPU memory.

### Earlier measurements through v22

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

Phase 1 remains open. The Canvas preview covered Poppy's pollen flight and reload, Violet's angled return, recruitment, a 96 m climb, Bluebell Wood, the shed reservation and refund across reload, and closing Aster with the cover off at the same 1.5 m position. The v24 desktop preview also covered the interrupted frame swap and visit report. The v26 desktop preview verified fitting a prepaid super at zero remaining supplies. The Mesa llvmpipe GLES 3 test sampled the atlas selection expression for all six normals. A full browser WebGL2 run and subjective audio comparison remain outstanding.

1. Investigate the slow High frames with a browser trace separating main-thread work, raster, compositing and scheduling. Compare the hand-walked transition in both directions on both renderers. Check legibility of both faces, the magnifier and interrupted swaps on a physical phone, then install a box using the last supply. Recheck the same saved ridge and forest route in Canvas and WebGL2, including turns, pitch, cold and warm entry, and a return from altitude.
2. Run the desktop GPU and physical iPhone protocol below, including 30 minutes of world time and 50 inspections on each device. Capture a trace of every reproducible interval above 100 ms. Retain the phase gate until the results pass.
3. Keep frame identity separate from local IDs. The persistent `mark` travels with contents. The local `id` is still used for box depth, queen and swarm-cell references. Older saves acquire marks once. Keep `f.b` as the 21-day census and `f.areas` as its compact location index. Change both through the brood helpers. Older saves receive deterministic locations once. Confirm a loaded index is sorted, disjoint and agrees with the census before keeping it.
4. Next playable task for Phase 3 is local bloom and rain at daily resolution. Make a rainy spell interrupt a specific forage route and show its recovery in the forecast, flowers, entrance traffic and stores. Preserve earlier forecast saves. Compare the same management actions and weather across speeds before closing the phase. Keep the device checks above and individual food cell locations open.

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
