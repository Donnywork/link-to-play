---
title: Troubleshoot playback
weight: 4
guideIcon: life-ring
icon: fa-solid fa-life-ring
description: Get help with missing sources, failed checks, or a paused player.
---
## “No supported sources found on this page”

On iKanBot, open the title itself and wait for its episode routes to load. Reopen the popup. On another site, [enable the video’s hostname](../sites/) first. The extension can discover direct media in the main page. Video inside a cross-origin frame or a custom player may be inaccessible.

## Sources appear but none play

Expand **Unavailable sources** to see the reason for each failed check.

- **Timed out** — keep the tab visible and select **Check again** once the current scan finishes. A slow host can take longer than the 16-second check.
- **HTTP 403** — the host refused the request. Try another route for the same episode.
- **Media error** — try another result. If the page’s own player also fails, that route may be unavailable.

## The player opened but stayed paused

Press **Play** in the video controls. Your browser may require a click before playback starts. If the video starts and later stops, open Link to Play again and try another verified source.

## The extension disappeared after a restart

Temporary add-ons are removed when the browser restarts. [Load the built manifest or XPI again](../getting-started/#load-a-development-build), or [install a Mozilla-signed package](../getting-started/#install-a-signed-package-permanently) for a persistent Firefox installation.
