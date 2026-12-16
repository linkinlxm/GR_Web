import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPayload, changedUrls, fileToUrl, sitemapUrls } from './indexnow-urls.mjs';

const sitemap = `<urlset>
  <url><loc>https://gr-link.liljackson.org/</loc></url>
  <url><loc>https://gr-link.liljackson.org/zh/compatible-cameras/</loc></url>
  <url><loc>https://gr-link.liljackson.org/support.html</loc></url>
</urlset>`;

test('sitemapUrls reads every loc', () => {
  assert.deepEqual(sitemapUrls(sitemap), [
    'https://gr-link.liljackson.org/',
    'https://gr-link.liljackson.org/zh/compatible-cameras/',
    'https://gr-link.liljackson.org/support.html',
  ]);
});

test('fileToUrl maps index.html to its directory and skips non-pages', () => {
  assert.equal(fileToUrl('index.html'), 'https://gr-link.liljackson.org/');
  assert.equal(fileToUrl('zh/compatible-cameras/index.html'), 'https://gr-link.liljackson.org/zh/compatible-cameras/');
  assert.equal(fileToUrl('support.html'), 'https://gr-link.liljackson.org/support.html');
  assert.equal(fileToUrl('assets/css/styles.css'), null);
});

test('changedUrls keeps only sitemap pages and removes duplicates', () => {
  const files = ['index.html', 'index.html', '404.html', 'chikkemu/privacy.html', 'robots.txt', 'support.html'];
  assert.deepEqual(changedUrls(files, sitemap), [
    'https://gr-link.liljackson.org/',
    'https://gr-link.liljackson.org/support.html',
  ]);
});

test('buildPayload points keyLocation at the root key file', () => {
  assert.deepEqual(buildPayload(['https://gr-link.liljackson.org/'], 'abcd1234'), {
    host: 'gr-link.liljackson.org',
    key: 'abcd1234',
    keyLocation: 'https://gr-link.liljackson.org/abcd1234.txt',
    urlList: ['https://gr-link.liljackson.org/'],
  });
});
