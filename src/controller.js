import { discover, isIkanbot, episodeKey } from './discovery.js';
import { openViewer } from './playback.js';
import { scanSources } from './scan.js';

(() => {
  const slot = '__linkToPlay_v1';
  if (window[slot]) return;
  const builtin = isIkanbot(location.hostname);
  let url = location.href, episode, results = [], running = false, run, closeViewer;
  let nextId = 0, prompt, waiting = false, expired = false;

  function stop() {
    run?.abort();
    run = undefined;
    running = waiting = expired = false;
    prompt?.remove();
    prompt = undefined;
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
      canWait: builtin, blocked: !!prompt,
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

  function requestGesture(resume) {
    prompt = document.createElement('button');
    prompt.type = 'button';
    prompt.textContent = 'Link to Play · Verify playback';
    prompt.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:2147483647;cursor:pointer;background:#155c50;color:white;padding:12px 18px;font:600 16px system-ui;border:2px solid white;border-radius:8px';
    prompt.onclick = event => {
      if (!event.isTrusted || event.currentTarget !== prompt) return;
      if (url !== location.href) return reset();
      prompt.remove();
      prompt = undefined;
      resume();
    };
    document.documentElement.append(prompt);
  }

  function start(wanted) {
    const found = catalog();
    stop();
    results = [];
    episode = wanted || found.selected;
    const controller = run = new AbortController();
    const signal = controller.signal;
    running = true;

    function begin({ groups, selected }) {
      const key = episode || selected;
      const entries = groups.get(key);
      if (!entries?.size) return false;
      waiting = false;
      episode = key;
      results = [...entries.values()].map(entry => ({ id: ++nextId, entry, status: 'waiting' }));
      scanSources(results, signal, activeVideo, requestGesture, () => { running = false; });
      return true;
    }

    if (!begin(found)) {
      if (!builtin) { stop(); throw Error('No sources for this episode.'); }
      // The site renders its catalog asynchronously. Keep waiting even if the popup closes.
      waiting = true;
      const deadline = Date.now() + 15000;
      const timer = setInterval(() => {
        if (url !== location.href) return reset();
        if (begin(catalog())) clearInterval(timer);
        else if (Date.now() >= deadline) {
          stop();
          expired = true;
        }
      }, 250);
      signal.addEventListener('abort', () => clearInterval(timer), { once: true });
    }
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
