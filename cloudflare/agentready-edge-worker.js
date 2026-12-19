/**
 * Optional Cloudflare Worker edge enhancement for gr-link.liljackson.org.
 *
 * Capabilities:
 * 1. RFC 8288 HTTP Link headers for AgentReady discovery on HTML/Markdown responses
 *    (api-catalog, describedby /llms.txt, agent-skills index, and page-level Markdown mirror).
 * 2. True Accept: text/markdown content negotiation — fetches the companion .md mirror
 *    from origin and returns Content-Type: text/markdown; charset=utf-8, Vary: Accept,
 *    and x-markdown-tokens.
 * 3. Proper application/linkset+json MIME type for /.well-known/api-catalog.
 *
 * Not deployed automatically; bind to route gr-link.liljackson.org/* in Cloudflare when ready.
 */

const SITE_ORIGIN = 'https://gr-link.liljackson.org';

const MARKDOWN_MAP = new Map([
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
]);

const BASE_DISCOVERY_LINKS = [
  `<${SITE_ORIGIN}/.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json"`,
  `<${SITE_ORIGIN}/llms.txt>; rel="describedby"; type="text/markdown"`,
  `<${SITE_ORIGIN}/.well-known/agent-skills/index.json>; rel="https://agentskills.io/rel/index"; type="application/json"`,
];

function parseQuality(acceptHeader, targetMime) {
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

function prefersMarkdown(acceptHeader) {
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

function buildLinkHeader(mdPath) {
  const links = [...BASE_DISCOVERY_LINKS];
  if (mdPath) {
    links.push(`<${SITE_ORIGIN}${mdPath}>; rel="alternate"; type="text/markdown"`);
  }
  return links.join(', ');
}

function estimateMarkdownTokens(markdown) {
  const trimmed = markdown.trim();
  if (!trimmed) return 0;
  return Math.max(1, Math.ceil(trimmed.length / 4));
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const method = request.method.toUpperCase();
    const mdPath = MARKDOWN_MAP.get(url.pathname) || null;

    if ((method === 'GET' || method === 'HEAD') && mdPath && prefersMarkdown(request.headers.get('Accept'))) {
      const mdUrl = new URL(mdPath, url.origin);
      const mdResponse = await fetch(new Request(mdUrl.toString(), { method: 'GET' }));
      if (mdResponse.ok) {
        const body = await mdResponse.text();
        const headers = new Headers(mdResponse.headers);
        headers.set('Content-Type', 'text/markdown; charset=utf-8');
        headers.set('x-markdown-tokens', String(estimateMarkdownTokens(body)));
        headers.set('Link', buildLinkHeader(mdPath));
        appendVaryAccept(headers);
        return new Response(method === 'HEAD' ? null : body, {
          status: mdResponse.status,
          statusText: mdResponse.statusText,
          headers,
        });
      }
    }

    const originResponse = await fetch(request);
    const headers = new Headers(originResponse.headers);

    if (url.pathname === '/.well-known/api-catalog' && originResponse.ok) {
      headers.set('Content-Type', 'application/linkset+json; charset=utf-8');
    }

    const contentType = (headers.get('Content-Type') || '').toLowerCase();
    if (contentType.includes('text/html') || contentType.includes('text/markdown')) {
      headers.set('Link', buildLinkHeader(mdPath));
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
