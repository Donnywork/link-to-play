import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

// Both browser builds exercise the same synthetic media and route controls.
export async function startFixture(dir) {
  execFileSync('ffmpeg',['-loglevel','error','-f','lavfi','-i','testsrc2=size=160x90:rate=15','-t','5','-c:v','libx264','-pix_fmt','yuv420p','-g','15','-hls_time','1','-hls_list_size','0','-f','hls',join(dir,'stream.m3u8')]);
  const hits = [];
  const server = createServer(async(req,res)=>{
    const url = new URL(req.url,'http://localhost');
    hits.push(url.pathname);
    res.setHeader('Access-Control-Allow-Origin','*');
    const port = server.address().port;
    const media = 'http://127.0.0.1:' + port;
    if (url.pathname === '/title' || url.pathname === '/delayed') {
      res.setHeader('Content-Type','text/html; charset=utf-8');
      const route = (path, label = '第01集') => '<li class="line-res"><div name="lineData" udata="' + media + path + '" onclick="document.body.dataset.picked=this.textContent">' + label + '</div></li>';
      if (url.pathname === '/delayed') {
        res.end('<!doctype html><body><template><ul id="lineContent">' + route('/forbidden.m3u8') + route('/stream.m3u8') + '</ul></template>');
        return;
      }
      const stalled = [1,2,3,4].map(n => route('/slow' + n + '.m3u8')).join('');
      res.end('<!doctype html><body><ul id="lineContent">' + stalled + route('/forbidden.m3u8') + route('/master.m3u8') +
        route('/master.m3u8','第1集') + route('/other.m3u8','第2集') + '</ul>');
      return;
    }
    if (url.pathname === '/generic') {res.setHeader('Content-Type','text/html');res.end('<!doctype html><html><title>Media links</title><body><a href="/stream.m3u8">Sample</a></body></html>');return;}
    if (url.pathname.startsWith('/slow')) return;
    if (url.pathname === '/master.m3u8') {
      res.setHeader('Content-Type','application/vnd.apple.mpegurl');
      res.end('#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=320000\nstream.m3u8\n');
      return;
    }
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
  return { server, hits };
}
