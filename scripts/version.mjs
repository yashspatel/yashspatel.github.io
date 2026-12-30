// Run before publishing: node scripts/version.mjs
// Tags the CSS and JS links in index.html with a hash of each file, so browsers fetch a file again only when it changed.
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const root = new URL('../', import.meta.url);
const page = new URL('index.html', root);
let html = await readFile(page, 'utf8');
for (const file of ['style.css', 'data.js', 'art.js', 'app.js']) {
  const text = (await readFile(new URL(file, root), 'utf8')).replaceAll('\r\n', '\n');
  const tag = createHash('sha256').update(text).digest('hex').slice(0, 8);
  const link = new RegExp(`((?:href|src)="${file.replace('.', '\\.')})(?:\\?v=\\w+)?"`, 'g');
  if (html.match(link)?.length !== 1) throw new Error(`Expected one link to ${file} in index.html`);
  html = html.replace(link, `$1?v=${tag}"`);
}
await writeFile(page, html);
