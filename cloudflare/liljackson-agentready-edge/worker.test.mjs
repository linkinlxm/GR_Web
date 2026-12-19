import assert from 'node:assert/strict';
import worker, { prefersMarkdown, estimateMarkdownTokens } from './worker.js';

// Unit tests for Accept header negotiation
assert.equal(prefersMarkdown('text/markdown'), true);
assert.equal(prefersMarkdown('text/markdown, text/html;q=0.9'), true);
assert.equal(prefersMarkdown('text/html, text/markdown;q=0.5'), false);
assert.equal(prefersMarkdown('text/html,application/xhtml+xml,*/*;q=0.8'), false);
assert.equal(prefersMarkdown('text/markdown;q=0'), false);
assert.equal(prefersMarkdown(null), false);
assert.equal(estimateMarkdownTokens('# Hello world!'), 4);

const mockOrigin = new Map([
  ['https://gr-link.liljackson.org/', { body: '<html><body>GR Link</body></html>', type: 'text/html; charset=utf-8' }],
  ['https://gr-link.liljackson.org/index.md', { body: '# GR Link\n\nCompanion app.', type: 'text/plain; charset=utf-8' }],
  ['https://gr-link.liljackson.org/.well-known/api-catalog', { body: '{"linkset":[]}', type: 'application/octet-stream' }],
  ['https://gr-link.liljackson.org/.well-known/ai-catalog.json', { body: '{"entries":[]}', type: 'application/json' }],
  ['https://gr-link.liljackson.org/assets/css/tailwind.css', { body: 'body{}', type: 'text/css' }],
  ['https://mirroview.liljackson.org/', { body: '<html><body>mirroview</body></html>', type: 'text/html; charset=utf-8' }],
  ['https://mirroview.liljackson.org/zh-Hans/', { body: '<html><body>mirroview zh</body></html>', type: 'text/html; charset=utf-8' }],
  ['https://mirroview.liljackson.org/index.md', { body: '# mirroview\n\nLocal screen sharing.', type: 'text/plain; charset=utf-8' }],
  ['https://mirroview.liljackson.org/.well-known/api-catalog', { body: '{"linkset":[]}', type: 'application/octet-stream' }],
  ['https://mirroview.liljackson.org/styles.css', { body: 'body{}', type: 'text/css' }],
]);

globalThis.fetch = async (input) => {
  const url = typeof input === 'string' ? input : input.url;
  const hit = mockOrigin.get(url);
  if (!hit) return new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain' } });
  return new Response(hit.body, { status: 200, headers: { 'Content-Type': hit.type } });
};

// 1. Browser HTML request on gr-link
{
  const res = await worker.fetch(new Request('https://gr-link.liljackson.org/', { headers: { Accept: 'text/html' } }));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('Content-Type'), 'text/html; charset=utf-8');
  assert.match(res.headers.get('Link') || '', /rel="api-catalog"/);
  assert.match(res.headers.get('Link') || '', /rel="ai-catalog"/);
  assert.match(res.headers.get('Link') || '', /rel="describedby"/);
  assert.match(res.headers.get('Link') || '', /rel="alternate"; type="text\/markdown"/);
  assert.equal(res.headers.get('Vary'), 'Accept');
  assert.equal(await res.text(), '<html><body>GR Link</body></html>');
}

// 2. Agent Markdown negotiation on gr-link
{
  const res = await worker.fetch(new Request('https://gr-link.liljackson.org/', { headers: { Accept: 'text/markdown' } }));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('Content-Type'), 'text/markdown; charset=utf-8');
  assert.equal(res.headers.get('Vary'), 'Accept');
  assert.ok(Number(res.headers.get('x-markdown-tokens')) >= 1);
  assert.match(await res.text(), /^# GR Link/);
}

// 3. Agent Markdown negotiation on mirroview (root & localized route)
for (const path of ['/', '/zh-Hans/']) {
  const res = await worker.fetch(new Request(`https://mirroview.liljackson.org${path}`, { headers: { Accept: 'text/markdown' } }));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('Content-Type'), 'text/markdown; charset=utf-8');
  assert.equal(res.headers.get('Vary'), 'Accept');
  assert.ok(Number(res.headers.get('x-markdown-tokens')) >= 1);
  assert.match(await res.text(), /^# mirroview/);
}

// 4. /.well-known/api-catalog & ai-catalog.json MIME types
{
  const res = await worker.fetch(new Request('https://gr-link.liljackson.org/.well-known/api-catalog'));
  assert.equal(res.headers.get('Content-Type'), 'application/linkset+json; charset=utf-8');
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), '*');
}
{
  const res = await worker.fetch(new Request('https://gr-link.liljackson.org/.well-known/ai-catalog.json'));
  assert.equal(res.headers.get('Content-Type'), 'application/ai-catalog+json; charset=utf-8');
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), '*');
}

// 5. Static CSS untouched on both hosts
for (const url of ['https://gr-link.liljackson.org/assets/css/tailwind.css', 'https://mirroview.liljackson.org/styles.css']) {
  const res = await worker.fetch(new Request(url, { headers: { Accept: 'text/markdown' } }));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('Content-Type'), 'text/css');
  assert.equal(res.headers.get('Link'), null);
  assert.equal(res.headers.get('Vary'), null);
}

console.log('PASS — liljackson-agentready-edge worker unit tests passed (all 5 suites)');
