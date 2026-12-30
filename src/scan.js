import { isPlaylist, screenPlaylist, verify } from './playback.js';

const PLAYLIST_LIMIT = 20;
const PLAYER_LIMIT = 6;
const PLAYLIST_MS = 3000;
const PLAYBACK_MS = 5000;

// Keep the two queues independent. A parsed playlist can start playing while
// other hosts are still connecting. Bound the backlog of unconsumed loaders.
export function scanSources(items, signal, activeVideo, onDone) {
  const pending = [], ready = [], direct = [];
  let screening = 0, playing = 0;
  for (const item of items) {
    const video = activeVideo(item.entry);
    if (video && !video.paused) ready.push({ item });
    else if (isPlaylist(item.entry)) pending.push(item);
    else direct.push({ item });
  }

  function release() {
    for (const job of ready) job.prepared?.hls.destroy();
    ready.length = 0;
  }
  signal.addEventListener('abort', release, { once: true });

  async function screen(item) {
    screening++;
    item.status = 'screening';
    const result = await screenPlaylist(item.entry, signal, PLAYLIST_MS);
    screening--;
    if (signal.aborted) return result.hls?.destroy();
    if (result.reason) {
      item.status = 'unavailable';
      item.reason = result.reason;
    } else {
      item.status = 'ready';
      ready.push({ item, prepared: result });
    }
    pump();
  }

  async function check({ item, prepared }) {
    playing++;
    item.status = 'checking';
    const video = activeVideo(item.entry);
    const existing = video && !video.paused ? video : null;
    if (existing) prepared?.hls.destroy();
    const result = await verify(item.entry, signal, existing, existing ? null : prepared, PLAYBACK_MS);
    playing--;
    if (signal.aborted) return;
    if (existing && activeVideo(item.entry) !== existing) result.reason = 'Player source changed';
    item.status = result.reason ? 'unavailable' : result.preview ? 'decoded' : 'verified';
    item.reason = result.reason;
    item.hosts = result.hosts;
    pump();
  }

  function pump() {
    if (signal.aborted) return;
    while (playing < PLAYER_LIMIT && (ready.length || direct.length))
      check(ready.shift() || direct.shift());
    while (pending.length && screening + ready.length < PLAYLIST_LIMIT)
      screen(pending.shift());
    if (!playing && !screening && !pending.length && !ready.length && !direct.length) {
      signal.removeEventListener('abort', release);
      onDone();
    }
  }
  pump();
}
