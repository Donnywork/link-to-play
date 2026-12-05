import { discover, isIkanbot, episodeKey } from './discovery.js';
import { verify, openViewer } from './playback.js';

(() => {
  const slot = '__linkToPlay_v1';
  if (window[slot]) return;
  const builtin = isIkanbot(location.hostname);
  let url = location.href, episode, results = [], running = false, run, closeViewer;
  let nextId = 0;

  function stop() {
    run?.abort();
    run = undefined;
    running = false;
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
      episode: current, episodes: [...groups.keys()], running,
      count: groups.get(current)?.size || 0,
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
    const { groups, selected } = catalog();
    const entries = groups.get(wanted || selected);
    if (!entries?.size) throw Error('No sources for this episode. Wait for the page to load and retry.');
    stop();
    episode = wanted || selected;
    const controller = run = new AbortController();
    const signal = controller.signal;
    results = [...entries.values()].map(entry => ({ id: ++nextId, entry, status: 'waiting' }));
    const queue = results.slice().sort((a,b) => Number(!!activeVideo(b.entry)) - Number(!!activeVideo(a.entry)));
    running = true;
    async function worker() {
      while (!signal.aborted && queue.length) {
        const item = queue.shift();
        item.status = 'checking';
        const active = activeVideo(item.entry);
        const outcome = await verify(item.entry, signal, active && !active.paused ? active : null);
        if (signal.aborted) break;
        if (active && !active.paused && activeVideo(item.entry) !== active)
          outcome.reason = 'Player source changed';
        item.status = outcome.reason ? 'unavailable' : 'verified';
        item.reason = outcome.reason;
        item.hosts = outcome.hosts;
      }
    }
    Promise.all([worker(), worker()]).finally(() => { if (run === controller) running = false; });
    return state();
  }

  function play(id) {
    catalog();
    const item = results.find(row => row.id === id && row.status === 'verified');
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
