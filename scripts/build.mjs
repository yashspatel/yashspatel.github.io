import { cp, mkdir, rm } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const output = new URL('dist/', root);
const files = [
  'index.html', 'style.css', 'app.js', 'art.js', 'data.js',
  'favicon.ico', 'favicon.svg', 'apple-touch-icon.png', 'social.png', 'logos', 'photos', 'projects',
];

await rm(output, { recursive: true, force: true });
await mkdir(output);
for (const file of files) {
  await cp(new URL(file, root), new URL(file, output), { recursive: true });
}
