---
title: Implementation plan
weight: 25
---

1. **Capture and normalize candidates.** On ikanbot.com and its subdomains, read the catalog destinations retained by the rendered route controls. Parse route and episode records, retain aliases, and validate destinations. On extra sites explicitly enabled by the user, discover standard media elements and direct media links.
2. **Verify playback.** Screen up to 20 playlists concurrently and verify up to six videos at once in the page’s origin. Skip automatic retries and stop unfinished checks at the 15-second deadline. If autoplay is blocked, automatically check for decoded frames while paused. Publish each success as soon as video frames advance. Track the playlist and media delivery hosts separately, preserve ports, and cancel checks on playback, navigation, or episode change.
3. **Deliver the user flow.** Provide a toolbar dropdown with episode selection, progress, confirmed sources, failure details, and one-click playback. Request optional permissions one site at a time and support removal.
4. **Test and package.** Exercise real browser playback with local fixtures, including failed and working sources. Verify permission boundaries, packaging, documentation, and Apache license files before committing on main.
