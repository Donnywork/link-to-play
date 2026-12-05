---
title: Getting started
weight: 30
---

## Load the extension

Install Node.js 24, npm, Make and zip. Run `npm ci` and `make build` from the repository root. Open `about:debugging#/runtime/this-firefox` in Firefox or LibreWolf 140+, choose **Load Temporary Add-on**, and open `dist/manifest.json`. The unsigned package is also written under `artifacts/`.

Open an iKanBot title, wait for the route controls and open the toolbar dropdown. Select the episode, choose **Find playable sources**, and click a verified result as soon as it appears. Keep the tab visible during verification. To try another domain, choose **Enable on this site** or add its hostname under **Manage sites**. Compatibility on additional sites depends on their markup and playback rules.

Run `make test` for unit checks. Run `make test-browser` for the installed Firefox extension tests (requires ffmpeg with libx264 and Firefox). Set `FIREFOX_BIN` to the browser executable when the macOS Firefox path is inapplicable.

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
