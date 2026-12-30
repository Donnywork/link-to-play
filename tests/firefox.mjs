// Run against an isolated temporary profile and loopback-only video fixtures.
import puppeteer from 'puppeteer-core';
import { checkParallelScan, checkBlockedPlayback } from './scan-browser.mjs';
import { startFixture } from './media-fixture.mjs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';
const dir = await mkdtemp(join(tmpdir(),'link-to-play-test-'));
let firefox, server;
try {
  const fixture = await startFixture(dir);
  server = fixture.server;
  const hits = fixture.hits;
  const uuid='08afca3e-b033-4c40-9490-b583e3c08391';
  const launch = (prefs = {}) => puppeteer.launch({browser:'firefox',executablePath:process.env.FIREFOX_BIN || '/Applications/Firefox.app/Contents/MacOS/firefox',
    args:['--remote-allow-system-access'],headless:true,enableExtensions:true,extraPrefsFirefox:{
      ...prefs,
      'extensions.webextOptionalPermissionPrompts':false,
      'extensions.webextensions.uuids':JSON.stringify({'link-to-play@extensions.local':uuid}),
      'network.dns.localDomains':'fixture.ikanbot.com',
      'network.trr.mode':5,'network.proxy.type':0,'dom.security.https_only_mode':false,'dom.security.https_first':false
    }});
  firefox = await launch();
  await firefox.installExtension(resolve('artifacts/link-to-play-0.1.0.xpi'));
  const popup=await firefox.newPage();
  const title=await firefox.newPage();
  const port=server.address().port;

  await title.goto('http://fixture.ikanbot.com:'+port+'/title',{waitUntil:'domcontentloaded',timeout:10000});
  await title.bringToFront();
  // BiDi can omit the navigation-complete event for moz-extension documents.
  const popupURL = 'moz-extension://'+uuid+'/popup.html';
  async function openPanel(page, address) {
    await page.goto(address,{waitUntil:'domcontentloaded',timeout:2000}).catch(async e=>{
      if (e.name !== 'TimeoutError' || await page.evaluate(()=>location.href) !== address) throw e;
    });
  }
  await openPanel(popup,popupURL);
  try {
    await checkParallelScan(popup, fixture.hits, port);
    await popup.click('#results button');
    await title.waitForFunction(()=>document.body.dataset.picked === '第01集');
    assert.equal(await title.evaluate(()=>document.querySelectorAll('video').length),0);
    console.log('PASS: installed XPI, catalog/episode grouping, first verified result, 403 diagnostics, separate hosts, native handoff and teardown');
    await title.goto('http://fixture.ikanbot.com:' + port + '/delayed');
    const delayedPopup = await firefox.newPage();
    await title.bringToFront();
    await openPanel(delayedPopup, popupURL);
    await checkBlockedPlayback(title, delayedPopup);
    const settings=await firefox.newPage();
    await openPanel(settings,'moz-extension://'+uuid+'/sites.html');
    assert.equal(await settings.evaluate(()=>browser.permissions.contains({origins:['*://localhost/*']})),false);
    await settings.type('#host','localhost');
    await settings.click('form button');
    await settings.waitForFunction(()=>document.querySelector('#message').textContent==='Site enabled.',{timeout:7000});
    await title.goto('http://localhost:'+port+'/generic');
    const genericPopup=await firefox.newPage();
    await title.bringToFront();
    await openPanel(genericPopup,popupURL);
    await genericPopup.waitForFunction(()=>!document.querySelector('#find').disabled && !document.querySelector('#scan').hidden);
    await genericPopup.click('#find');
    await genericPopup.waitForSelector('#results button',{timeout:20000});
    await genericPopup.click('#results button');
    await title.bringToFront();
    await title.waitForFunction(()=>document.querySelector('dialog video')?.currentTime > 0,{polling:100,timeout:10000})
      .catch(async error=>{ console.error('Viewer:',await title.evaluate(()=>document.querySelector('dialog')?.innerText)); throw error; });
    await title.keyboard.press('Escape');
    await title.waitForFunction(()=>!document.querySelector('dialog'),{polling:100,timeout:3000});
    await settings.bringToFront();
    await settings.click('#list button');
    await settings.waitForFunction(()=>!document.querySelector('#list button'));
    assert.equal(await settings.evaluate(()=>browser.permissions.contains({origins:['*://localhost/*']})),false);
    console.log('PASS: user-added site, generic HLS playback, in-page viewer, permission removal');
  } catch(e) {
    console.error('Popup:', await popup.evaluate(()=>document.body.innerText).catch(()=>'(closed)'));
    console.error('Fixture requests:',hits);
    throw e;
  }
  await firefox.close();
  // Exercise Firefox's native “Block Audio and Video” policy in a fresh profile.
  firefox = await launch({ 'media.autoplay.default': 5 });
  await firefox.installExtension(resolve('artifacts/link-to-play-0.1.0.xpi'));
  const strictPopup = await firefox.newPage();
  const strictTitle = await firefox.newPage();
  await strictTitle.goto('http://fixture.ikanbot.com:' + port + '/title');
  await strictTitle.bringToFront();
  await openPanel(strictPopup, popupURL);
  await strictPopup.waitForSelector('#find', { visible: true });
  await strictPopup.click('#find');
  await strictPopup.waitForFunction(() => document.querySelector('#status').textContent.includes('Playback blocked'), { timeout: 8000 })
    .catch(async error => { console.error(await strictPopup.evaluate(() => document.body.innerText)); throw error; });
  // Leave the title tab untouched, including WebDriver evaluations, until playback succeeds.
  assert.equal(await strictPopup.$eval('#find', el => el.textContent), 'Verify playback');
  await strictPopup.click('#find');
  await strictPopup.waitForSelector('#results button', { timeout: 10000 })
    .catch(async error => { console.error(await strictPopup.evaluate(() => document.body.innerText)); throw error; });
  assert.equal(await strictTitle.$('button'), null);
  assert.equal(await strictTitle.evaluate(() => document.body.dataset.picked), undefined);
  console.log('PASS: Firefox native autoplay blocking and popup recovery');
} finally {
  await firefox?.close();
  server?.closeAllConnections(); server?.close();
  await rm(dir,{recursive:true,force:true});
}
