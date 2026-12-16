import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const root = new URL('../', import.meta.url);
const site = new URL('dist/site/', root);
const notes = new URL('notes/', site);
const read = (url) => readFileSync(url, 'utf8');
const room = read(new URL('index.html', site));
const html = read(new URL('index.html', notes));
const films = JSON.parse(read(new URL('docs/films.json', root)));

test('Pages links the standalone simulator, notebook and source code license', () => {
  assert.equal(room, read(new URL('dist/nekomu.html', root)));
  assert.match(room, /href="\.\/notes\/"/);
  assert.match(html, /href="\.\.\/LICENSE.txt"/);
  assert.equal(read(new URL('LICENSE.txt', site)), read(new URL('LICENSE', root)));
  assert.match(html, /<h2 id="notes">/);
  assert.match(html, /<table>/);
  assert.match(html, /https:\/\/github.com\/espresso3389\/nekomu\/blob\/main\/src\/travel.js/);
});

test('notebook links, section anchors, replay names and local media resolve under /nekomu/', () => {
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(ids.length, new Set(ids).size);
  for (const [, target] of html.matchAll(/\s(?:href|src|poster)="([^"]+)"/g)) {
    if (target.startsWith('https://')) continue;
    if (target.startsWith('#')) {
      assert.ok(ids.includes(target.slice(1)), target);
      continue;
    }
    const url = new URL(target, notes);
    assert.ok(url.href.startsWith(site.href) && existsSync(url), target);
    const replay = url.searchParams.get('replay');
    if (replay) assert.ok(room.includes(`data-pass="${replay}"`), replay);
  }
  assert.ok(existsSync(new URL('media/walk-frames.js', notes)));
});

test('each film lists its credits and links to and from the matching notes', () => {
  for (const film of films) {
    const player = html.split(`<section id="film-${film.id}"`)[1]?.split('</section>')[0];
    assert.ok(player?.includes(`src="media/${film.id}.mp4"`), film.id);
    assert.ok(player.includes('preload="none"'));
    if (film.license) {
      const [name, url] = film.license;
      assert.ok(player.includes(`<a href="${url}">${name}</a>`));
      assert.ok(!player.includes('pexels.com/license/'));
    }
    for (const [name, link] of film.sources ?? []) {
      assert.ok(player.includes(name) && player.includes(link), name);
    }
    const seen = new Set();
    for (const [time, , topic] of film.chapters) {
      assert.ok(player.includes(`data-start="${time}"`));
      if (seen.has(topic)) continue;
      seen.add(topic);
      assert.ok(player.includes(`href="#${topic}"`));
      const section = html.split(`<h3 id="${topic}">`)[1]?.split('<h3')[0];
      assert.ok(section?.includes(`href="#film-${film.id}" data-start="${time}"`), topic);
    }
  }
});
