# Security and publication boundary

GR Web is a public static site. Treat every tracked file and every Git commit as publicly readable, even when a file is later deleted.

## Never commit

- App source code, camera protocol research, private implementation notes, logs, or unpublished roadmaps.
- API keys, tokens, certificates, provisioning profiles, `.env` files, or credentials.
- Absolute paths that identify a developer's computer or sibling private repositories.
- Raw support attachments, diagnostic logs, camera credentials, or personal photo metadata.

Keep private working material outside this repository. `.gitignore` only prevents new files from being added; it does not remove data from Git history.

## Before publishing

1. Run `npm run check`.
2. Review `git diff --cached` and `git status --short`.
3. Confirm downloadable media and recipe previews are licensed for redistribution and contain no unwanted metadata.
4. Deploy only committed files. Do not serve the repository root with a generic local file server on a public interface.

## Production headers

The HTML contains a defense-in-depth CSP meta policy, but the CDN must set the authoritative response headers. Configure Cloudflare to add at least:

```text
Content-Security-Policy: default-src 'self'; script-src 'self' 'sha256-DLOn2yTI/X8Ago6dFmxox9CrD3TNPkXh2WH8HA7Z06A='; style-src 'self'; font-src 'self'; img-src 'self' data:; media-src 'self'; connect-src 'none'; object-src 'none'; frame-src 'none'; worker-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
```

`frame-ancestors` must be sent as an HTTP response header; browsers do not enforce it from a CSP meta element.

## If a secret is committed

Revoke or rotate the secret first. Removing the file in a later commit is not sufficient. Then assess whether the Git history must be rewritten and whether cached copies need removal.
