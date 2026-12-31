# Apiary Wilds · Cedar Lake rendering

## What changed first

The old grove rendered groups of boards by finish, sampled their paint as bump height, used diffuse-only ground shading and left vegetation unlit. The sun in the panorama moved independently of the shadow direction. This made a new paint colour affect surface relief, and the grass stayed bright behind a stand.

The main changes are independent material maps, a single sun direction for the sky and WebGL scene, and shadow reception on the meadow. A wood atlas pays for the extra screen passes by reducing the number of objects drawn. The overlay, walking camera, layout, forage paths, interaction distances and simulation remain separate from the effect passes.

## Files and controls

| File under dist | Responsibility |
| --- | --- |
| grove-materials.mjs | board() builds physical cedar and brushed metal. terrain() uses a physical soil material. flora() and rock() use standard materials. surface() generates reusable linear maps. |
| hive-paint.js | Shared board textures, alternating finger joints, paint wear and numbered front plates for six stands. |
| coverage.js | Frame coverage, worker spacing and the four-face cache for comb layout. Only spatial order is cached. Contents come from the live frame. |
| aerial.js and atlas.js | Idle staging for high flights and outer trees that cover the final 24 metres at tile edges. |
| grove-art.mjs | Landing board, seasonal palettes, grass tufts, sun projection and horizon haze. floorMap() keeps contact shading and omits duplicate cast shadows in WebGL. |
| grove-gl.mjs | Instanced atlas offsets, vegetation movement and lighting, batch density, scenery cache and render dispatch. |
| grove-light.mjs | Time presets, diffuse probe, two fixed shadow cascades, fog and ACES exposure. |
| grove-post.mjs | Depth reconstruction, ambient occlusion, volumetric integration, highlight bloom, wet reflections, edge filtering, observation focus and display conversion. |
| grove-workers.mjs | Lit worker bodies, glossy translucent wings and one instanced contact layer for landed workers. |
| grove.mjs | Quality, resizing, rain and ground moisture, rendering, layer composition and Canvas recovery. |
| grove-entry.js | World settings and forecast inputs. Saved Battery and Detail choices map to Low and High. |
| grove-perf.mjs | Separate desktop and mobile thresholds for Auto resolution. |
| walk.js | A light wash fades into the distant Canvas terrain outside the clearing. |

## Cross-view checks

Approach stand 04 diagonally, open it and lift the lid. Its red box should still carry the 04 plate and appear only on the bottom front. The long faces show complementary joints. WebGL selects front, rear and side atlas offsets in one instanced batch. Canvas and the inspection use the same source boards.

At a terrain crest check the shadow and hit region along with the stand. The outer tree fringe extends the visual range to 88 metres without entering the collision set. The aerial ring uses the same jobs on demand or in idle slices with a 2 ms budget checked between jobs. Run `node tests/canopy.cjs --bench` to compare launch paths. The pixel comparison covers the terrain buffer only. Crowns, shadows and intersections need visual review in motion.

## Material response

The wood and metal close-up calls for long highlights on brushed metal and grain that survives changes in paint. The atlas only changes the colour UV. Separate repeating tangent-space normals and packed AO, roughness, metalness and water retention use the original coordinates. Metallic flakes vary across the lid, with anisotropy 0.68. Wood uses dielectric shading and a warm grazing-angle term to approximate edge scattering. The painted handholds and joints are still flat.

The wet floor reference informed the separation between wet soil and standing water. The meadow uses a tiled retention mask, darkened albedo, flatter normals and reduced roughness. Wetness is 1 in rain, 0.65 on the following dry game day and zero afterward. This is an artistic drying rule with no effect on colony weather. Reflections use the existing panorama and a maximum of 15 screen-space samples on visible wet ground in High. Reflections cannot recover objects behind the camera.

## Light and atmosphere

The pool images informed the contrast between amber sun and cool shadow. Morning and Sunset put the sun low over the lake. Daylight gives shorter shadows and Dusk uses a cooler, dimmer key. World settings cycles the four presets independently of the simulation clock.

A hemisphere light and a hand-tuned spherical harmonic probe supply diffuse fill. The probe changes with light direction, time and rain. It approximates ground bounce without measuring scene radiance. The soft shadow maps cover 12 m and 50 m around the clearing, with an overlap fade. Static shadow casters update when the world, lighting or tier changes. Moving bees use small contact decals and swaying foliage uses a fixed shadow silhouette.

The light beam reference informed the reduced-resolution pass. It marches through the cached shadows up to the visible surface. The same buffer holds depth-based SSAO and highlight spill. A full-resolution pass applies directional edge filtering, optional background blur in Observe, wet-ground reflection, grading, ACES and output conversion. The transparent sky remains a separate layer. These are raster techniques. There is no path tracing, dynamic multi-bounce GI, temporal AA or full subsurface transport.

## Quality choices

| Mode | Longest edge cap in WebGL | Shadow maps | Effects |
| --- | ---: | --- | --- |
| Auto | 1,520 desktop or 1,100 coarse pointer, scaled | Medium or Low | Starts on Medium. Steps down below 0.8 resolution scale. |
| Low | 850 | 768 | Direct ACES, one shadow map, fewer grass instances, panorama reflections |
| Medium | 1,280 | 1,024 + 512 | One-third width and height lighting pass, 7 shaft steps, SSAO, bloom, edge filtering |
| High | 1,920 | 2,048 + 1,024 | Half width and height lighting pass, 14 shaft steps, wet SSR and Observe background blur |

