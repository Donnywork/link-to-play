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

Click **Verify playback** in the Link to Play popup. It replaces the search button while the browser blocks muted playback. Your selected episode and results stay in place. If autoplay stays blocked, the extension checks whether the browser can decode two frames while paused. Select a **Frames decoded** result and press **Play** in the player if needed. Choose **Stop** to cancel a search.

## Sources appear but none play

Expand **Unavailable sources** to see the reason for each failed check.

- **Timed out** — keep the tab visible and select **Check again** once the current scan finishes. The extension already gives a timed-out playlist or video one longer attempt of up to 16 seconds.
- **HTTP 403** — the host refused the request. Try another route for the same episode.
- **Media error** — try another result. If the page’s own player also fails, that route may be unavailable.

## The player opened but stayed paused

Press **Play** in the video controls. Your browser may require a click before playback starts. If the video starts and later stops, open Link to Play again and try another verified source.

## The extension disappeared after a restart

Temporary add-ons are removed when the browser restarts. [Load the built manifest or XPI again](../getting-started/#load-a-development-build), or [install a Mozilla-signed package](../getting-started/#install-a-signed-package-permanently) for a persistent Firefox installation.
