---
title: Troubleshoot playback
weight: 4
guideIcon: life-ring
icon: fa-solid fa-life-ring
description: Get help with missing sources, failed checks, or a paused player.
---
## Waiting for routes

On iKanBot, open the title itself and select **Find playable sources**. The search waits up to 15 seconds for the episode list. If it times out, check that the page has loaded its numbered routes and try again.

On another site, [enable the video’s hostname](../sites/) first. The extension can discover direct media in the main page. Video inside a cross-origin frame or a custom player may be inaccessible.

## Playback blocked

Your browser may require a click in the video tab even for muted playback. Click **Verify playback** at the bottom of that page, then reopen Link to Play. The extension keeps the current episode and results while it waits. No route selection is required. If the prompt returns, check the site’s autoplay permissions or use **Stop** in the popup to cancel.

## Sources appear but none play

Expand **Unavailable sources** to see the reason for each failed check.

- **Timed out** — keep the tab visible and select **Check again** once the current scan finishes. The extension already gives a timed-out playlist or video one longer attempt of up to 16 seconds.
- **HTTP 403** — the host refused the request. Try another route for the same episode.
- **Media error** — try another result. If the page’s own player also fails, that route may be unavailable.

## The player opened but stayed paused

Press **Play** in the video controls. Your browser may require a click before playback starts. If the video starts and later stops, open Link to Play again and try another verified source.

## The extension disappeared after a restart

Temporary add-ons are removed when the browser restarts. [Load the built manifest or XPI again](../getting-started/#load-a-development-build), or [install a Mozilla-signed package](../getting-started/#install-a-signed-package-permanently) for a persistent Firefox installation.
