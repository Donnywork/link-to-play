import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import { scanSources } from '../src/scan.js';

// Stand in for already playing videos, with frame timestamps under test control.
class Video extends EventTarget {
  paused = false;
  requestVideoFrameCallback(callback) {
    this.frame = callback;
    return 1;
  }
  cancelVideoFrameCallback() { this.frame = undefined; }
}

function setup(t, count) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const items = Array.from({ length: count }, () => ({
    entry: { video: new Video() }, status: 'waiting'
  }));
  const controller = new AbortController();
  const done = t.mock.fn();
  scanSources(items, controller.signal, entry => entry.video, done);
  return { items, controller, done };
}

test('six concurrent players, advancing frames and cancellation of pending work', async t => {
  const { items, controller, done } = setup(t, 9);
  const checking = () => items.filter(item => item.status === 'checking');
  assert.equal(checking().length, 6);
  const first = checking()[0];
  const video = first.entry.video;
  video.frame(0, { mediaTime: 0 });
  video.frame(1, { mediaTime: 0 });
  await setImmediate();
  assert.equal(first.status, 'checking');
  video.frame(2, { mediaTime: 0.04 });
  await setImmediate();
  assert.equal(first.status, 'verified');
  assert.equal(checking().length, 6);
  controller.abort();
  await setImmediate();
  assert.ok(items.every(item => !item.entry.video.frame));
  assert.equal(items.filter(item => item.status === 'waiting').length, 2);
  assert.equal(done.mock.callCount(), 0);
});

test('18 fast outcomes and 12 stalled players finish in two five-second batches without retries', async t => {
  const { items, done } = setup(t, 30);
  for (let n = 0; n < 18; n++) {
    const { video } = items.find(item => item.status === 'checking').entry;
    video.frame(0, { mediaTime: 0 });
    video.frame(1, { mediaTime: 0.04 });
    await setImmediate();
  }
  assert.equal(items.filter(item => item.status === 'verified').length, 18);
  t.mock.timers.tick(5000);
  await setImmediate();
  assert.equal(items.filter(item => item.status === 'unavailable').length, 6);
  assert.equal(items.filter(item => item.status === 'checking').length, 6);
  t.mock.timers.tick(5000);
  await setImmediate();
  assert.equal(items.filter(item => item.reason === 'Playback timed out').length, 12);
  assert.equal(done.mock.callCount(), 1);
  assert.ok(items.every(item => !item.entry.video.frame));
});
