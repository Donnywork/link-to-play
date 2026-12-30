# Link to Play

A desktop Chrome, Firefox, and LibreWolf extension that checks video sources for a selected episode and puts the first confirmed result in the toolbar dropdown. Select a result to play it. Each entry shows the advertised host and, when observed, the playlist and video delivery hosts, including nonstandard ports.

**Built-in support:** `ikanbot.com` and all its subdomains. On another site, choose **Enable on this site**, or enter its hostname under **Manage sites**. Extra hosts are opt-in and supported on a best-effort basis. Standard video elements and direct HLS, MP4, WebM, Ogg video and M4V links are candidates. Custom players, embedded cross-origin frames, protected media, and sources available only as blob URLs can yield no results.

## Build from source

From the directory containing `package.json`, use **Node.js 24.23.0**, **pnpm 11.19.0**, and the `zip` command. With [nvm](https://github.com/nvm-sh/nvm), the following selects the version in `.nvmrc` and enables the pnpm version pinned in `package.json`:

```sh
nvm install
nvm use
corepack enable pnpm
node --version                 # v24.23.0
pnpm --version                 # 11.19.0
pnpm install --frozen-lockfile
pnpm test
make build
```

The last line of a successful build prints the absolute path to the manifest to select in Firefox or LibreWolf. The build also writes an unsigned package to `artifacts/link-to-play-0.1.0.xpi`. If Make is unavailable, `pnpm run build` produces the same files and prints the same path.

## Install in Chrome

1. Use the built **dist-chrome** folder, or extract **artifacts/link-to-play-0.1.0-chrome.zip** into a permanent folder.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Choose **Load unpacked** and select the folder containing the Chrome **manifest.json**.
4. Open the Extensions (puzzle-piece) menu and pin **Link to Play**. Keep the unpacked folder in place. After a rebuild, use **Reload** on the extension card and refresh the video page.

## Install in Firefox or LibreWolf

1. Open Firefox or LibreWolf **140 or newer**. Enter `about:debugging#/runtime/this-firefox` in the address bar.
2. Choose **Load Temporary Add-on…** and select **`dist/manifest.json`** from the build output. The manifest under `extension/` is a source file; its directory lacks the bundled scripts. You can also select the built XPI for a temporary package test.
3. Confirm **Link to Play** appears under **Temporary Extensions**. Open the browser’s Extensions menu (puzzle-piece icon) on an iKanBot title page and select **Link to Play**.
4. After editing the source, run `pnpm run build`, click **Reload** on the extension’s debugging card, then refresh the video tab. **Remove** uninstalls the temporary add-on. A browser restart also removes it.

For an installation that survives restart in standard Firefox, use a Mozilla-signed XPI. The local build produces an unsigned development package. See the [detailed setup and signing instructions](site/content/docs/getting-started.md).

## Check a video

1. Open **Link to Play** on an iKanBot title. You can start a search before the route list appears. The extension waits up to 15 seconds for it and uses the page’s selected episode or the first one listed.
2. To check a specific episode, select it from the dropdown. Choose **Find playable sources** and keep the tab visible. Up to 12 HLS playlists are screened in parallel and up to four playback checks run at once. Results appear as soon as video frames advance.
3. If the browser blocks muted playback, click **Verify playback** in the extension popup. The same search resumes with your episode and results intact. If autoplay stays blocked, **Frames decoded** means the browser displayed two frames at different times while paused. Select the source and press **Play** if needed.
4. Select a result to stop the remaining checks and open the corresponding iKanBot route. On an added site the extension reuses a matching video or opens an in-page player. Press **Play** if the player stays paused.
5. Expand **Unavailable sources** for failure details. Slow checks get one longer attempt automatically. Availability and startup latency depend on the host and network.

Discovery uses the rendered route controls. Checks contact the candidate media providers from the page. There is no service backend, analytics, or saved viewing history. Site permissions persist until removed. The extension displays hostnames, and leaves unobserved delivery hosts labeled as such.

## Development

| Command | Purpose |
| --- | --- |
| `make build` | Bundle local runtime dependencies and produce the Firefox XPI, Chrome ZIP, and unpacked folders |
| `make test` | Test permissions, episode grouping, playback scheduling, cancellation and retries |
| `make test-browser` | Build and test the XPI with real Firefox playback and loopback video fixtures; requires Firefox and ffmpeg with libx264 |
| `make test-chrome` | Install the extracted Chrome ZIP in a temporary profile and test the toolbar with the same loopback fixtures. Requires current Chrome, unzip, and ffmpeg with libx264. |
| `make docs` / `make serve` | Build or preview the Oink documentation site with Hugo and Go |

On platforms outside macOS set `FIREFOX_BIN` or `CHROME_BIN` to the matching browser executable for its integration test. See the [getting-started guide](site/content/docs/getting-started.md), [implementation plan](site/content/docs/implementation-plan.md), [architecture](site/content/docs/architecture.md), and [LibreWolf field report](site/content/docs/investigation.md).

## License

Original extension code, tests, and documentation are licensed under the [Apache License 2.0](LICENSE). See [NOTICE](NOTICE) for bundled third-party credits.
