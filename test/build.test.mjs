import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Script } from 'node:vm';

const root = new URL('../', import.meta.url);
const html = readFileSync(new URL('dist/nekomu.html', root), 'utf8');

test('the standalone document contains the renderer, styles and both license notices', () => {
  assert.doesNotMatch(html, /<!--APP-->|\/\* STYLES \*\//);
  assert.doesNotMatch(html, /<(script|link|img)\b[^>]*\b(src|href)=/i);
  assert.match(html, /<style>[\s\S]*?body\s*\{/);
  assert.match(html, /three\.js authors/);
  assert.ok(html.includes(readFileSync(new URL('LICENSE', root), 'utf8')));
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)];
  assert.ok(scripts.length > 0);
  for (const [, script] of scripts) new Script(script);
});

test('the room and replay controls have unique IDs', () => {
  const markup = html.replace(/<script>[\s\S]*?<\/script>/gi, '');
  const ids = [...markup.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const unique = new Set(ids);
  assert.equal(unique.size, ids.length);
  for (const id of ['world', 'amount', 'demo', 'scrub', 'demoPhase', 'leaveReview']) {
    assert.ok(unique.has(id), id);
  }
});

test('relative links in the project notes resolve in the checkout', () => {
  for (const file of ['README.md', 'docs/motion-notes.md']) {
    const url = new URL(file, root);
    const markdown = readFileSync(url, 'utf8');
    for (const [, link] of markdown.matchAll(/\]\(([^)]+)\)/g)) {
      if (link.startsWith('#') || /^https?:/.test(link)) continue;
      assert.ok(existsSync(new URL(link.split('#')[0], url)), file + ' → ' + link);
    }
  }
});
