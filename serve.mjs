// Local preview for browsers that block ES module imports from file URLs.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const files = new Map([
  ['/', 'index.html'],
  ['/index.html', 'index.html'],
  ['/styles.css', 'styles.css'],
  ...['main', 'arrays', 'bubble-sort', 'insertion-sort', 'merge-sort', 'quick-sort', 'stepper', 'playback', 'view', 'guides']
    .map(name => [`/src/${name}.mjs`, `src/${name}.mjs`]),
]);
const types = { html: 'text/html', css: 'text/css', mjs: 'text/javascript' };

createServer(async (request, response) => {
  const file = files.get(request.url.split('?')[0]);
  if (!file) return response.writeHead(404).end();
  try {
    const data = await readFile(new URL(file, import.meta.url));
    const type = types[file.split('.').pop()];
    response.writeHead(200, { 'Content-Type': `${type}; charset=utf-8` }).end(data);
  } catch {
    response.writeHead(500).end('Could not load the requested file.');
  }
}).listen(4173, '127.0.0.1', () => console.log('SortLab running at http://127.0.0.1:4173/'));