The walking canvas also has a 1,620 px cap. Availability of float colour targets gates the post effects. The renderer can draw directly without HDR, then use the original Canvas fallback if WebGL2 fails. Distant terrain and high-altitude flight use the existing lighter Canvas path.

Start on Auto. Use High for desktop screenshots and entrance observation. For sustained mobile play, try Medium and switch to Low if frame pacing slips. The terrain and leaf silhouettes still depend on the existing art and crossed plant cards.

## Verification

Run the standard suite in DEVELOPMENT.md, including tests/rendering.mjs. This additional test checks data maps, six-hive atlas capacity, tier transitions, weather, camera focus, render targets and shadow caching using a renderer double.

In a separate offscreen OpenGL ES test using the vendored Three.js r180 renderer, four hives with 85 flights each at 880 × 495 gave the following counts. The same camera was at (0, 1.46, 3.85), yaw 0, pitch 0.175 radians and vertical field of view 55 degrees. Renderer statistics were reset once per complete frame, including post passes.

| Morning | First frame | Warm frame |
| --- | ---: | ---: |
| Previous | 68 | 41 |
| Low | 24 | 17 |
| Medium | 34 | 20 |
| High | 34 | 20 |

These counts measure submissions only. High increases fragment work. Verify actual frame rates on hardware in World settings using the 20-second and two-minute walks. Target desktop median 60 FPS and p95 frame time below 25 ms, mobile median 30 FPS and p95 below 45 ms. Check the six-hive layout, wet sunset, close observation, context loss, viewport rotation and extended walks across the detail boundary. Browser and physical GPU timings remain unverified.

### Clearing and trail continuity

Use the graphics tier to select foliage density, water detail and the Canvas ground budget. Blend weight controls opacity only. On the trail, the yard and streamed tiles group their final plant coordinates in 4 m squares. A cell centre can be nearly 3 m farther away than a visible stem. Keep this margin when changing the 18 m fade limit.

Terrain depth rows retain their widest allocation. Use the current row width `W` for projection, clipping and hit tests. Storage past that width is outside the current view. Once every column reaches the top of the screen, the last mask also covers greater depths. Run `node tests/terrain-resize.cjs` and `node tests/grounding.cjs` together when modifying this path.

### Marked brood in v24

A deep draws 3,400 cells on each side. The mark and side seed a permanent order within ten bands of wax. Consecutive runs of 100 worker addresses alternate between faces. Each saved triple in `f.areas` gives the first address, length and age in days. When wax expands or an adjacent worker emerges, surviving occupants retain their addresses. Changing the grid, ordering or seed needs a migration to preserve the visible pattern.

The four-face cache stores geometry and sorted references. Each draw applies current ages, fills stores into spare drawn cells and favours open brood for nurse placement. The magnifier samples those same painted cells and snaps its ring to the closest centre. The age is a simulation aid. Store weights per face are estimates. Test with `node tests/areas.cjs`, `node tests/comb.cjs --bench` and `node tests/inspection.cjs`.

### Making room in v25

In the inspection view, the ten frame centres are 3.6 cm apart. A frame on the rest leaves one slot free. In the first fifth of a spaced lift, the intervening bars slide one pitch toward the free slot and the selected bar moves half a pitch. Its nearest neighbour is now at least 5.4 cm away. Workers on the other bars use the same positions. The frame rises upright until clear of the rim before turning toward the camera. Reversing the motion closes the space. All offsets belong to the current view. The saved frame array stays in slot order.

Check both edges, orbit around the hanging frame and cancel a partial drag. Look for a numbered bar on the two supports, a matching amber slot, no second copy in the box and no visible comb through the wall. Use the inspection test for geometry and accounting. Check occlusion, tap targets and animation timing in the browser.

### Spare frames in v26

The shed uses a small labelled comb in the inventory panel. Its proportions distinguish deep and super frames and the wax pattern shows the approximate extent of drawn comb. The percentage beside the mark is authoritative. Fitting a spare calls the same inspection refresh used after colony changes so the new mark and wax appear on the current face. Compare both sides, especially when a second frame is on the rest, and check the carrying label after reloading. The shed artwork adds no world geometry.

### Tagged boxes in v27

The open stack shows the permanent box tag beside its depth. The ten marks in the removal confirmation and shed follow slot order, including swaps. The inspection reuses the existing box lift. When it completes, rebuild the stack dimensions from the saved equipment and check that the new top tag agrees with the exposed bars. During an interrupted lift the old stack should remain intact. Check both super positions and the second deep. The shed uses the existing smoker artwork and a compact grid of top-bar labels.

## Winter management view in v28

The October 23 report closes field work only when the player selects **Begin winter**. The fixed, scrollable winter view draws a seeded SVG landscape once per entry. Its chart sums honey across aligned frame slots. Gold columns share the simulation’s reach mask. Feed above the cluster is included in the accessible figure and excluded from the comb bars. The animation loop skips scene drawing during winter. On reload, open the saved winter view directly. Start the following year from the April 1 report.

Check a full yard with the affected hive below the fold. Warnings also appear beside the time controls. Verify a one-supply debit, disabled same-day repeat, a cold-to-mild transition and the spring choice after a reload. Check narrow touch layouts and keyboard focus after each redraw on target hardware.
