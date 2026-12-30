---
title: Extension architecture
weight: 20
---

## Discovery and permissions

Link to Play is a Manifest V3 extension for Chrome, Firefox, and LibreWolf. Opening its toolbar popup on an enabled page injects the locally bundled controller into the main document. The built-in match pattern `*://*.ikanbot.com/*` covers the apex and nested subdomains. An optional site grant covers one exact hostname across HTTP and HTTPS. The extension requests it from a user gesture. The options page lists grants and supports removal.

The site’s initial JSON catalog supplies the route destinations described in the [investigation](../investigation/). Live DOM inspection subsequently confirmed that the rendered controls retain those same destinations: on the sampled movie, the control was a div with `name="lineData"` and a `udata` playlist attribute under `#lineContent .line-res`. This makes the rendered DOM sufficient for on-demand discovery even when the popup opens well after startup. No blocking network listener, catalog re-fetch, or cross-origin extension fetch is needed.

## Data flow

| Component | Responsibility |
| --- | --- |
| Popup and site settings | Check the active origin, request optional access, select an episode, display incremental results and dispatch playback to the bound document. |
| Site adapter | Read each route group and its episode controls, normalize unambiguous episode numbers, and group aliases of the exact URL. On optional sites, inspect video elements, source elements, and direct media links in the main document. |
| Page controller | Keep scan state independent of the popup. Scope results to the current URL, document and episode. Enforce one 15-second limit including any wait for iKanBot routes. Cancel pending work on stop, replacement scan, episode change, route selection, playback or page exit. |
| Search scheduler | Screen up to 20 HLS playlists concurrently and feed responsive ones to six playback slots. Active videos and progressive links skip playlist screening. |
| Playback verifier | Observe the matching active video when identifiable. Otherwise create a small muted video with its own HLS loader, or use native progressive playback. Require successive frames with advancing media timestamps. Release media and network resources on completion. |
| Result view | Publish verified buttons during the scan; existing buttons stay in place. Show refusals, player errors and timeouts in diagnostics. Display the time left and label results from paused frame checks. |
| Handoff | Reuse a matching active video, click the matching iKanBot control, or open the selected generic source in a local in-page player. Normal site and browser playback policies still apply. |

## Scheduling and playback

The scheduler loads the top-level HLS playlist with automatic streaming disabled. As soon as the playlist parses, the same loader can attach to a muted video and begin loading segments. The queue limits how many parsed playlists can wait in memory. A successful playlist response alone never qualifies as playable.

Each source gets up to 3 seconds for the initial playlist and up to 5 seconds for advancing frames. A failure or timeout frees the slot for the next candidate. Search probes disable HLS request retries. Normal playback keeps its recovery settings.

A single 15-second timer starts when the search begins, including any wait for routes. At the deadline the controller aborts outstanding requests, destroys queued loaders and releases the temporary videos. Completed results remain selectable. The popup reports unfinished sources separately from completed checks. **Check again** starts a new search.

When `play()` rejects with `NotAllowedError`, the verifier automatically switches to a paused frame check on the same muted video. The queue continues without a second click or a new playlist request.

The verifier waits for a decoded video frame, seeks ahead a quarter second and requires another frame with a later media timestamp. It never seeks the page’s own player. The popup labels these selectable results **Frames decoded**. Only a successful playback check earns the **playable** label.

## Host reporting and scan state

Each HLS loader reports its own playlist and fragment responses. The UI distinguishes the advertised host, final observed playlist host, and observed main-stream segment hosts. Active-player observation and native playback can confirm frames without exposing network response hosts. Those fields remain unobserved. Probes run with the page’s origin, resource policies and network context. They do not change request headers or disable CORS.

The popup samples state every quarter second while open. The document owns the scan, so closing the popup allows it to continue. Reloading the document discards the state. Two routes with the same URL within an episode share a probe and keep both route labels. Query parameters remain part of the identity; display strings contain only the hostname and port.

## Boundaries

Playback verification covers startup in the current browser. A paused frame check confirms decoding only. A host can expire, redirect differently on replay, or fail on a later segment. Native iKanBot handoff asks the site to play the verified address, which can require a fresh request. Muted autoplay or background-tab throttling can also prevent verification. Custom sites are opt-in and discovery is limited to accessible controls in the top document. The Chrome and Firefox integration tests use local fixtures so provider availability cannot determine whether the build passes.
