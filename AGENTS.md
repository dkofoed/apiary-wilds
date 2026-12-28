# Working on Apiary Wilds

Follow the user's current request. For ongoing roadmap work, read README.md, the current handoff in DEVELOPMENT.md, RENDERING.md and dist/roadmap.html. Check the branch, recent changes and working tree before editing. Preserve unrelated edits. On “continue”, resume the earliest actionable unfinished item. Check what the game already does before building another system.

The core experience is a beekeeper noticing an unusually quiet entrance, inspecting the right frame, choosing an intervention and seeing the result a week later. Make the clues legible to a beginner and the consequences credible to an experienced keeper. Preserve the Pacific Northwest landscape, tactile equipment, spatial sound and restrained controls.

## Work in playable increments

- Use the roadmap's “Pass when” criteria. Pick one player outcome, reproduce the gap and add a focused regression check. Implement the smallest complete change, including feedback, persistence and recovery where relevant.
- Edit the source directly in dist/. Serve only that directory over HTTP. Keep tools, tests and engineering notes outside it. See README.md for launch and test commands.
- Maintain one continuous world with shared coordinates, controls, camera pose, obstacles and colony state. Return to the same spot after inspection. Do not reintroduce a separate yard and walking mode.
- Drive simulation outcomes from a seeded clock independent of rendering, visual randomness and playback speed. Keep inventory transfers atomic. Check old saves, interrupted actions and reloads. Each queen, frame, box and resource transfer must be accounted for exactly once.
- Exercise packages, nucs, established colonies, full yards, defensive hives and deadouts as appropriate. Keep keyboard, mouse and touch interactions usable.

## Verify changes

Run focused checks during development and all tests before handoff. Play the changed route in a browser, including a failure or interruption. Check console errors and compare matched views in motion for scene changes. If a check is unavailable, record exactly what remains unverified.

For terrain issues, compare object support points against the drawn ground at the same position. Inspect projection, occlusion, shadows, tap targets and detail transitions. Check slopes, turns, reloads and aerial views. Preserve WebGL2 and Canvas fallback behaviour. Avoid hiding errors with arbitrary offsets or reduced visibility.

Profile before optimizing. Separate simulation, tile generation, allocations, drawing, browser scheduling and GPU work. Use the same seed, route, lighting, resolution, device and colony load for comparisons. Report changes in image quality alongside speed. Use the in-game 20-second walk for diagnosis and the two-minute route for comparison. Follow the device protocol in DEVELOPMENT.md.

Target median 60 FPS or better and p95 frame interval below 25 ms on the reference desktop GPU, and 30 FPS or better with p95 below 45 ms on physical iPhone Safari. Investigate reproducible stalls over 100 ms. Node draw counts, mock graphics tests and phone emulation cannot certify device performance. For 1J, verify 30 minutes of exploration and 50 inspections on each target, including memory, rotation and background recovery.

## Handoff

Keep changes in small, reversible commits. Update the current handoff in DEVELOPMENT.md with the tested revision, player outcome, measurements, open issues and next concrete task. Update roadmap status only when supported by evidence. If hardware checks are pending, keep the phase open and continue independent work within scope. Report what was tested, what remains unverified and how to try it.

The owner has authorized pushing each implemented and tested milestone to GitHub main and deploying it to the existing hosted Apiary Wilds game. Check both release histories before syncing. Preserve upstream work, use a fast-forward update and verify the resulting commit on main. Deploy the same tested dist/ tree to the existing Site with its current audience. Verify the deployed version and live URL, and report any mismatch or failure. Keep the prior version available for rollback.

Preserve the README, agent instructions and other repository-only files during imports. Keep credentials, local saves and temporary artifacts out of the public repository.
