# Link to Play

A Firefox and LibreWolf extension that checks video sources for a selected episode and puts the first confirmed result in the toolbar dropdown. Select a result to play it. Each entry shows the advertised host and, when observed, the playlist and video delivery hosts, including nonstandard ports.

**Built-in support:** `ikanbot.com` and all its subdomains. On another site, choose **Enable on this site**, or enter its hostname under **Manage sites**. Extra hosts are opt-in and supported on a best-effort basis. Standard video elements and direct HLS, MP4, WebM, Ogg video and M4V links are candidates. Custom players, embedded cross-origin frames, protected media, and sources available only as blob URLs can yield no results.

## Build and load

Use Node.js 24, npm, Make, and zip. Run from the repository root:

```sh
npm ci
make build
```

In Firefox or LibreWolf 140 or newer, visit `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on**, and select `dist/manifest.json`. The packaged unsigned XPI is in `artifacts/`. Temporary installation lasts until browser restart. Persistent installation on standard Firefox requires a Mozilla-signed build.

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
