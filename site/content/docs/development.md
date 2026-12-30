---
title: Developer guide
weight: 45
---

## Run the browser tests

With dependencies installed, run `make test-browser`. This rebuilds the XPI and exercises the packaged extension in a temporary Firefox profile with loopback media fixtures. Install Firefox and ffmpeg with the libx264 encoder first. The test defaults to the macOS Firefox application path; on Linux, for example, run `FIREFOX_BIN="$(command -v firefox)" make test-browser`.

For Chrome, run `make test-chrome` with current Chrome, `unzip`, and ffmpeg installed. The test extracts the Chrome ZIP, opens its toolbar popup, and checks playback against the same local fixtures. Use `CHROME_BIN` to select another Chrome executable.

Both suites measure the time from clicking **Find playable sources** to the first result and to the end of the search. One 30-source episode has 17 fast refusals, a working HLS master and 12 stalled playlists. The tests check that the stalled requests and a 503 response get no automatic retry. Another episode has a working stream and 29 stalled variants. It exercises the 15-second deadline, preservation of the working result, cleanup and route selection.

A separate fixture delays the catalog and rejects every `play()` call. The tests confirm that one search automatically decodes two frames without a second playback attempt, then verify the route handoff. Firefox also runs with **Block Audio and Video** in a fresh profile, leaving the title tab untouched until a result appears.

Run `pnpm test` for the unit tests, including the six-player limit, advancing frame timestamps, cancellation and timeout timing. Local browser timings include automation and popup updates. Live providers can respond much more slowly.

## Preview the documentation

From the repository root, use Git, Make, Go, and Hugo. This site was built with Hugo 0.171.0 and Go 1.27.4. On macOS with Homebrew, `brew install go hugo` supplies those two tools. The first build needs network access to download the pinned Hugo module unless it is already cached.

```sh
make serve
```

Open <http://localhost:1313/>. Stop the server with Ctrl-C. Use `make serve PORT=1414` if the default port is occupied. To generate the static HTML:

```sh
make docs
```

Output is in `site/public/`. Edit the Markdown under `site/content/docs/`. The site imports [pgsty/oink](https://github.com/pgsty/oink) as a Hugo module. Its version and checksum are in `site/go.mod` and `site/go.sum`. Version **v1.9.0** was the latest in the Go module registry on December 5, 2026. For deployment, set Hugo’s base URL to the intended public address before building.

## Reproduce the catalog finding

1. Open LibreWolf’s Network Monitor **before** navigating to an iKanBot page with multiple episodes and routes. Leave the default route selected.
2. Locate the same-origin JSON request whose path ends in `getResN`. Open **Response → data → list**. Compare the number of entries with the page’s route count.
3. Inspect an entry near the start and another near the end. In each, compare episode labels and URL hostnames within `resData`. This distinguishes a catalog of actual destinations from a list containing only provider names.
4. Inspect the active stream’s playlist and first segment requests. Record each hostname and port separately. Do not include signed query strings or session data in a report.
5. For a playback comparison, choose two routes for the **same episode**. Record the first failed request or advancing playback. A working route can change over time.

For the recorded results see the [investigation](../investigation/). For the planned runtime and acceptance checks see the [architecture](../architecture/).
