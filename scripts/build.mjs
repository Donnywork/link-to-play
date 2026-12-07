import { build } from 'esbuild';
import { cp, mkdir, copyFile, readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';

const firefoxDir = 'dist';
const chromeDir = 'dist-chrome';
const manifest = JSON.parse(await readFile('extension/manifest.json', 'utf8'));
const { browser_specific_settings, ...chromeManifest } = manifest;

await mkdir(join(firefoxDir, 'licenses'), { recursive: true });
await cp('extension', firefoxDir, { recursive: true });
await Promise.all([
  build({
    entryPoints: ['src/controller.js', 'src/popup.js', 'src/sites.js'],
    outdir: firefoxDir, bundle: true, format: 'iife',
    target: ['firefox140', 'chrome120'], legalComments: 'inline'
  }),
  copyFile('LICENSE', join(firefoxDir, 'LICENSE')),
  copyFile('NOTICE', join(firefoxDir, 'NOTICE')),
  copyFile(new URL('../node_modules/hls.js/LICENSE', import.meta.url), join(firefoxDir, 'licenses/hls.js.txt'))
]);

const sharedFiles = ['controller.js', 'popup.js', 'sites.js', 'popup.html', 'sites.html', 'style.css', 'LICENSE', 'NOTICE', 'licenses/hls.js.txt'];
await mkdir(join(chromeDir, 'licenses'), { recursive: true });
await Promise.all(sharedFiles.map(file => copyFile(join(firefoxDir, file), join(chromeDir, file))));
await writeFile(join(chromeDir, 'manifest.json'), JSON.stringify(chromeManifest, null, 2) + '\n');

await mkdir('artifacts', { recursive: true });
for (const [directory, suffix] of [[firefoxDir, '.xpi'], [chromeDir, '-chrome.zip']]) {
  const archive = resolve('artifacts', 'link-to-play-' + manifest.version + suffix);
  execFileSync('zip', ['-q', '-FS', archive, 'manifest.json', ...sharedFiles], { cwd: directory });
}
console.log('Chrome Load unpacked folder:', resolve(chromeDir));
console.log('Load Temporary Add-on manifest:', resolve(firefoxDir, 'manifest.json'));
