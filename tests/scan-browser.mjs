import assert from 'node:assert/strict';

export async function checkParallelScan(popup, hits, port) {
  await popup.waitForFunction(() => document.querySelector('#status')?.textContent.includes('30 sources'));
  // Measure the popup itself so WebDriver polling delays don't inflate the times.
  await popup.evaluate(() => {
    const find = document.querySelector('#find');
    find.addEventListener('click', () => {
      const start = performance.now();
      const times = window.scanTimes = {};
      const observer = new MutationObserver(() => {
        const elapsed = Math.round(performance.now() - start);
        if (document.querySelector('#results button') && times.first === undefined) {
          times.first = elapsed;
          times.progress = document.querySelector('#status').textContent;
        }
        if (find.textContent === 'Check again') {
          times.total = elapsed;
          observer.disconnect();
        }
      });
      observer.observe(document.querySelector('main'), { childList: true, subtree: true });
    });
  });
  await popup.click('#find');
  await popup.waitForFunction(() => window.scanTimes?.total !== undefined, { timeout: 10000, polling: 100 });
  const first = await popup.evaluate(() => window.scanTimes);
  console.log('30 sources, 12 stalled playlists (ms)', first);
  assert.ok(first.first < first.total && first.total < 7000);
  assert.match(first.progress, /s left/);
  const result = await popup.$eval('#results', el => el.textContent);
  assert.match(result, /线路18.*线路19/);
  assert.ok(result.includes('Playlist: 127.0.0.1:' + port), result);
  assert.ok(result.includes('Media: localhost:' + port), result);
  const failed = await popup.$eval('#failed', el => el.textContent);
  assert.match(failed, /HTTP 403/);
  assert.equal(failed.match(/Playlist timed out/g)?.length, 12);
  assert.match(await popup.$eval('#status', el => el.textContent), /30\/30 checked/);
  assert.equal(hits.filter(path => path.startsWith('/slow')).length, 12);
  assert.equal(hits.filter(path => path === '/busy.m3u8').length, 1, 'no retry after 503');
  assert.equal(hits.filter(path => path === '/master.m3u8').length, 1, 'reuse the parsed master');
  assert.ok(!hits.some(path => path.startsWith('/hang')));

  await popup.select('#episode', '第2集');
  await popup.waitForFunction(() => document.querySelector('#find').textContent === 'Find playable sources');
  await popup.click('#find');
  await popup.waitForFunction(() => window.scanTimes?.total !== undefined, { timeout: 20000, polling: 100 });
  const second = await popup.evaluate(() => window.scanTimes);
  console.log('30 sources, 29 stalled variants (ms)', second);
  assert.ok(second.first < 5000 && second.total >= 14900 && second.total < 18000);
  assert.match(await popup.$eval('#status', el => el.textContent), /1 playable.*unfinished/);
  assert.match(await popup.$eval('#failed', el => el.textContent), /Search timed out/);
  assert.equal(await popup.$$eval('#results button', rows => rows.length), 1);
  assert.equal(await popup.$$eval('#failed li', rows => rows.length), 29);
}

export async function checkBlockedPlayback(tab, popup) {
  await popup.waitForFunction(() => document.querySelector('#status')?.textContent.includes('Waiting for routes'));
  await popup.click('#find');
  await popup.waitForFunction(() => document.querySelector('#status').textContent.includes('Waiting for episode'));
  // Deterministic policy denial on both browsers, followed by real video decoding.
  await tab.evaluate(() => {
    window.playAttempts = 0;
    HTMLMediaElement.prototype.play = function () {
      window.playAttempts++;
      return Promise.reject(new DOMException('Blocked by test policy', 'NotAllowedError'));
    };
    document.body.append(document.querySelector('template').content);
  });
  // No second click, even if the browser rejects every play() call.
  await popup.waitForSelector('#results button', { timeout: 10000 });
  await popup.waitForFunction(() => document.querySelector('#find').textContent === 'Check again');
  assert.match(await popup.$eval('#failed', el => el.textContent), /HTTP 403/);
  assert.equal(await popup.$$eval('#failed li', rows => rows.length), 1);
  assert.equal(await tab.evaluate(() => window.playAttempts), 1);
  assert.equal(await tab.evaluate(() => document.body.dataset.picked), undefined);
  const after = await tab.evaluate(() => window.__linkToPlay_v1.state());
  assert.equal(after.running, false);
  assert.deepEqual(after.results.map(item => item.status), ['unavailable', 'decoded']);
  assert.match(await popup.$eval('#results', el => el.textContent), /Frames decoded/);
  assert.match(await popup.$eval('#status', el => el.textContent), /1 source ready/);
  assert.equal(await tab.$('button,video'), null);
  await popup.click('#results button');
  await tab.waitForFunction(() => document.body.dataset.picked === '第01集');
  console.log('PASS: delayed catalog, automatic frame checks, cleanup and handoff');
}
