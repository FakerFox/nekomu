import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');

// These files share the simulation clock, scene and rig. Join them in
// initialization order so esbuild sees one module with a private scope.
const parts = [
  'scene', 'face', 'shape', 'skin', 'travel', 'room', 'jump',
  'rest', 'pose', 'behavior', 'pass', 'objects', 'props', 'wand', 'replay', 'ui',
];
const sources = await Promise.all(parts.map(name => read(`src/${name}.js`)));
const result = await build({
  stdin: {
    contents: sources.join('\n'),
    resolveDir: fileURLToPath(root),
    sourcefile: 'nekomu.js',
  },
  bundle: true,
  minify: true,
  target: 'es2020',
  legalComments: 'none',
  write: false,
});

const template = await read('src/index.html');
const css = await read('src/style.css');
const license = await read('LICENSE');
const threeLicense = await read('node_modules/three/LICENSE');
const js = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = template
  .replace('/* STYLES */', () => css)
  .replace('<!--APP-->', () => `<script>/*\n${license}\n${threeLicense}*/\n${js}</script>`);

await mkdir(new URL('dist/', root), { recursive: true });
await writeFile(new URL('dist/nekomu.html', root), html);
console.log('Built dist/nekomu.html');
