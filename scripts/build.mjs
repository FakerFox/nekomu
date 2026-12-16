import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { bundle } from './bundle.mjs';

const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');

const template = await read('src/index.html');
const css = await read('src/style.css');
const license = await read('LICENSE');
const threeLicense = await read('node_modules/three/LICENSE');
const js = (await bundle()).replace(/<\/script/gi, '<\\/script');
const html = template
  .replace('/* STYLES */', () => css)
  .replace('<!--APP-->', () => `<script>/*\n${license}\n${threeLicense}*/\n${js}</script>`);

await mkdir(new URL('dist/', root), { recursive: true });
await writeFile(new URL('dist/nekomu.html', root), html);
console.log('Built dist/nekomu.html');
