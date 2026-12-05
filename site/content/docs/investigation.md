---
title: How iKanBot delivers video
weight: 10
---

**The tested series disclosed all 30 routes and their episode playlist addresses during page startup.** Selecting each route was unnecessary for discovery. The browser contacted the media hosts for the active stream separately. A listed address establishes where the player intends to start. Playback and subsequent requests establish whether it works and who delivers the video.

## The decisive observation

On December 5, 2026, I opened LibreWolf’s Network Monitor on the homepage, then navigated to a series page in a separate tab. I inspected the response before touching an alternate route.

| Stage | Observation | Implication |
| --- | --- | --- |
| Title document | The title loaded with a route-selection area, Video.js scripts, and iKanBot’s player script. The route count appeared as initialization completed. | Reading the original HTML alone misses the most direct evidence. |
| Initial catalog | A same-origin XHR to the path `/api/getResN` returned HTTP 200 and JSON. The viewer showed `data.list` with 30 entries indexed 0–29. The UI also showed 30 routes. | The page already had a catalog of alternatives while the default route was loading. |
| Route contents | All 30 previews contained `siteId`, an entry ID, and `resData`, a serialized list containing a provider flag and episode labels paired with URLs. Both records 0 and 29 already included episode-one and episode-two playlist addresses. | Candidate URLs can be grouped by title and episode before switching the visible player. |
| Actual traffic | The default stream fetched its playlist from one host. A media segment returned HTTP 200 from a different host on a nonstandard port. | A route’s advertised host and its observed video delivery host can differ. Preserve the port. |

Entries 1 and 22 advertised the same first-episode URL under different flags. Entry 3 advertised different hostnames for its first two episodes. Some records used zero-padded episode labels, repeated separators, or an extra provider suffix. A parser should preserve the original label and route, normalize only unambiguous episode numbers, and deduplicate checks by exact destination **within the selected episode**. No replay of the site request, credentials, or request parameters was needed to make these observations.

## Where the extension can read the addresses

A follow-up inspection of the rendered movie page found that the site copies episode addresses into its native controls. Inside `#lineContent`, a route’s `.line-res` list contained a div with `name="lineData"`, its episode text, and the HLS address in the `udata` attribute. This lets the extension read the current catalog after page load and click the same control on selection. Network and playback observations are still needed to establish that an address works.

## The player and the exact error

On a second video page, Inspector showed the native video element `video#ikanbot-player_html5_api.vjs-tech` inside the page’s `#player-wrap` and `#ikanbot-player` elements. Video.js 8.4.0 drove it directly in the title page. The element’s source was a browser-local `blob:` address. Network Monitor showed the player fetching HLS playlists and segments from external servers. The video on this title played without a provider iframe.

The Chinese message “视频因格式不支持或者服务器或网络的问题无法加载。” appeared together with Video.js error 4, `MEDIA_ERR_SRC_NOT_SUPPORTED`. The following observations explain why the player’s wording alone cannot diagnose a codec problem.

| Movie source | Evidence in LibreWolf |
| --- | --- |
| Initially selected route (number unconfirmed) | The playlist request returned 403. LibreWolf also reported a missing cross-origin response header. |
| 线路4 · HD中字 | The playlist request returned 403 and lacked the CORS allow-origin header. The player briefly showed Pause at 0:00, then displayed the Chinese error. |
| 线路21 · 720P | A request returned HTTP/2 403 after about 1.26 seconds, followed by player error 4. |
| 线路30 · 正片 | One host served the master and variant playlists and supplied the video segments. The playback clock advanced for ten seconds. |

For the first two routes the refusal occurred before decoding. The 403 gives the HTTP outcome, and the missing header explains why the page could not read that response across origins. The browser evidence does not identify the provider’s reason for refusing it. On route 30 a repeat visit took about 0.6 seconds for the master playlist and 2.9 seconds for the variant playlist, then reused cached segments. Those individual timings are observations, not estimates of cold-start performance.

## What the extension can promise

A confirmed entry means that video started on this device in this browsing context for the selected episode. It cannot guarantee later segments, continuous playback, audio quality, or future availability. The catalog finding is verified for the sampled series and the player structure for the sampled movie. Other titles or future site versions need runtime checks. [Video.js HTTP Streaming](https://github.com/videojs/http-streaming) and [Mozilla’s CORS explanation](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS/Errors/CORSMissingAllowOrigin) describe the underlying browser behavior.

## Implementation check

On December 5, 2026 the built page controller ran on the movie in a fresh LibreWolf 161.0.1 profile. It reported **29 distinct candidates** in the Movie group, verified **线路1 · 正片**, observed the playlist and media fragments on different hosts, and selected the result. The native player clock subsequently advanced. A route that failed earlier can work on a later visit, so saved failure decisions would be unreliable.

The live check exercised the compiled controller directly because LibreWolf's WebDriver interface declined navigation to the toolbar popup URL. A separate Firefox 152.0.6 test installed the packaged XPI and exercised the actual popup, a refused playlist, a slow competitor, successful HLS playback, native control selection, and adding and removing an optional site using local fixtures.
