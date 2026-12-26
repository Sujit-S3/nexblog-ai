import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
const root = 'https://nexblog-eight.vercel.app/';
const config = JSON.parse(read('../vercel.json'));
const rewrites = config.rewrites.map((rule) => new RegExp('^' + rule.source + '$'));
const noindex = config.headers
  .filter((rule) => rule.headers.some((h) => h.key === 'X-Robots-Tag' && h.value === 'noindex'))
  .map((rule) => new RegExp('^' + rule.source + '$'));

test('built landing page has own title, canonical, and discoverable metadata', () => {
  const html = read('../dist/index.html');
  assert.match(html, /<title>NexBlog AI/);
  assert.ok(html.includes('href="' + root + '"'));
  assert.match(html, /name="robots" content="index, follow"/);
});

test('real crawler files are built and not rewritten to SPA HTML', () => {
  const robots = read('../dist/robots.txt');
  const sitemap = read('../dist/sitemap.xml');
  assert.ok(robots.includes('Sitemap: ' + root + 'sitemap.xml'));
  assert.deepEqual([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]), [root]);
  for (const path of ['/robots.txt', '/sitemap.xml', '/favicon.svg', '/meta-app-icon.png', '/assets/example.js']) {
    assert.ok(!rewrites.some((rule) => rule.test(path)), path);
    assert.ok(!noindex.some((rule) => rule.test(path)), path);
  }
});

test('all application and unknown routes remain reachable but have noindex response headers', () => {
  assert.ok(!noindex.some((rule) => rule.test('/')));
  for (const path of ['/dashboard', '/dashboard/', '/ai-workspace', '/ai-workflow-studio', '/sign-in', '/sign-up', '/create-post', '/update-post/example', '/post/example', '/search', '/about', '/privacy', '/terms', '/data-deletion', '/unknown']) {
    assert.ok(rewrites.some((rule) => rule.test(path)), path);
    assert.ok(noindex.some((rule) => rule.test(path)), path);
  }
});
