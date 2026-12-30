---
title: Play your first video
weight: 2
guideIcon: circle-play
description: Choose an episode, check its sources, and start watching.
---
1. Open an iKanBot title and choose **Link to Play** from the browser’s **Extensions** menu. You can leave the page’s route buttons alone.
2. Choose **Find playable sources**. If the routes are still loading, the extension waits up to 15 seconds, then checks the page’s selected episode or the first one listed. To choose a different episode, use the **Episode** dropdown and start a new search.
3. Keep the video tab visible. You can close and reopen the popup to see progress. If you see **Playback blocked**, click **Verify playback** in the same popup. Your search continues without selecting a route on the page.
4. Select a **▶** result as soon as it appears. Link to Play stops the other checks and opens that route in the page’s player. If the video stays paused, press **Play** in the player.

## Read a result

A **playable** source started playing during the check. **Frames decoded** means autoplay stayed blocked, but the browser displayed two frames at different points in the video while paused. You can select either result. You may need to press **Play** in the page’s player.

The route label identifies the choice on the page. The details below it show where the video came from.

| Label | What it tells you |
| --- | --- |
| Source | The host in the link supplied by the page. |
| Playlist | The host that served the playlist, when the check could observe it. |
| Media | The host or hosts that delivered video segments. “Unobserved” means playback started without revealing the delivery host to the extension. |

A verified source can still stall later. Open the extension again and choose another result, or select **Check again** for a fresh scan.

[Manage supported sites](../sites/) · [Troubleshoot playback](../troubleshooting/)
