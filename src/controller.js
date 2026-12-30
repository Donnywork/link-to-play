import { discover, isIkanbot, episodeKey } from './discovery.js';
import { openViewer } from './playback.js';
import { scanSources } from './scan.js';

(() => {
  const slot = '__linkToPlay_v1';
  if (window[slot]) return;
  const builtin = isIkanbot(location.hostname);
  let url = location.href, episode, results = [], running = false, run, closeViewer;
  const SEARCH_MS = 15000;
  let deadline, nextId = 0, waiting = false, expired = false;

  function stop() {
    run?.abort();
    run = undefined;
    running = waiting = expired = false;
  }
  function reset() {
    stop(); closeViewer?.(); results = []; episode = undefined; url = location.href;
  }
  addEventListener('pagehide', reset);
  // A native episode/route selection overrides the scan, including late probe completions.
  document.addEventListener('click', e => {
    const control = e.target.closest?.('#lineContent .line-res [udata]');
    if (control && e.isTrusted) { reset(); episode = episodeKey(control.textContent.trim()); }
  }, true);

  function catalog() {
    if (url !== location.href) reset();
    const found = discover(document, builtin);
    if (builtin) {
      const activeURL = window.videojs?.getPlayer?.('ikanbot-player')?.currentSource?.()?.src;
      for (const [key, entries] of found.groups) {
        if (entries.has(activeURL)) { found.selected = key; break; }
      }
    }
    return found;
  }
  function state() {
    const { groups, selected } = catalog();
    const current = episode || selected;
    return {
      episode: current, episodes: [...groups.keys()], running, waiting, expired,
      canWait: builtin, secondsLeft: running ? Math.max(0, Math.ceil((deadline - performance.now()) / 1000)) : 0,
      count: results.length || groups.get(current)?.size || 0,
      results: results.map(({ id, entry, status, hosts, reason }) => ({
        id, label: entry.labels.join(' / '), advertised: new URL(entry.url).host, status, hosts, reason
      }))
    };
  }
  function activeVideo(entry) {
    if (builtin) {
      const player = window.videojs?.getPlayer?.('ikanbot-player');
      if (player?.currentSource?.()?.src !== entry.url) return null;
      return document.querySelector('#ikanbot-player video');
    }
    return entry.controls.map(el => el.closest('video')).find(v => v?.currentSrc === entry.url);
  }

  function start(wanted) {
    const found = catalog();
    stop();
    results = [];
    episode = wanted || found.selected;
    const controller = run = new AbortController();
    const signal = controller.signal;
    running = true;
    // One budget covers delayed route discovery, queued work and active probes.
    deadline = performance.now() + SEARCH_MS;
    const timeout = setTimeout(() => {
      stop();
      expired = true;
      for (const item of results) {
        if (['waiting', 'screening', 'ready', 'checking'].includes(item.status)) {
          item.reason = item.status === 'waiting' ? 'Search timed out before this check began' : 'Search timed out';
          item.status = 'unfinished';
        }
      }
    }, SEARCH_MS);
    signal.addEventListener('abort', () => clearTimeout(timeout), { once: true });

    function begin({ groups, selected }) {
      const key = episode || selected;
      const entries = groups.get(key);
      if (!entries?.size) return false;
      waiting = false;
      episode = key;
      results = [...entries.values()].map(entry => ({ id: ++nextId, entry, status: 'waiting' }));
      scanSources(results, signal, activeVideo, stop);
      return true;
    }

    if (!begin(found)) {
      if (!builtin) { stop(); throw Error('No sources for this episode.'); }
      // The site renders its catalog asynchronously. Keep waiting even if the popup closes.
      waiting = true;
      const timer = setInterval(() => {
        if (url !== location.href) return reset();
        if (begin(catalog())) clearInterval(timer);
      }, 250);
      signal.addEventListener('abort', () => clearInterval(timer), { once: true });
    }
    return state();
  }

  function play(id) {
    catalog();
    const item = results.find(row => row.id === id && ['verified', 'decoded'].includes(row.status));
    if (!item) throw Error('This result expired. Scan again.');
    stop();
    closeViewer?.();
    const entry = item.entry;
    const active = activeVideo(entry);
    if (active && active.isConnected) {
      active.scrollIntoView({ block: 'center' });
      active.play().catch(() => { active.controls = true; });
      return;
    }
    if (builtin) {
      const control = entry.controls.find(el => el.isConnected && el.getAttribute('udata') === entry.url)
        || [...(discover(document,true).groups.get(episode)?.get(entry.url)?.controls || [])][0];
      if (!control) throw Error('The route changed. Scan again.');
      control.click();
      document.querySelector('#ikanbot-player')?.scrollIntoView({ block: 'center' });
      return;
    }
    closeViewer = openViewer(entry);
  }
  window[slot] = { documentKey: Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-'), state, start, stop, play, select(value) { stop(); results = []; episode = value; return state(); } };
})();
