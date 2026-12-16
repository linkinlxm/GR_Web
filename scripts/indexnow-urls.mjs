export const SITE = 'https://gr-link.liljackson.org';

export function sitemapUrls(sitemapXml) {
  return [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1].trim());
}

// Maps a repo file path to its published URL, or null when the file is not a page.
export function fileToUrl(file) {
  if (!file.endsWith('.html')) return null;
  const path = file.endsWith('index.html') ? file.slice(0, -'index.html'.length) : file;
  return `${SITE}/${path}`;
}

// Only pages listed in the sitemap are submitted, so drafts and 404.html stay out.
export function changedUrls(changedFiles, sitemapXml) {
  const listed = new Set(sitemapUrls(sitemapXml));
  const urls = changedFiles.map(fileToUrl).filter((url) => url && listed.has(url));
  return [...new Set(urls)];
}

export function buildPayload(urls, key) {
  const { host } = new URL(SITE);
  return { host, key, keyLocation: `${SITE}/${key}.txt`, urlList: urls };
}
