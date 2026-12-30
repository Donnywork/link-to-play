// Each loader belongs to one attempt. Segment hosts are never inferred from tab traffic.
import Hls from 'hls.js';

function hostOf(url) {
  try { return new URL(url).host; } catch { return null; }
}
function finalHost(details) {
  return hostOf(details?.responseURL || details?.url);
}

export function isPlaylist(entry) {
  return /\.m3u8(?:[?#]|$)/i.test(entry.url) || /mpegurl/i.test(entry.type);
}

function createLoader(hosts, autoStartLoad) {
  if (!Hls.isSupported()) throw Error('HLS playback unavailable');
  const hls = new Hls({ autoStartLoad, enableWorker: false, maxBufferLength: 6, backBufferLength: 0 });
  hls.on(Hls.Events.MANIFEST_LOADED, (_, data) => {
    hosts.playlist = finalHost(data.networkDetails) || hostOf(data.url);
  });
  hls.on(Hls.Events.LEVEL_LOADED, (_, data) => {
    hosts.playlist = finalHost(data.networkDetails) || hosts.playlist;
  });
  hls.on(Hls.Events.FRAG_LOADED, (_, data) => {
    if (data.frag.type !== 'main' || data.frag.sn === 'initSegment') return;
    const host = finalHost(data.networkDetails);
    if (host && !hosts.media.includes(host)) hosts.media.push(host);
  });
  return hls;
}

function onFailure(fail) {
  return (_, data) => {
    const code = data.response?.code || data.networkDetails?.status;
    if (data.fatal || [401,403,404,410].includes(code))
      fail((code ? 'HTTP ' + code + ' · ' : '') + data.details);
  };
}

// Parse only the top-level playlist. Ownership passes to the verification queue
// on success so a signed URL doesn't have to be requested a second time.
export function screenPlaylist(entry, signal, budget) {
  return new Promise(resolve => {
    const hosts = { playlist: null, media: [] };
    let hls, finished = false;
    const end = outcome => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      signal.removeEventListener('abort', abort);
      hls?.off(Hls.Events.ERROR, failed);
      if (!outcome.hls) hls?.destroy();
      resolve(outcome);
    };
    const abort = () => end({ reason: 'Cancelled' });
    const failed = onFailure(reason => end({ reason }));
    const timer = setTimeout(() => end({ timedOut: true }), budget);
    if (signal.aborted) return abort();
    signal.addEventListener('abort', abort, { once: true });
    try {
      hls = createLoader(hosts, false);
      hls.on(Hls.Events.ERROR, failed);
      hls.once(Hls.Events.MANIFEST_PARSED, () => end({ hls, hosts }));
      hls.loadSource(entry.url);
    } catch (error) { end({ reason: error.message }); }
  });
}

function attach(video, entry, hosts, fail, prepared) {
  if (!isPlaylist(entry)) {
    video.src = entry.url;
    return () => { video.removeAttribute('src'); video.load(); };
  }
  const hls = prepared || createLoader(hosts, true);
  hls.on(Hls.Events.ERROR, onFailure(fail));
  try {
    hls.attachMedia(video);
    if (prepared) hls.startLoad();
    else hls.loadSource(entry.url);
  } catch (error) {
    hls.destroy();
    throw error;
  }
  return () => hls.destroy();
}

export function verify(entry, signal, existing, prepared, budget, allowPreview) {
  return new Promise(resolve => {
    const video = existing || document.createElement('video');
    const hosts = prepared?.hosts || { playlist: null, media: [] };
    let dispose, callback, previous, finished = false, preview = false;
    const end = (reason, flags) => {
      if (finished) return;
      finished = true;
      clearTimeout(timeout);
      signal.removeEventListener('abort', abort);
      video.removeEventListener('error', mediaError);
      if (callback !== undefined) video.cancelVideoFrameCallback(callback);
      if (!existing) { video.pause(); dispose?.(); video.remove(); }
      resolve({ reason, hosts, ...flags });
    };
    const abort = () => end('Cancelled');
    // A popup click may not activate the tab. If autoplay remains blocked,
    // seek only the muted probe and report decoded frames separately.
    function seekPreview() {
      if (!preview || previous === undefined || finished || video.seeking) return;
      try { video.currentTime = previous + 0.25; }
      catch (error) { end(error.message); }
    }
    function playbackError(error) {
      if (finished) return;
      if (error.name !== 'NotAllowedError') return end(error.message || error.name);
      if (!allowPreview || existing) return end('Playback blocked', { blocked: true });
      preview = true;
      video.preload = 'auto';
      seekPreview();
    }
    const mediaError = () => end('Media error ' + (video.error?.code || 'unknown'));
    const timeout = setTimeout(() => end('Timed out · retry available', { timedOut: true }), budget);
    if (signal.aborted) return abort();
    signal.addEventListener('abort', abort, { once: true });
    video.addEventListener('error', mediaError);
    try {
      if (!existing) {
        video.muted = true;
        video.playsInline = true;
        video.setAttribute('aria-hidden','true');
        // Keep a tiny rendered surface; a display:none video can suppress frame callbacks.
        video.style.cssText = 'position:fixed;left:0;bottom:0;width:2px;height:2px;opacity:.01;pointer-events:none';
        document.documentElement.append(video);
        dispose = attach(video, entry, hosts, end, prepared?.hls);
      }
      function frame(_, meta) {
        if (finished) return;
        if (previous !== undefined && meta.mediaTime > previous) return end(null, { preview });
        previous = meta.mediaTime;
        callback = video.requestVideoFrameCallback(frame);
        seekPreview();
      }
      callback = video.requestVideoFrameCallback(frame);
      if (!existing) video.play().catch(playbackError);
    } catch (error) { playbackError(error); }
  });
}

// Generic sites may expose only a media hyperlink. Give it a persistent player in the tab.
export function openViewer(entry) {
  const box = document.createElement('dialog');
  const video = document.createElement('video');
  const close = document.createElement('button');
  const message = document.createElement('span');
  video.controls = true;
  video.style.cssText = 'display:block;width:min(80vw,960px);max-height:76vh;background:black';
  close.textContent = 'Close player';
  box.append(video, close, message);
  document.body.append(box);
  let dispose;
  box.addEventListener('close', () => { video.pause(); dispose?.(); box.remove(); }, { once: true });
  close.onclick = () => box.close();
  box.showModal();
  try {
    dispose = attach(video, entry, { playlist:null, media:[] }, error => { message.textContent = error; });
    video.play().catch(async error => {
      if (error.name !== 'NotAllowedError') { message.textContent = 'Press Play in the video controls.'; return; }
      video.muted = true;
      try { await video.play(); message.textContent = 'Playing muted. Use the volume control to enable sound.'; }
      catch { message.textContent = 'Press Play in the video controls.'; }
    });
  } catch (e) { message.textContent = e.message; }
  return () => { if (box.open) box.close(); };
}
