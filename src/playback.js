// Each loader belongs to one attempt. Segment hosts are never inferred from tab traffic.
import Hls from 'hls.js';

function hostOf(url) {
  try { return new URL(url).host; } catch { return null; }
}
function finalHost(details) {
  return hostOf(details?.responseURL || details?.url);
}

export function attach(video, entry, hosts, fail) {
  if (!/\.m3u8(?:[?#]|$)/i.test(entry.url) && !/mpegurl/i.test(entry.type)) {
    video.src = entry.url;
    return () => { video.removeAttribute('src'); video.load(); };
  }
  if (!Hls.isSupported()) throw Error('HLS playback unavailable');
  const hls = new Hls({ enableWorker: false, maxBufferLength: 6, backBufferLength: 0 });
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
  hls.on(Hls.Events.ERROR, (_, data) => {
    const code = data.response?.code || data.networkDetails?.status;
    if (data.fatal || [401,403,404,410].includes(code))
      fail((code ? 'HTTP ' + code + ' · ' : '') + data.details);
  });
  hls.attachMedia(video);
  hls.loadSource(entry.url);
  return () => hls.destroy();
}

export function verify(entry, signal, existing) {
  return new Promise(resolve => {
    const video = existing || document.createElement('video');
    const hosts = { playlist: null, media: [] };
    let dispose, callback, previous, finished = false;
    const end = reason => {
      if (finished) return;
      finished = true;
      clearTimeout(timeout);
      signal.removeEventListener('abort', abort);
      video.removeEventListener('error', mediaError);
      if (callback !== undefined) video.cancelVideoFrameCallback(callback);
      if (!existing) { video.pause(); dispose?.(); video.remove(); }
      resolve({ reason, hosts });
    };
    const abort = () => end('Cancelled');
    const mediaError = () => end('Media error ' + (video.error?.code || 'unknown'));
    const timeout = setTimeout(() => end('Timed out · retry available'), 16000);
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
        dispose = attach(video, entry, hosts, end);
      }
      function frame(_, meta) {
        if (finished) return;
        if (previous !== undefined && meta.mediaTime > previous) return end(null);
        previous = meta.mediaTime;
        callback = video.requestVideoFrameCallback(frame);
      }
      callback = video.requestVideoFrameCallback(frame);
      if (!existing) video.play().catch(e => end(e.name === 'NotAllowedError' ? 'Playback needs a user gesture' : e.name));
    } catch (e) { end(e.message); }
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
