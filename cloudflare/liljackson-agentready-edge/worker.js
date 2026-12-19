/**
 * Unified Cloudflare Edge Worker (`liljackson-agentready-edge`) for:
 *   - gr-link.liljackson.org/*
 *   - mirroview.liljackson.org/*
 *
 * Non-intrusive HTTP edge layer on top of GitHub Pages origins:
 * 1. RFC 8288 HTTP `Link` discovery headers on HTML/Markdown responses
 *    (api-catalog, ai-catalog, describedby /llms.txt, agent-skills index,
 *    and page-level `alternate` text/markdown mirror).
 * 2. True `Accept: text/markdown` content negotiation serving the companion
 *    `.md` mirror with `Content-Type: text/markdown; charset=utf-8`,
 *    `Vary: Accept`, `Content-Signal`, and `x-markdown-tokens` — safely
 *    falling back to origin HTML if a mirror is absent or non-200.
 * 3. Standards-compliant MIME types on `/.well-known/` manifests:
 *    - `application/linkset+json; charset=utf-8` for `/.well-known/api-catalog`
 *    - `application/ai-catalog+json; charset=utf-8` for `/.well-known/ai-catalog.json` & `/.well-known/ard.json`
 *    - `application/json; charset=utf-8` for `/.well-known/agent-skills/index.json` & `/.well-known/agent-card.json`
 * 4. Zero interference with browsers (`Accept: text/html`) or static assets
 *    (`.css`, `.js`, images, fonts, media, XML, etc.).
 */

const CONTENT_SIGNAL = 'ai-train=no, search=yes, ai-input=yes';

const MIRROVIEW_LOCALES = [
  'zh-Hans',
  'zh-Hant',
  'ja',
  'ko',
  'de',
  'fr',
  'es',
  'it',
  'pt-BR',
];

function buildMirroviewMarkdownMap() {
  const entries = [
    ['/', '/index.md'],
    ['/index.html', '/index.md'],
    ['/privacy.html', '/privacy.md'],
    ['/terms.html', '/terms.md'],
    ['/support.html', '/support.md'],
  ];
  for (const locale of MIRROVIEW_LOCALES) {
    entries.push([`/${locale}/`, '/index.md']);
    entries.push([`/${locale}/index.html`, '/index.md']);
    entries.push([`/${locale}/privacy.html`, '/privacy.md']);
    entries.push([`/${locale}/terms.html`, '/terms.md']);
    entries.push([`/${locale}/support.html`, '/support.md']);
  }
  return new Map(entries);
}

const SITES = new Map([
  [
    'gr-link.liljackson.org',
    {
      origin: 'https://gr-link.liljackson.org',
      markdownMap: new Map([
        ['/', '/index.md'],
        ['/index.html', '/index.md'],
        ['/zh/', '/zh/index.md'],
        ['/zh/index.html', '/zh/index.md'],
        ['/ja/', '/ja/index.md'],
        ['/ja/index.html', '/ja/index.md'],
        ['/ko/', '/ko/index.md'],
        ['/ko/index.html', '/ko/index.md'],
        ['/compatible-cameras/', '/compatible-cameras/index.md'],
        ['/compatible-cameras/index.html', '/compatible-cameras/index.md'],
        ['/zh/compatible-cameras/', '/zh/compatible-cameras/index.md'],
        ['/ja/compatible-cameras/', '/ja/compatible-cameras/index.md'],
        ['/ko/compatible-cameras/', '/ko/compatible-cameras/index.md'],
        ['/guide/', '/guide/index.md'],
        ['/guide/index.html', '/guide/index.md'],
        ['/zh/guide/', '/zh/guide/index.md'],
        ['/ja/guide/', '/ja/guide/index.md'],
        ['/ko/guide/', '/ko/guide/index.md'],
        ['/harmonyos/privacy-zh.html', '/harmonyos/index.md'],
        ['/support.html', '/support.md'],
        ['/privacy.html', '/privacy.md'],
      ]),
    },
  ],
  [
    'mirroview.liljackson.org',
    {
      origin: 'https://mirroview.liljackson.org',
      markdownMap: buildMirroviewMarkdownMap(),
    },
  ],
]);

export function parseQuality(acceptHeader, targetMime) {
  if (!acceptHeader) return -1;
  let best = -1;
  for (const part of acceptHeader.split(',')) {
    const [rawType, ...params] = part.trim().split(';');
    if (rawType.trim().toLowerCase() !== targetMime) continue;
    let q = 1;
    for (const param of params) {
      const [key, val] = param.trim().split('=');
      if (key === 'q' && val !== undefined) {
        const parsed = Number.parseFloat(val);
        if (!Number.isNaN(parsed)) q = parsed;
      }
    }
    if (q > best) best = q;
  }
  return best;
}

