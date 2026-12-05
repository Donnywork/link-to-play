import { build } from 'esbuild';
import { cp, mkdir, copyFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

await mkdir('dist/licenses', { recursive: true });
await cp('extension', 'dist', { recursive: true });
await Promise.all([
  build({ entryPoints: ['src/controller.js', 'src/popup.js', 'src/sites.js'], outdir: 'dist',
    bundle: true, format: 'iife', target: 'firefox140', legalComments: 'inline' }),
  copyFile('LICENSE', 'dist/LICENSE'), copyFile('NOTICE', 'dist/NOTICE'),
  copyFile(new URL('../node_modules/hls.js/LICENSE', import.meta.url), 'dist/licenses/hls.js.txt')
]);
await mkdir('artifacts', { recursive: true });
const { version } = JSON.parse(readFileSync('extension/manifest.json'));
const files = ['manifest.json','controller.js','popup.js','sites.js','popup.html','sites.html','style.css','LICENSE','NOTICE','licenses/hls.js.txt'];
execFileSync('zip', ['-q', '-FS', '../artifacts/link-to-play-' + version + '.xpi', ...files], { cwd: 'dist' });
