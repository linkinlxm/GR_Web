import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const publishable = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], { cwd: root })
  .toString('utf8')
  .split('\0')
  .filter(Boolean);
const errors = [];

const forbiddenNames = [
  /(^|\/)\.env(?:\.|$)/i,
  /(^|\/)(?:id_rsa|id_ed25519)(?:\.|$)/i,
  /\.(?:pem|p12|pfx|mobileprovision)$/i,
  /(^|\/)(?:credentials?|secrets?)(?:\.|\/|$)/i,
  /(^|\/)\.claude\//i,
  /(^|\/)koubou\//i,
];

for (const file of publishable) {
  if (forbiddenNames.some((pattern) => pattern.test(file))) {
    errors.push(`${file}: sensitive filename must not be tracked`);
  }
}

const textExtensions = new Set([
  '', '.css', '.html', '.js', '.json', '.md', '.mjs', '.txt', '.xml', '.yaml', '.yml',
]);
const secretPatterns = [
  ['AWS access key', /AKIA[0-9A-Z]{16}/],
  ['Google API key', /AIza[0-9A-Za-z_-]{35}/],
  ['GitHub token', /gh[pousr]_[A-Za-z0-9_]{20,}/],
  ['OpenAI-style secret key', /sk-[A-Za-z0-9_-]{20,}/],
  ['private key', /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],
];

for (const file of publishable) {
  if (!textExtensions.has(extname(file).toLowerCase())) continue;
  const contents = await readFile(join(root, file), 'utf8');
  if (/\/(?:Users|home)\/[^/\s]+\//.test(contents) || /[A-Z]:\\Users\\[^\\\s]+\\/i.test(contents)) {
    errors.push(`${file}: contains an absolute user-directory path`);
  }
  for (const [label, pattern] of secretPatterns) {
    if (pattern.test(contents)) errors.push(`${file}: contains a possible ${label}`);
  }
}

const htmlFiles = publishable.filter((file) => file.endsWith('.html'));
for (const file of htmlFiles) {
  const html = await readFile(join(root, file), 'utf8');
  if (!html.includes('http-equiv="Content-Security-Policy"')) errors.push(`${file}: missing CSP meta policy`);
  if (!html.includes('name="referrer" content="strict-origin-when-cross-origin"')) errors.push(`${file}: missing referrer policy`);
  if (/https:\/\/fonts\.(?:googleapis|gstatic)\.com/i.test(html)) errors.push(`${file}: loads third-party Google Fonts`);
  if (/<[^>]+\sstyle=/i.test(html)) errors.push(`${file}: inline style would weaken the CSP`);
  if (/\son[a-z]+\s*=/i.test(html)) errors.push(`${file}: inline event handler would weaken the CSP`);
  if (html.includes("'unsafe-inline'")) errors.push(`${file}: CSP allows unsafe inline content`);
  for (const match of html.matchAll(/<script(?![^>]+\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)) {
    const hash = createHash('sha256').update(match[1]).digest('base64');
    if (!html.includes(`'sha256-${hash}'`)) errors.push(`${file}: inline script is missing its CSP hash`);
  }
}

const localFontCss = await readFile(join(root, 'assets/fonts/plus-jakarta.css'), 'utf8');
if (/https?:\/\//i.test(localFontCss)) errors.push('assets/fonts/plus-jakarta.css: font files must be self-hosted');

if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Security check passed: ${publishable.length} publishable files and ${htmlFiles.length} HTML pages checked.`);
}