export function prefersMarkdown(acceptHeader) {
  const mdQ = parseQuality(acceptHeader, 'text/markdown');
  if (mdQ <= 0) return false;
  const htmlQ = parseQuality(acceptHeader, 'text/html');
  return htmlQ < 0 || mdQ >= htmlQ;
}

function appendVaryAccept(headers) {
  const existing = headers.get('Vary');
  if (!existing) {
    headers.set('Vary', 'Accept');
    return;
  }
  const values = existing.split(',').map((v) => v.trim().toLowerCase());
  if (!values.includes('accept')) {
    headers.set('Vary', `${existing}, Accept`);
  }
}

export function buildLinkHeader(origin, mdPath) {
  const links = [
    `<${origin}/.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json"`,
    `<${origin}/.well-known/ai-catalog.json>; rel="ai-catalog"; type="application/ai-catalog+json"`,
    `<${origin}/llms.txt>; rel="describedby"; type="text/markdown"`,
    `<${origin}/.well-known/agent-skills/index.json>; rel="https://agentskills.io/rel/index"; type="application/json"`,
  ];
  if (mdPath) {
    links.push(`<${origin}${mdPath}>; rel="alternate"; type="text/markdown"`);
  }
  return links.join(', ');
}

export function estimateMarkdownTokens(markdown) {
  const trimmed = markdown.trim();
  if (!trimmed) return 0;
  return Math.max(1, Math.ceil(trimmed.length / 4));
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const site = SITES.get(url.hostname.toLowerCase());
    if (!site) {
      return fetch(request);
    }

    const method = request.method.toUpperCase();
    if (method !== 'GET' && method !== 'HEAD') {
      return fetch(request);
    }

    const mdPath = site.markdownMap.get(url.pathname) || null;

    if (mdPath && prefersMarkdown(request.headers.get('Accept'))) {
      const mdUrl = new URL(mdPath, url.origin);
      const mdResponse = await fetch(
        new Request(mdUrl.toString(), {
          method: 'GET',
          headers: { Accept: 'text/markdown, text/plain;q=0.9' },
        }),
      );
      if (mdResponse.ok) {
        const body = await mdResponse.text();
        const headers = new Headers(mdResponse.headers);
        headers.set('Content-Type', 'text/markdown; charset=utf-8');
        headers.set('Content-Signal', CONTENT_SIGNAL);
        headers.set('x-markdown-tokens', String(estimateMarkdownTokens(body)));
        headers.set('Link', buildLinkHeader(site.origin, mdPath));
        appendVaryAccept(headers);
        headers.delete('Content-Length');
        return new Response(method === 'HEAD' ? null : body, {
          status: mdResponse.status,
          statusText: mdResponse.statusText,
          headers,
        });
      }
    }

    const originResponse = await fetch(request);
    if (!originResponse.ok) {
      return originResponse;
    }

    const pathname = url.pathname;
    const isApiCatalog = pathname === '/.well-known/api-catalog';
    const isAiCatalog = pathname === '/.well-known/ai-catalog.json' || pathname === '/.well-known/ard.json';
    const isWellKnownJson =
      pathname === '/.well-known/agent-skills/index.json' || pathname === '/.well-known/agent-card.json';
    const contentType = (originResponse.headers.get('Content-Type') || '').toLowerCase();
    const isHtmlOrMd = contentType.includes('text/html') || contentType.includes('text/markdown');

    // Pass static assets (CSS, JS, images, fonts, XML, etc.) through untouched.
    if (!isApiCatalog && !isAiCatalog && !isWellKnownJson && !isHtmlOrMd) {
      return originResponse;
    }

    const headers = new Headers(originResponse.headers);

    if (isApiCatalog) {
      headers.set('Content-Type', 'application/linkset+json; charset=utf-8');
      headers.set('Access-Control-Allow-Origin', '*');
      headers.set('Link', buildLinkHeader(site.origin, null));
    } else if (isAiCatalog) {
      headers.set('Content-Type', 'application/ai-catalog+json; charset=utf-8');
      headers.set('Access-Control-Allow-Origin', '*');
    } else if (isWellKnownJson) {
      headers.set('Content-Type', 'application/json; charset=utf-8');
      headers.set('Access-Control-Allow-Origin', '*');
    }

    if (isHtmlOrMd) {
      headers.set('Link', buildLinkHeader(site.origin, mdPath));
      headers.set('Content-Signal', CONTENT_SIGNAL);
      if (mdPath) {
        appendVaryAccept(headers);
      }
    }

    return new Response(originResponse.body, {
      status: originResponse.status,
      statusText: originResponse.statusText,
      headers,
    });
  },
};
