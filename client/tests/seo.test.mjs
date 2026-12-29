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
  assert.match(html, /<title>NexBlog AI \| AI Writing Project by Surya Sujit<\/title>/);
  assert.match(html, /name="author" content="Sanapala Surya Sujit"/);
  assert.ok(read('../src/App.jsx').includes("document.title = 'NexBlog AI | AI Writing Project by Surya Sujit'"));
  assert.ok(read('../src/components/Footer.jsx').includes("href='https://surya-sujit-portfolio.vercel.app/'"));
  assert.ok(html.includes('href="' + root + '"'));
  assert.match(html, /name="robots" content="index, follow"/);
  assert.match(html, /<meta\s+name="google-site-verification"\s+content="f0gH3EdxER4HdYvo-iZnZ-ftDA34wgXZ9e3e6dsen4g"\s*\/?\s*>/);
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

test('public landing avoids placeholder social proof, price plans and fabricated telemetry', () => {
  const home = read('../src/pages/Home.jsx');
  const hero = read('../src/components/landing/HeroSection.jsx');
  const about = read('../src/pages/About.jsx');
  const features = read('../src/components/landing/FeaturesSection.jsx');
  const faq = read('../src/components/landing/FAQSection.jsx');
  const footer = read('../src/components/Footer.jsx');
  assert.doesNotMatch(home, /<(TrustedMarquee|TestimonialsSection|PricingSection|InteractiveAIDemo|DashboardPreviewSection)\b/);
  assert.match(hero, /Illustration only/);
  assert.doesNotMatch(hero, /24,810|100,000\+|99\.9%|100% Factual/);
  assert.doesNotMatch(about, /500 early access|10,000 articles|40\+ countries|free forever/);
  assert.doesNotMatch(features + faq, /hardware security modules|zero-data-retention|guarantee top SERP rankings/i);
  assert.doesNotMatch(footer, /href: '#'|newsletter-email/);
  assert.match(faq, /depend on provider availability and quotas/);
});
