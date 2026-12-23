import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, '.public-pages');
const paths = [
  'index.html', 'favicon.ico', 'gate.js', 'app.js', 'style.css', 'subjects.js', 'subjects.css',
  'luogu-login.html', 'luogu-gate-config.js', 'login.js', 'login.css',
  'site-config.js', 'sync-config.js', 'sync/github-gist-sync.bundle.js',
  'sync/sync-core.js', 'sync/google-drive-sync.js',
  'sync/agent-notes.js', 'sync/agent-note-bridge.js',
  'task-notification-sw.js', 'politics-recite/index.html',
  'code-analysis/index.html', 'code-analysis/app.js', 'code-analysis/style.css',
  'theme/seika.css', 'theme/seika.js', 'theme/avatar.webp', 'theme/banner.webp',
  'theme/book-room/folio.css', 'theme/book-room/folio.js', 'theme/book-room/vines.js',
  'theme/book-room/album-ivory.webp', 'theme/book-room/album-quill.webp',
  'theme/book-room/house-spread.webp',
  'theme/book-room/vendor/openpageflip.css', 'theme/book-room/vendor/openpageflip.js',
  'theme/book-room/vendor/openpageflip.LICENSE.txt', 'theme/book-room/vendor/lindenmayer.js',
  'theme/book-room/vendor/lindenmayer.LICENSE.txt',
  'theme/room-assets/computer-room.webp', 'theme/room-assets/desk-wood.webp',
  'theme/room-assets/door.webp', 'theme/room-assets/study-room-reader.webp',
  'theme/room-assets/study-room.webp', 'theme/room-assets/Nunito-Variable.woff2',
  'theme/room-assets/ZCOOLKuaiLe-Regular.woff2', 'theme/room-assets/SeikaHand-Light-core.woff2',
  'theme/room-assets/SeikaHand-Light-more-1.woff2', 'theme/room-assets/SeikaHand-Light-more-2.woff2',
  'theme/room-assets/SeikaHand-Light-more-3.woff2', 'theme/room-assets/SeikaHand-Light-more-4.woff2',
  'theme/room-assets/OFL-Nunito.txt',
  'theme/room-assets/OFL-ZCOOL-KuaiLe.txt', 'theme/room-assets/OFL-Seika-Hand.txt',
  'theme/vendor/ripplet-1.1.0/ripplet.js',
  'theme/vendor/ripplet-1.1.0/LICENSE', 'theme/vendor/liquid-ripple-0.1.1/index.js',
  'theme/vendor/liquid-ripple-0.1.1/chunk-5DBRBCS5.js', 'theme/vendor/liquid-ripple-0.1.1/LICENSE'
];
const housePaths = [
  'index.html', 'style.css', 'cabin.js', 'catalog.js', 'world.js', 'renderer.js', 'art.js', 'garden.js',
  'assets/brick_grey.png', 'assets/grass_top.png', 'assets/leaves.png', 'assets/water.png', 'assets/wood.png',
  'assets/cabin-materials.png',
  'assets/CABIN-MATERIALS-LICENSE.txt',
  'assets/KENNEY-CC0.txt'
];

await rm(output, { recursive:true, force:true });
await mkdir(output);
async function copyPublicFile(source, relative = source) {
  const target = path.join(output, relative);
  await mkdir(path.dirname(target), { recursive:true });
  await copyFile(path.join(root, source), target);
}
for (const relative of paths) await copyPublicFile(relative);
const cabin = new Map(), hash = createHash('sha256');
for (const relative of housePaths) {
  const bytes = await readFile(path.join(root, 'voxel-study-cabin-preview', relative));
  const content = relative.endsWith('.png') ? bytes : bytes.toString('utf8').replace(/\r\n/g, '\n');
  cabin.set(relative, content);
  hash.update(relative).update('\0').update(content);
}
const version = hash.digest('hex').slice(0, 12);
await mkdir(path.join(output, 'house', 'assets'), { recursive: true });
for (const [relative, content] of cabin) {
  // The entry and all local imports must select the same renderer, world and materials.
  const published = /\.(js|html)$/.test(relative)
    ? content.replace(/(['"])\.\/([\w-]+\.(?:js|css))\1/g, `$1./$2?v=${version}$1`)
    : content;
  await writeFile(path.join(output, 'house', relative), published);
}
await writeFile(path.join(output, 'gate-config.js'), 'window.SPACE_PUBLIC = true;\n');
console.log('Public Space built in .public-pages/');
