import assert from 'node:assert/strict';

export async function checkParallelScan(popup, hits, port) {
  await popup.waitForFunction(() => document.querySelector('#status')?.textContent.includes('6 sources'));
  const start = Date.now();
  await popup.click('#find');
  await popup.waitForSelector('#results button', { timeout: 10000 });
  const elapsed = Date.now() - start;
  const result = await popup.$eval('#results', el => el.textContent);
  assert.match(result, /线路6.*线路7/);
  assert.ok(result.includes('Playlist: 127.0.0.1:' + port), result);
  assert.ok(result.includes('Media: localhost:' + port), result);
  assert.match(await popup.$eval('#failed', el => el.textContent), /HTTP 403/);
  assert.match(await popup.$eval('#status', el => el.textContent), /2\/6 checked…/);
  assert.equal(new Set(hits.filter(path => path.startsWith('/slow'))).size, 4);
  assert.equal(hits.filter(path => path === '/master.m3u8').length, 1, 'reuse the parsed master');
  assert.ok(!hits.includes('/other.m3u8'));
  console.log('PASS: first verified result behind four stalled playlists in ' + elapsed + ' ms');
}

export async function checkBlockedPlayback(tab, popup) {
  await popup.waitForFunction(() => document.querySelector('#status')?.textContent.includes('Waiting for routes'));
  await popup.click('#find');
  await popup.waitForFunction(() => document.querySelector('#status').textContent.includes('Waiting for episode'));
  // Deterministic policy denial on both browsers, followed by real video decoding.
  await tab.evaluate(() => {
    HTMLMediaElement.prototype.play = function () {
      return Promise.reject(new DOMException('Blocked by test policy', 'NotAllowedError'));
    };
    document.body.append(document.querySelector('template').content);
  });
  await popup.waitForFunction(() => document.querySelector('#status').textContent.includes('Playback blocked'));
  await popup.waitForFunction(() => document.querySelector('#failed').textContent.includes('HTTP 403'));
  assert.equal(await popup.$$eval('#failed li', rows => rows.length), 1);
  assert.equal(await popup.$('#results button'), null);
  const before = await tab.evaluate(() => window.__linkToPlay_v1.state());
  assert.ok(before.running && before.blocked);
  assert.equal(await tab.evaluate(() => document.body.dataset.picked), undefined);
  assert.equal(await tab.$('button'), null);
  assert.equal(await popup.$eval('#find', el => el.textContent), 'Verify playback');
  await popup.click('#find');
  await popup.waitForSelector('#results button', { timeout: 10000 });
  assert.equal(await popup.$eval('#find', el => el.textContent), 'Check again');
  const after = await tab.evaluate(() => window.__linkToPlay_v1.state());
  assert.deepEqual(after.results.map(item => item.id), before.results.map(item => item.id));
  assert.deepEqual(after.results.map(item => item.status), ['unavailable', 'decoded']);
  assert.match(await popup.$eval('#results', el => el.textContent), /Frames decoded/);
  assert.match(await popup.$eval('#status', el => el.textContent), /1 source ready/);
  assert.equal(await tab.$('button,video'), null);
  await popup.click('#results button');
  await tab.waitForFunction(() => document.body.dataset.picked === '第01集');
  console.log('PASS: delayed catalog, popup verification, decoded frames, cleanup and handoff');
}
