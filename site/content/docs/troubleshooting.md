---
title: Troubleshoot playback
weight: 4
guideIcon: life-ring
icon: fa-solid fa-life-ring
description: Get help with missing sources, failed checks, or a paused player.
---
## Waiting for routes

On iKanBot, open the title itself and select **Find playable sources**. The 15-second search limit includes the wait for the episode list. If it times out, check that the page has loaded its numbered routes and try again.

On another site, [enable the video’s hostname](../sites/) first. The extension can discover direct media in the main page. Video inside a cross-origin frame or a custom player may be inaccessible.

## What does “Frames decoded” mean?

When the browser blocks autoplay, Link to Play automatically checks whether it can decode two frames while paused. Select a **Frames decoded** result as usual. If the player stays paused, press **Play**. You can leave your browser’s autoplay settings unchanged.

## Sources appear but none play

Expand **Unavailable sources** to see the reason for each failed check.

- **Timed out** — keep the tab visible and select **Check again** once the current scan finishes. Playlists have up to 3 seconds to respond and video frames have up to 5 seconds to advance. Slow sources may work on a later search.
- **Unfinished** — the 15-second search limit was reached. Some sources may still have been waiting for a free slot. You can play any result already listed.
- **HTTP 403** — the host refused the request. Try another route for the same episode.
- **Media error** — try another result. If the page’s own player also fails, that route may be unavailable.

## The player opened but stayed paused

Press **Play** in the video controls. Your browser may require a click before playback starts. If the video starts and later stops, open Link to Play again and try another verified source.

## The extension disappeared after a restart

Temporary add-ons are removed when the browser restarts. [Load the built manifest or XPI again](../getting-started/#load-a-development-build), or [install a Mozilla-signed package](../getting-started/#install-a-signed-package-permanently) for a persistent Firefox installation.
