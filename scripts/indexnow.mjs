// Notifies IndexNow (Bing, Naver, Seznam, Yandex, Yep) about changed pages.
// Usage: node scripts/indexnow.mjs [--all] [--dry-run] [changed files...]
import { readdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPayload, changedUrls, sitemapUrls } from './indexnow-urls.mjs';

const ENDPOINT = 'https://api.indexnow.org/indexnow';
const KEY_PATTERN = /^[0-9a-f]{8,128}$/;

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const submitAll = args.includes('--all');
const dryRun = args.includes('--dry-run');
const files = args.filter((arg) => !arg.startsWith('--'));

async function readKey() {
  const keyFiles = (await readdir(root)).filter((name) => KEY_PATTERN.test(name.replace(/\.txt$/, '')) && name.endsWith('.txt'));
  if (keyFiles.length !== 1) {
    throw new Error(`Expected exactly one IndexNow key file at the repo root, found ${keyFiles.length}`);
  }
  const key = (await readFile(join(root, keyFiles[0]), 'utf8')).trim();
  if (`${key}.txt` !== keyFiles[0]) throw new Error(`${keyFiles[0]} does not contain its own key`);
  return key;
}

const sitemap = await readFile(join(root, 'sitemap.xml'), 'utf8');
const urls = submitAll ? sitemapUrls(sitemap) : changedUrls(files, sitemap);

if (urls.length === 0) {
  console.log('IndexNow: no sitemap pages changed, nothing to submit.');
  process.exit(0);
}

const payload = buildPayload(urls, await readKey());
console.log(`IndexNow: submitting ${urls.length} URL(s):\n${urls.join('\n')}`);
if (dryRun) process.exit(0);

const response = await fetch(ENDPOINT, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify(payload),
});

// 200 = accepted, 202 = accepted while the key is still being validated.
if (response.status !== 200 && response.status !== 202) {
  console.error(`IndexNow: request failed with HTTP ${response.status}: ${await response.text()}`);
  process.exit(1);
}
console.log(`IndexNow: accepted (HTTP ${response.status}).`);
