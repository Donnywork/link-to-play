import test from 'node:test';
import assert from 'node:assert/strict';
import { episodeKey, isIkanbot, mediaURL, sitePattern } from '../src/discovery.js';

test('built-in access includes the apex and nested subdomains only', () => {
  for (const h of ['ikanbot.com','www2.ikanbot.com','a.b.ikanbot.com']) assert.ok(isIkanbot(h));
  for (const h of ['fakeikanbot.com','ikanbot.com.example.org']) assert.ok(!isIkanbot(h));
});
test('optional grants request one exact host; unsafe destinations are rejected', () => {
  assert.equal(sitePattern('https://video.example.org:8080/title'),' *://video.example.org/*'.trim());
  for (const s of ['https://u:p@example.com','*.example.com','file:///etc','foo bar','']) assert.throws(()=>sitePattern(s));
  for (const s of ['javascript:alert(1)','blob:https://site/a','https://u:p@example.com/a']) assert.equal(mediaURL(s,'https://example.com'),null);
  assert.equal(mediaURL('/play?k=1','https://example.com'),'https://example.com/play?k=1');
});
test('episode aliases merge, ambiguous special episodes remain separate',()=>{
  assert.equal(episodeKey('第01集'),episodeKey('第1集'));
  assert.equal(episodeKey('第12集完结'),'第12集');
  assert.notEqual(episodeKey('第1集'),episodeKey('第1集上'));
  assert.equal(episodeKey('HD中字'),episodeKey('正片'));
});
