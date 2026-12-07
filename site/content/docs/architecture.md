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
| Page controller | Keep scan state independent of the popup. Scope results to the current URL, document and episode. Start at most two workers and cancel their pending work on a replacement scan, route selection, or playback. |
| Playback verifier | Observe the matching active video when identifiable. Otherwise create a small muted video with its own HLS loader, or use native progressive playback. Require successive frames with advancing media timestamps. Release media and network resources on completion. |
| Result view | Publish verified buttons during the scan; existing buttons stay in place. Report refusals, player errors, autoplay constraints and timeouts in diagnostics. |
| Handoff | Reuse a matching active video, click the matching iKanBot control, or open the selected generic source in a local in-page player. Normal site and browser playback policies still apply. |

The probe has a 16-second startup budget. Each HLS loader reports its own playlist and fragment responses. The UI distinguishes the advertised host, final observed playlist host, and observed main-stream segment hosts. Active-player observation and native playback can confirm frames without exposing network response hosts. Those fields remain unobserved. Probes run with the page’s origin, resource policies and network context. They do not change request headers or disable CORS.

The popup samples state every quarter second while open. The document owns the scan, so closing the popup allows it to continue. Reloading the document discards the state. Two routes with the same URL within an episode share a probe and keep both route labels. Query parameters remain part of the identity; display strings contain only the hostname and port.

## Boundaries

Verification covers startup in the current browser. A host can expire, redirect differently on replay, or fail on a later segment. Native iKanBot handoff asks the site to play the verified address, which can require a fresh request. Muted autoplay or background-tab throttling can also prevent verification. Custom sites are opt-in and discovery is limited to accessible controls in the top document. The Firefox integration test uses local fixtures so provider availability cannot determine whether the build passes.
