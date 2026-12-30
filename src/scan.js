import { isPlaylist, screenPlaylist, verify } from './playback.js';

const PLAYLIST_LIMIT = 12;
const PLAYER_LIMIT = 4;
const RETRY_MS = 16000;

// Keep the two queues independent. A parsed playlist can start playing while
// other hosts are still connecting. Bound the backlog of unconsumed loaders.
export function scanSources(items, signal, activeVideo, onBlocked, onDone) {
  const pending = [], ready = [], direct = [], slow = [];
  let screening = 0, playing = 0, blocked = false, generation = 0;
  for (const item of items) {
    const video = activeVideo(item.entry);
    if (video && !video.paused) ready.unshift({ item });
    else if (isPlaylist(item.entry)) pending.push({ item });
    else direct.push({ item });
  }

  function release() {
    for (const job of ready) job.prepared?.hls.destroy();
    ready.length = 0;
  }
  signal.addEventListener('abort', release, { once: true });

  async function screen({ item, retry }) {
    screening++;
    item.status = 'screening';
    const result = await screenPlaylist(item.entry, signal, retry ? RETRY_MS : 3000);
    screening--;
    if (signal.aborted) return result.hls?.destroy();
    if (result.timedOut && !retry) {
      item.status = 'waiting';
      pending.push({ item, retry: true });
    } else if (result.reason || result.timedOut) {
      item.status = 'unavailable';
      item.reason = result.reason || 'Playlist timed out · retry available';
    } else {
      item.status = 'ready';
      ready.push({ item, prepared: result });
    }
    pump();
  }

  async function check({ item, prepared, retry }) {
    playing++;
    const attempt = generation;
    item.status = 'checking';
    const video = activeVideo(item.entry);
    const existing = video && !video.paused ? video : null;
    if (existing) prepared?.hls.destroy();
    const result = await verify(item.entry, signal, existing, existing ? null : prepared,
      retry ? RETRY_MS : 5000, attempt > 0);
    playing--;
    if (signal.aborted) return;
    if (result.blocked) {
      item.status = 'ready';
      ready.unshift({ item, retry });
      if (!blocked && attempt === generation) {
        blocked = true;
        // An earlier attempt may still reject after the popup resumes the scan.
        onBlocked(() => {
          generation++;
          blocked = false;
          pump();
        });
      }
    } else if (result.timedOut && !retry) {
      item.status = 'waiting';
      slow.push({ item, retry: true });
    } else {
      if (existing && activeVideo(item.entry) !== existing) result.reason = 'Player source changed';
      item.status = result.reason ? 'unavailable' : result.preview ? 'decoded' : 'verified';
      item.reason = result.reason;
      item.hosts = result.hosts;
    }
    pump();
  }

  function pump() {
    if (signal.aborted) return;
    while (!blocked && playing < PLAYER_LIMIT && (ready.length || direct.length || slow.length))
      check(ready.shift() || direct.shift() || slow.shift());
    while (pending.length && screening + ready.length < PLAYLIST_LIMIT)
      screen(pending.shift());
    if (!playing && !screening && !pending.length && !ready.length && !direct.length && !slow.length) {
      signal.removeEventListener('abort', release);
      onDone();
    }
  }
  pump();
}
