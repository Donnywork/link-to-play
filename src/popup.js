import { extensionApi } from './extension-api.js';
import { isIkanbot, sitePattern } from './discovery.js';
const $ = id => document.getElementById(id);
let tab, origin, timer, signature, documentId, version = 0, busy = false, polling = false;
const api = extensionApi.scripting;
function status(s) { $('status').textContent = s; }
async function command(method, arg) {
  const [reply] = await api.executeScript({
    target:{ tabId:tab.id }, world:'MAIN',
    func:(key, op, value) => {
      const controller = window.__linkToPlay_v1;
      if (!controller || controller.documentKey !== key) throw Error('Page changed. Reopen Link to Play.');
      return controller[op](value);
    }, args:[documentId, method, arg ?? null]
  });
  if (!reply || reply.error) throw Error(reply?.error?.message || 'Page changed. Reopen Link to Play.');
  return reply.result;
}
function render(s) {
  const json = JSON.stringify(s);
  if (signature === json) return;
  signature = json;
  const episode = $('episode');
  if (JSON.stringify([...episode.options].map(o=>o.value)) !== JSON.stringify(s.episodes)) {
    episode.replaceChildren(...s.episodes.map(name => new Option(name,name)));
  }
  if (s.episode) episode.value = s.episode;
  episode.disabled = !s.episodes.length;
  $('find').disabled = (!s.count && !s.canWait) || s.running;
  $('find').textContent = s.running ? 'Checking…' : s.results.length ? 'Check again' : 'Find playable sources';
  $('stop').hidden = !s.running;
  const good = s.results.filter(x=>x.status === 'verified' || x.status === 'decoded');
  const summary = good.some(x => x.status === 'decoded')
    ? good.length + (good.length === 1 ? ' source ready' : ' sources ready')
    : good.length + ' playable';
  const failed = s.results.filter(x=>x.status === 'unavailable' || x.status === 'unfinished');
  const unfinished = failed.filter(x => x.status === 'unfinished').length;
  const progress = unfinished ? unfinished + ' unfinished at 15s limit' :
    (good.length + failed.length) + '/' + s.count + ' checked' + (s.running ? ' · ' + s.secondsLeft + 's left' : '');
  status(s.waiting ? 'Waiting for episode routes to load…' :
    !s.count && s.expired ? 'Episode routes did not load. Try again on a title page.' :
    !s.count && s.canWait ? 'Waiting for routes. You can start a search now.' :
    !s.count ? 'No supported sources found on this page.' :
    s.results.length ? summary + ' · ' + progress :
    s.count + ' sources available to check.');
  const rows = $('results');
  // Keep previously published buttons in place as slower candidates finish.
  for (const button of [...rows.children]) if (!good.some(x=>String(x.id) === button.dataset.id)) button.remove();
  for (const x of good) {
    if ([...rows.children].some(el=>el.dataset.id === String(x.id))) continue;
    const button = document.createElement('button');
    button.className = 'source'; button.dataset.id = x.id;
    const info = document.createElement('small');
    info.textContent = 'Source: ' + x.advertised + (x.hosts.playlist ? ' · Playlist: ' + x.hosts.playlist : '')
      + ' · Media: ' + (x.hosts.media.join(', ') || 'unobserved');
    button.append('▶ ' + x.label, info);
    if (x.status === 'decoded') {
      const hint = document.createElement('small');
      hint.textContent = 'Frames decoded. Press Play if the video stays paused.';
      button.append(hint);
    }
    button.onclick = () => action(async()=>{ await command('play',x.id); window.close(); });
    rows.append(button);
  }
  $('failed').replaceChildren(...failed.map(x => {
    const li = document.createElement('li');
    li.textContent = x.label + ' · ' + x.advertised + ' · ' + x.reason;
    return li;
  }));
  $('diagnostics').hidden = !failed.length;
}
async function action(fn) {
  if (busy) return;
  busy = true;
  version++;
  try { await fn(); } catch (e) { status(e.message); }
  finally { busy = false; }
}
async function refresh() { render(await command('state')); }
async function poll() {
  if (busy || polling) return;
  const requested = version;
  polling = true;
  try {
    const next = await command('state');
    if (requested === version) render(next);
  } catch (e) { clearInterval(timer); status(e.message); }
  finally { polling = false; }
}
async function connect() {
  await api.executeScript({ target:{tabId:tab.id}, world:'MAIN', files:['controller.js'] });
  const [identity] = await api.executeScript({ target:{tabId:tab.id}, world:'MAIN', func:() => window.__linkToPlay_v1?.documentKey });
  documentId = identity?.result;
  if (!documentId) throw Error('Cannot access this page.');
  $('enable').hidden = true; $('scan').hidden = false;
  await refresh();
  clearInterval(timer);
  timer = setInterval(poll, 250);
}
$('enable').onclick = () => action(async()=>{
  if (await extensionApi.permissions.request({origins:[origin]})) await connect();
  else status('Site access was declined.');
});
$('find').onclick = () => action(async()=>render(await command('start', $('episode').value)));
$('stop').onclick = () => action(async()=>{ await command('stop'); await refresh(); });
$('episode').onchange = () => action(async()=>render(await command('select',$('episode').value)));
$('sites').onclick = () => extensionApi.runtime.openOptionsPage();
addEventListener('pagehide',()=>clearInterval(timer));
action(async()=>{
  [tab] = await extensionApi.tabs.query({ active:true, currentWindow:true });
  if (!tab?.url || !/^https?:\/\//i.test(tab.url)) return status('Open a video page to check its sources.');
  origin = sitePattern(tab.url);
  const host = new URL(tab.url).hostname;
  const permissions = await extensionApi.permissions.getAll();
  if ((isIkanbot(host) && await extensionApi.permissions.contains({ origins:['*://*.ikanbot.com/*'] })) || permissions.origins?.includes(origin)) await connect();
  else {
    status(isIkanbot(host) ? 'Allow access to check sources on this site.' : 'Enable best-effort video discovery on ' + host + '.');
    $('enable').hidden = false;
  }
});
