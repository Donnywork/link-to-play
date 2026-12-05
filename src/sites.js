import { isIkanbot, sitePattern } from './discovery.js';
const $ = id => document.getElementById(id);
async function render() {
  const { origins } = await browser.permissions.getAll();
  $('list').replaceChildren();
  for (const origin of origins || []) {
    if (origin === '*://*.ikanbot.com/*') continue;
    const li = document.createElement('li');
    const del = document.createElement('button');
    del.textContent = 'Remove';
    del.onclick = async () => { await browser.permissions.remove({ origins:[origin] }); await render(); };
    li.append(origin + ' ', del);
    $('list').append(li);
  }
}
document.querySelector('form').onsubmit = async event => {
  event.preventDefault();
  try {
    const origin = sitePattern($('host').value);
    if (isIkanbot(new URL(origin.replace('*:', 'https:')).hostname)) throw Error('iKanBot is already supported.');
    const ok = await browser.permissions.request({ origins:[origin] });
    $('message').textContent = ok ? 'Site enabled.' : 'Permission was declined.';
    if (ok) $('host').value = '';
    await render();
  } catch (e) { $('message').textContent = e.message; }
};
render();
