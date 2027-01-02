// Content consistency: sitemap, canonical and og:url must use the
// extensionless URLs Cloudflare Pages actually serves (the .html forms
// 308-redirect), so Search Console never sees a redirecting canonical.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');

test('sitemap locs are extensionless and match canonical/og:url', () => {
  const locs = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  expect(locs).toHaveLength(8);
  for (const loc of locs) {
    expect(loc, `sitemap loc must not redirect: ${loc}`).not.toMatch(/\.html$/);
    const slug = new URL(loc).pathname.replace(/^\//, '');
    const file = slug === '' ? 'index.html' : `${slug}.html`;
    const html = read(file);
    const canonical = html.match(/<link rel="canonical" href="([^"]+)">/)?.[1];
    expect(canonical, `${file} canonical`).toBe(loc);
    const ogUrl = html.match(/<meta property="og:url" content="([^"]+)">/)?.[1];
    if (ogUrl !== undefined) expect(ogUrl, `${file} og:url`).toBe(loc);
  }
});

test('no absolute sumitkc74.com.np .html URL anywhere in pages or sitemap', () => {
  const files = fs.readdirSync(root).filter((f) => f.endsWith('.html') || f === 'sitemap.xml');
  for (const file of files) {
    expect(read(file), file).not.toMatch(/https:\/\/sumitkc74\.com\.np\/[A-Za-z0-9_-]+\.html/);
  }
});
test('internal links are extensionless in all pages', () => {
  for (const file of fs.readdirSync(root).filter(f=>f.endsWith('.html')))
    expect(read(file), file).not.toMatch(/href="[^"]*\.html([#"])/);
});
