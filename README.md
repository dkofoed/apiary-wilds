# Apiary Wilds

A browser-based beekeeping simulator. Start a colony from a package or nuc, manage an established apiary, walk to neighbouring yards, or fly as a forager.

[Play the game](https://honeyvale-apiary.aerialbun32.chatgpt.site/) · [Roadmap](https://honeyvale-apiary.aerialbun32.chatgpt.site/roadmap.html) · [Development notes](DEVELOPMENT.md)

## Continue development

Read the [current handoff](DEVELOPMENT.md#current-handoff), [rendering notes](RENDERING.md), [implementation plan](dist/roadmap.html) and [agent instructions](AGENTS.md). The v20 rendering changes and v21 terrain and animal grounding fixes are included in this checkout. No external patches are required.

## Run locally

The game runs directly from `dist/`. No package installation or build step is required. From the repository root, run the following command with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000) in a modern browser. On Windows, use `py -3` in place of `python3`. Use HTTP so that the browser can load modules and workers. A local game has its own browser saves, separate from the hosted game.

## Try a forage flight and inspection

In the local build, choose **Observe → Fly** at a living hive. Sample a flower, return to that hive and waggle. Watch the entrance and check the colony's extra stores on the next visit. During an inspection, the mark on a lifted top bar travels with the frame when you swap it. Use **World settings → Field session** to measure longer trips. The hosted game has a separate release history.

## Test

Run the checks and rendering benchmark from the repository root with Node.js 24 and a POSIX shell.

```sh
for test in tests/*.mjs tests/*.cjs; do
  node "$test" || exit 1
done
```

See [DEVELOPMENT.md](DEVELOPMENT.md) for the manual device checks and how to interpret the benchmark.

## Project layout

- `dist/` contains the editable game source, styles, artwork, fonts and vendored rendering code. Serve only this directory.
- `tests/` contains the Node.js checks and benchmark.
- `.openai/hosting.json` describes the original static hosting configuration.

The imported game snapshots reproduce the original project versions in order. Their commit messages record the source revisions. GitHub commit IDs differ from the original revisions.
