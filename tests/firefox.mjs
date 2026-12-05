// Run against an isolated temporary profile and loopback-only video fixtures.
import puppeteer from 'puppeteer-core';
import { createServer } from 'node:http';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';
const dir = await mkdtemp(join(tmpdir(),'link-to-play-test-'));
let firefox, server;
try {
  execFileSync('ffmpeg',['-loglevel','error','-f','lavfi','-i','testsrc2=size=160x90:rate=15','-t','5','-c:v','libx264','-pix_fmt','yuv420p','-g','15','-hls_time','1','-hls_list_size','0','-f','hls',join(dir,'stream.m3u8')]);
  const hits = [];
  server = createServer(async(req,res)=>{
    const url = new URL(req.url,'http://localhost');
    hits.push(url.pathname);
    res.setHeader('Access-Control-Allow-Origin','*');
    const port = server.address().port;
    const media = 'http://127.0.0.1:' + port;
    if (url.pathname === '/title') {
      res.setHeader('Content-Type','text/html; charset=utf-8');
      const route = (path, label = '第01集') => '<li class="line-res"><div name="lineData" udata="' + media + path + '" onclick="document.body.dataset.picked=this.textContent">' + label + '</div></li>';
      res.end('<ul id="lineContent">' + route('/forbidden.m3u8') + route('/stream.m3u8') + route('/slow.m3u8') + route('/stream.m3u8','第1集') + route('/other.m3u8','第2集') + '</ul>');return;
    }
    if (url.pathname === '/generic') {res.setHeader('Content-Type','text/html');res.end('<!doctype html><html><title>Media links</title><body><a href="/stream.m3u8">Sample</a></body></html>');return;}
    if (url.pathname === '/slow.m3u8') return;
    if (url.pathname === '/forbidden.m3u8') {res.writeHead(403);res.end();return;}
    if (url.pathname === '/stream.m3u8') {
      res.setHeader('Content-Type','application/vnd.apple.mpegurl');
      const playlist = await readFile(join(dir,'stream.m3u8'),'utf8');
      res.end(playlist.replace(/^stream\d+\.ts$/gm,name=>'http://localhost:'+port+'/'+name));return;
    }
    if (/^\/stream\d+\.ts$/.test(url.pathname)) {res.setHeader('Content-Type','video/mp2t');res.end(await readFile(join(dir,url.pathname.slice(1))));return;}
    res.writeHead(404);res.end();
  });
  await new Promise((ok,no)=>server.once('error',no).listen(0,'127.0.0.1',ok));
  const uuid='08afca3e-b033-4c40-9490-b583e3c08391';
  firefox=await puppeteer.launch({browser:'firefox',executablePath:process.env.FIREFOX_BIN || '/Applications/Firefox.app/Contents/MacOS/firefox',
    args:['--remote-allow-system-access'],headless:true,enableExtensions:true,extraPrefsFirefox:{
      'extensions.webextOptionalPermissionPrompts':false,
      'extensions.webextensions.uuids':JSON.stringify({'link-to-play@extensions.local':uuid}),
      'network.dns.localDomains':'fixture.ikanbot.com',
      'network.trr.mode':5,'network.proxy.type':0,'dom.security.https_only_mode':false,'dom.security.https_first':false
    }});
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
    await popup.waitForFunction(()=>document.querySelector('#status')?.textContent.includes('3 sources'),{timeout:8000});
    await popup.click('#find');
    await popup.waitForSelector('#results button',{timeout:20000});
    const verified=await popup.$eval('#results',el=>el.textContent);
    assert.match(verified,/线路2/); assert.match(verified,/线路4/);
    assert.ok(verified.includes('Playlist: 127.0.0.1:'+port),verified);
    assert.ok(verified.includes('Media: localhost:'+port),verified);
    assert.ok(await popup.$eval('#status',el=>el.textContent.includes('2/3')), 'first success should precede the slow candidate');
    assert.match(await popup.$eval('#failed',el=>el.textContent),/HTTP 403/);
    assert.ok(!hits.includes('/other.m3u8'));
    await popup.click('#results button');
    await title.waitForFunction(()=>document.body.dataset.picked === '第01集');
    assert.equal(await title.evaluate(()=>document.querySelectorAll('video').length),0);
    console.log('PASS: installed XPI, catalog/episode grouping, first verified result, 403 diagnostics, separate hosts, native handoff and teardown');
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
} finally {
  await firefox?.close();
  server?.closeAllConnections(); server?.close();
  await rm(dir,{recursive:true,force:true});
}
