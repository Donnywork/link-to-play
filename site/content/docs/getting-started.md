---
title: Getting started
weight: 30
---

## Build the extension

Open a terminal in the checkout or extracted source directory that contains `package.json`. The extension build needs Node.js **24.23.0**, pnpm **11.19.0**, and the Info-ZIP `zip` executable on your PATH. Make is optional for the extension. Hugo and Go build the documentation separately.

1. **Select Node.** If you use nvm, run `nvm install` followed by `nvm use` in the repository root. Both commands read `.nvmrc`. Alternatively, install Node 24.23.0 with your usual version manager. Confirm that `node --version` prints `v24.23.0`.
2. **Enable pnpm.** Run `corepack enable pnpm` with that Node version active. Run `pnpm --version` in the repository and confirm it prints `11.19.0`. Corepack reads the project’s `packageManager` pin and may download pnpm on first use.
3. **Install and build.** Run the following from the same directory. The frozen install uses the committed lockfile. The first install needs network access unless the packages are cached.

```sh
pnpm install --frozen-lockfile
pnpm test
make build
```

A successful `make build` prints the absolute path to `dist/manifest.json` on its last line. Use that path in the browser’s file picker. Without Make, use `pnpm run build`.

| Build output | Use |
| --- | --- |
| `dist/manifest.json` and adjacent files | Load this directory during development. Reload it after each rebuild. |
| `artifacts/link-to-play-0.1.0.xpi` | Test or distribute the packaged build for signing. It contains the same extension files and licenses. |

If the build reports `spawnSync zip ENOENT`, install Info-ZIP and confirm `zip -v` works in the same terminal, then rerun `pnpm run build`.

## Load a development build

1. In desktop Firefox or LibreWolf **140 or newer**, enter `about:debugging#/runtime/this-firefox` in the address bar. You can also open `about:debugging` and select **This Firefox**.
2. Under **Temporary Extensions**, choose **Load Temporary Add-on…**. In the file picker, navigate to the repository’s **dist** directory and open **manifest.json**. Keep the rest of that directory alongside it. To test the packaged build instead, select the XPI in **artifacts**.
3. Locate the **Link to Play** card on the debugging page. Open an iKanBot title in another tab, wait for its numbered routes to appear, and select **Link to Play** from the browser’s Extensions menu.
4. Check the episode, select **Find playable sources**, and keep the tab visible. The first verified row becomes clickable while the scan continues. Select it to start playback. For a different hostname, use **Enable on this site** or **Manage sites**. Compatibility depends on that site’s markup.

**After a source edit**, rebuild, click **Reload** on the debugging card, and refresh the title tab so it gets a fresh page controller. If you loaded the XPI, rebuild and reload that package. **Remove** on the card uninstalls the temporary add-on. Closing and restarting the browser also removes it. [Mozilla’s temporary installation guide](https://extensionworkshop.com/documentation/develop/temporary-installation-in-firefox/)

## Install a signed package permanently

For standard Firefox, a persistent install requires a **Mozilla-signed** package. The build command produces an unsigned XPI. A maintainer can submit that XPI to Mozilla for listed or self-distributed signing. Once you have the signed file, open `about:addons`, select the gear menu → **Install Add-on From File…**, choose the signed XPI, and review the installation prompt. If Firefox rejects the unsigned development XPI there, use the temporary workflow above. [Mozilla’s signing and distribution guide](https://extensionworkshop.com/documentation/publish/signing-and-distribution-overview/)

## Run the browser tests

With dependencies installed, run `make test-browser`. This rebuilds the XPI and exercises the packaged extension in a temporary Firefox profile with loopback media fixtures. Install Firefox and ffmpeg with the libx264 encoder first. The test defaults to the macOS Firefox application path; on Linux, for example, run `FIREFOX_BIN="$(command -v firefox)" make test-browser`.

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
