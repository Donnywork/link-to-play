# Link to Play

A Firefox and LibreWolf extension that checks video sources for a selected episode and puts the first confirmed result in the toolbar dropdown. Select a result to play it. Each entry shows the advertised host and, when observed, the playlist and video delivery hosts, including nonstandard ports.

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

## Install in Firefox or LibreWolf

1. Open Firefox or LibreWolf **140 or newer**. Enter `about:debugging#/runtime/this-firefox` in the address bar.
2. Choose **Load Temporary Add-on…** and select **`dist/manifest.json`** from the build output. The manifest under `extension/` is a source file; its directory lacks the bundled scripts. You can also select the built XPI for a temporary package test.
3. Confirm **Link to Play** appears under **Temporary Extensions**. Open the browser’s Extensions menu (puzzle-piece icon) on an iKanBot title page and select **Link to Play**.
4. After editing the source, run `pnpm run build`, click **Reload** on the extension’s debugging card, then refresh the video tab. **Remove** uninstalls the temporary add-on. A browser restart also removes it.

For an installation that survives restart in standard Firefox, use a Mozilla-signed XPI. The local build produces an unsigned development package. See the [detailed setup and signing instructions](site/content/docs/getting-started.md).

## Check a video

1. Open an iKanBot title and let its route list appear. Open **Link to Play** from the extensions toolbar.
2. Check the episode selector and choose **Find playable sources**. Keep the tab visible. Two muted checks run at a time; a result appears after successive frames advance, even while slower candidates are pending.
3. Click a verified row to stop the other checks and select its native iKanBot control. On an added site the extension reuses a matching video or opens an in-page player. If autoplay is blocked, use the player’s Play control.
4. Expand **Unavailable sources** for failure details. A timeout can be retried. Availability and startup latency depend on the host and network.

Discovery uses the rendered route controls. Checks contact the candidate media providers from the page. There is no service backend, analytics, or saved viewing history. Site permissions persist until removed. The extension displays hostnames, and leaves unobserved delivery hosts labeled as such.

## Development

| Command | Purpose |
| --- | --- |
| `make build` | Bundle local runtime dependencies and produce the loadable directory and XPI |
| `make test` | Run the permission and episode tests |
| `make test-browser` | Build and test the XPI with real Firefox playback and loopback video fixtures; requires Firefox and ffmpeg with libx264 |
| `make docs` / `make serve` | Build or preview the Oink documentation site with Hugo and Go |

On platforms outside macOS set `FIREFOX_BIN` to your Firefox executable for the browser tests. See the [getting-started guide](site/content/docs/getting-started.md), [implementation plan](site/content/docs/implementation-plan.md), [architecture](site/content/docs/architecture.md), and [LibreWolf field report](site/content/docs/investigation.md).

## License

Original extension code, tests, and documentation are licensed under the [Apache License 2.0](LICENSE). See [NOTICE](NOTICE) for bundled third-party credits.
