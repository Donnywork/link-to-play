// Exercise the shipped ZIP in a temporary Chrome profile.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import puppeteer from 'puppeteer-core';
import { startFixture } from './media-fixture.mjs';

const dir = await mkdtemp(join(tmpdir(), 'link-to-play-chrome-'));
let browser, server;
try {
  const { version } = JSON.parse(await readFile('extension/manifest.json', 'utf8'));
  const unpacked = join(dir, 'extension');
  execFileSync('unzip', ['-q', resolve('artifacts', 'link-to-play-' + version + '-chrome.zip'), '-d', unpacked]);
  const fixture = await startFixture(dir);
  server = fixture.server;
  browser = await puppeteer.launch({
    executablePath: process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true, pipe: true, enableExtensions: true,
    args: ['--host-resolver-rules=MAP fixture.ikanbot.com 127.0.0.1', '--no-proxy-server']
  });
  const extension = await browser.installExtension(unpacked);
  assert.equal(extension.name, 'Link to Play');
  const tab = await browser.newPage();
  const port = server.address().port;
  await tab.goto('http://fixture.ikanbot.com:' + port + '/title');
  await tab.bringToFront();
  await extension.triggerAction(tab);
  const popupURL = 'chrome-extension://' + extension.id + '/popup.html';
  const target = await browser.waitForTarget(t => t.url() === popupURL);
  const popup = await target.asPage();
  await popup.waitForFunction(() => document.querySelector('#status').textContent.includes('3 sources'));
  await popup.click('#find');
  await popup.waitForSelector('#results button', { timeout: 20000 });
  const result = await popup.$eval('#results', el => el.textContent);
  assert.match(result, /线路2/);
  assert.ok(result.includes('Playlist: 127.0.0.1:' + port), result);
  assert.ok(result.includes('Media: localhost:' + port), result);
  assert.match(await popup.$eval('#failed', el => el.textContent), /HTTP 403/);
  await popup.click('#results button');
  await tab.waitForFunction(() => document.body.dataset.picked === '第01集');
  assert.ok(!fixture.hits.includes('/other.m3u8'));
  console.log('PASS: Chrome ZIP installation, toolbar popup, source discovery, verified HLS playback and route selection');

  await tab.goto('http://localhost:' + port + '/generic');
  await extension.triggerAction(tab);
  const optionalTarget = await browser.waitForTarget(t => t.url() === popupURL && t !== target);
  const optionalPopup = await optionalTarget.asPage();
  await optionalPopup.waitForSelector('#enable', { visible: true });
  await optionalPopup.click('#sites');
  const settings = await browser.waitForTarget(t => t.url().endsWith(extension.id + '/sites.html'));
  const options = await settings.asPage();
  assert.equal(await options.evaluate(() => chrome.permissions.contains({ origins: ['*://localhost/*'] })), false);
  console.log('PASS: additional site requires opt-in and Manage sites opens Chrome settings');
} finally {
  await browser?.close();
  server?.closeAllConnections();
  server?.close();
  await rm(dir, { recursive: true, force: true });
}
