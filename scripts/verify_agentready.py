#!/usr/bin/env python3
"""Local AgentReady compliance verifier for GR_Web.

Starts an ephemeral local HTTP server rooted at the repository directory and
validates all AgentReady / Cloudflare Agent Readiness artifacts, HTTP reachability,
RFC 9727 api-catalog structure, Agent Skills SHA-256 digest integrity, A2A Agent Card,
ARD manifest, JSON-LD, WebMCP script syntax, Cloudflare edge Worker syntax, and
existing GR_Web Node validation checks.
"""

from __future__ import annotations

import functools
import hashlib
import http.server
import json
import re
import subprocess
import sys
import threading
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE_ORIGIN = "https://gr-link.liljackson.org"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args: object) -> None:  # noqa: A002
        return


def start_server(directory: Path) -> tuple[http.server.ThreadingHTTPServer, str]:
    handler = functools.partial(QuietHandler, directory=str(directory))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, f"http://127.0.0.1:{port}"


def fetch(base_url: str, path: str) -> tuple[int, bytes]:
    if path.startswith(SITE_ORIGIN):
        path = path[len(SITE_ORIGIN):]
    if not path.startswith("/"):
        path = "/" + path
    url = base_url + path
    req = urllib.request.Request(url, method="GET")
    try:
        with urllib.request.urlopen(req, timeout=5) as resp:
            return resp.status, resp.read()
    except urllib.error.HTTPError as exc:
        return exc.code, b""


def check_url_200(base_url: str, target: str, context: str, errors: list[str]) -> bytes:
    parsed = urllib.parse.urlparse(target)
    if parsed.scheme in ("http", "https") and f"{parsed.scheme}://{parsed.netloc}" != SITE_ORIGIN:
        return b""
    path = parsed.path or "/"
    status, body = fetch(base_url, path)
    if status != 200:
        errors.append(f"{context}: expected HTTP 200 for {target} (path {path}), got {status}")
    return body


def main() -> int:
    errors: list[str] = []
    checks_passed: list[str] = []

    if not (ROOT / ".nojekyll").exists():
        errors.append("Missing .nojekyll (required for GitHub Pages to serve /.well-known/)")
    else:
        checks_passed.append(".nojekyll present")

    server, base_url = start_server(ROOT)
    try:
        # 1. robots.txt & Content Signals
        robots_bytes = check_url_200(base_url, "/robots.txt", "robots.txt", errors)
        robots_txt = robots_bytes.decode("utf-8", errors="replace")
        for needle in [
            "Content-Signal: ai-train=no, search=yes, ai-input=yes",
            "User-agent: OAI-SearchBot",
            "User-agent: Claude-SearchBot",
            "User-agent: PerplexityBot",
            "User-agent: ChatGPT-User",
            "User-agent: Claude-User",
            "User-agent: Perplexity-User",
            "User-agent: GPTBot",
            "User-agent: ClaudeBot",
            "User-agent: CCBot",
            "User-agent: Google-Extended",
            "User-agent: Bytespider",
            f"Sitemap: {SITE_ORIGIN}/sitemap.xml",
        ]:
            if needle not in robots_txt:
                errors.append(f"robots.txt: missing required line `{needle}`")
        if not any(e.startswith("robots.txt") for e in errors):
            checks_passed.append("robots.txt bot rules + Cloudflare Content-Signal")

        # 2. sitemap.xml
        sitemap_bytes = check_url_200(base_url, "/sitemap.xml", "sitemap.xml", errors)
        sitemap_locs: list[str] = []
        try:
            xml_root = ET.fromstring(sitemap_bytes)
            ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
            for url_el in xml_root.findall("sm:url", ns):
                loc_el = url_el.find("sm:loc", ns)
                lastmod_el = url_el.find("sm:lastmod", ns)
                if loc_el is None or not (loc_el.text or "").strip():
                    errors.append("sitemap.xml: <url> missing <loc>")
                    continue
                loc = loc_el.text.strip()
                sitemap_locs.append(loc)
                if lastmod_el is None or not re.match(r"^\d{4}-\d{2}-\d{2}$", (lastmod_el.text or "").strip()):
                    errors.append(f"sitemap.xml: invalid or missing <lastmod> for {loc}")
                check_url_200(base_url, loc, "sitemap.xml", errors)
        except ET.ParseError as exc:
            errors.append(f"sitemap.xml: XML parse error: {exc}")

        required_sitemap_paths = [
            "/",
            "/zh/",
            "/ja/",
            "/ko/",
            "/guide/",
            "/compatible-cameras/",
            "/support.html",
            "/privacy.html",
            "/tour.html",
            "/harmonyos/privacy-zh.html",
            "/chikkemu/support.html",
            "/chikkemu/privacy.html",
        ]
        for req_path in required_sitemap_paths:
            full = SITE_ORIGIN + req_path
            if full not in sitemap_locs:
                errors.append(f"sitemap.xml: missing expected public page {full}")
        if not any(e.startswith("sitemap.xml") for e in errors):
            checks_passed.append(f"sitemap.xml valid XML ({len(sitemap_locs)} URLs all HTTP 200)")

        # 3. llms.txt & llms-full.txt
        llms_bytes = check_url_200(base_url, "/llms.txt", "llms.txt", errors)
        llms_txt = llms_bytes.decode("utf-8", errors="replace")
        for url_match in re.findall(r"https://gr-link\.liljackson\.org/[^\s)\">]+", llms_txt):
            check_url_200(base_url, url_match, "llms.txt link", errors)
        llms_full_bytes = check_url_200(base_url, "/llms-full.txt", "llms-full.txt", errors)
        if len(llms_full_bytes) < 1000:
            errors.append("llms-full.txt: unexpectedly short")
        if not any(e.startswith("llms") for e in errors):
            checks_passed.append("llms.txt & llms-full.txt valid with all internal links HTTP 200")

        # 4. Key Markdown mirrors
        md_mirrors = [
            "/index.md",
            "/support.md",
            "/privacy.md",
            "/harmonyos/index.md",
            "/compatible-cameras/index.md",
            "/guide/index.md",
            "/zh/index.md",
            "/ja/index.md",
            "/ko/index.md",
        ]
        for md_path in md_mirrors:
            body = check_url_200(base_url, md_path, "Markdown mirror", errors)
            if len(body.strip()) < 100:
                errors.append(f"Markdown mirror {md_path}: content too short")
        if not any(e.startswith("Markdown mirror") for e in errors):
            checks_passed.append(f"Markdown mirrors verified ({len(md_mirrors)} files HTTP 200)")

        # 5. /.well-known/api-catalog (RFC 9727)
        catalog_bytes = check_url_200(base_url, "/.well-known/api-catalog", "api-catalog", errors)
        try:
            catalog = json.loads(catalog_bytes)
            linkset = catalog.get("linkset")
            if not isinstance(linkset, list) or not linkset:
                errors.append("api-catalog: missing non-empty `linkset` array")
            else:
                entry = linkset[0]
                if entry.get("anchor") != f"{SITE_ORIGIN}/":
                    errors.append(f"api-catalog: unexpected anchor {entry.get('anchor')}")
                for rel in [
                    "describedby",
                    "service-doc",
                    "alternate",
                    "item",
                    "https://agentskills.io/rel/index",
                ]:
                    targets = entry.get(rel)
                    if not isinstance(targets, list) or not targets:
                        errors.append(f"api-catalog: missing relation `{rel}`")
                        continue
                    for item in targets:
                        href = item.get("href", "")
                        if not href:
                            errors.append(f"api-catalog: missing href in `{rel}`")
                        else:
                            check_url_200(base_url, href, f"api-catalog[{rel}]", errors)
        except json.JSONDecodeError as exc:
            errors.append(f"api-catalog: invalid JSON: {exc}")
        if not any(e.startswith("api-catalog") for e in errors):
            checks_passed.append("/.well-known/api-catalog valid RFC 9727 linkset+json")

        # 6. /.well-known/agent-skills/index.json + exact SHA-256 verification
        skills_bytes = check_url_200(base_url, "/.well-known/agent-skills/index.json", "agent-skills", errors)
        try:
            skills_doc = json.loads(skills_bytes)
            if skills_doc.get("$schema") != "https://schemas.agentskills.io/discovery/0.2.0/schema.json":
                errors.append("agent-skills: $schema must be discovery/0.2.0/schema.json")
            skills = skills_doc.get("skills", [])
            if not isinstance(skills, list) or not skills:
                errors.append("agent-skills: missing skills array")
            for skill in skills:
                skill_url = skill.get("url", "")
                declared_digest = skill.get("digest", "")
                skill_bytes = check_url_200(base_url, skill_url, f"agent-skills[{skill.get('name')}]", errors)
                actual_digest = "sha256:" + hashlib.sha256(skill_bytes).hexdigest()
                if declared_digest != actual_digest:
                    errors.append(
                        f"agent-skills[{skill.get('name')}]: digest mismatch "
                        f"(declared {declared_digest}, actual {actual_digest})"
                    )
        except json.JSONDecodeError as exc:
            errors.append(f"agent-skills: invalid JSON: {exc}")
        if not any(e.startswith("agent-skills") for e in errors):
            checks_passed.append("/.well-known/agent-skills/index.json + SKILL.md SHA-256 match")

        # 7. /.well-known/agent-card.json (A2A 1.0)
        card_bytes = check_url_200(base_url, "/.well-known/agent-card.json", "agent-card", errors)
        try:
            card = json.loads(card_bytes)
            for field in ["name", "description", "url", "version", "supportedInterfaces", "capabilities", "skills"]:
                if field not in card:
                    errors.append(f"agent-card: missing field `{field}`")
            interfaces = card.get("supportedInterfaces")
            if not isinstance(interfaces, list) or not interfaces:
                errors.append("agent-card: `supportedInterfaces` must be a non-empty array")
            else:
                for iface in interfaces:
                    for key in ("url", "protocolBinding", "protocolVersion"):
                        if not iface.get(key):
                            errors.append(f"agent-card: supportedInterfaces entry missing `{key}`")
            for sk in card.get("skills", []):
                if sk.get("documentationUrl"):
                    check_url_200(base_url, sk["documentationUrl"], "agent-card skill doc", errors)
        except json.JSONDecodeError as exc:
            errors.append(f"agent-card: invalid JSON: {exc}")
        if not any(e.startswith("agent-card") for e in errors):
            checks_passed.append("/.well-known/agent-card.json valid A2A 1.0 metadata")

        # 8. /.well-known/ard.json & /.well-known/ai-catalog.json (ARD 0.9)
        for ard_path in ("/.well-known/ard.json", "/.well-known/ai-catalog.json"):
            ard_bytes = check_url_200(base_url, ard_path, ard_path, errors)
            try:
                ard = json.loads(ard_bytes)
                entries = ard.get("entries")
                if not isinstance(entries, list) or not entries:
                    errors.append(f"{ard_path}: missing non-empty `entries` array")
                else:
                    for entry in entries:
                        for req in ("identifier", "type", "url"):
                            if not entry.get(req):
                                errors.append(f"{ard_path}: entry missing `{req}`")
                        if "data" in entry:
                            errors.append(f"{ard_path}: entry must not specify both `url` and `data`")
                        if entry.get("url"):
                            check_url_200(base_url, entry["url"], f"{ard_path} entry[{entry.get('identifier')}]", errors)
                for key, val in (ard.get("discovery") or {}).items():
                    check_url_200(base_url, val, f"{ard_path} discovery[{key}]", errors)
                for mirror in ard.get("markdownMirrors") or []:
                    check_url_200(base_url, mirror["html"], f"{ard_path} mirror html", errors)
                    check_url_200(base_url, mirror["markdown"], f"{ard_path} mirror md", errors)
                webmcp_script = (ard.get("webmcp") or {}).get("script")
                if webmcp_script:
                    check_url_200(base_url, webmcp_script, f"{ard_path} webmcp script", errors)
            except json.JSONDecodeError as exc:
                errors.append(f"{ard_path}: invalid JSON: {exc}")
        if not any(e.startswith(("/.well-known/ard.json", "/.well-known/ai-catalog.json")) for e in errors):
            checks_passed.append("/.well-known/ard.json & /.well-known/ai-catalog.json valid ARD 0.9 with all endpoints HTTP 200")

        # 9. Homepage HTML head links, JSON-LD, WebMCP script, and link reachability
        html_pages = [
            "/",
            "/support.html",
            "/privacy.html",
            "/compatible-cameras/",
            "/guide/",
            "/harmonyos/privacy-zh.html",
            "/zh/",
            "/ja/",
            "/ko/",
        ]
        for page in html_pages:
            html = check_url_200(base_url, page, f"HTML[{page}]", errors).decode("utf-8", errors="replace")
            if 'rel="describedby"' not in html or "/llms.txt" not in html:
                errors.append(f"HTML[{page}]: missing describedby /llms.txt link")
            if 'rel="api-catalog"' not in html or "/.well-known/api-catalog" not in html:
                errors.append(f"HTML[{page}]: missing api-catalog link")
            if 'rel="alternate" type="text/markdown"' not in html:
                errors.append(f"HTML[{page}]: missing Markdown alternate link")
            for link_href in re.findall(r'<link[^>]+href="([^"]+)"', html):
                resolved = urllib.parse.urljoin(SITE_ORIGIN + page, link_href)
                check_url_200(base_url, resolved, f"HTML[{page}] <link>", errors)

        index_html = check_url_200(base_url, "/", "index.html", errors).decode("utf-8", errors="replace")
        if 'src="assets/js/webmcp.js"' not in index_html:
            errors.append("index.html: missing deferred assets/js/webmcp.js script")
        ld_matches = re.findall(r'<script type="application/ld\+json">([\s\S]*?)</script>', index_html)
        if not ld_matches:
            errors.append("index.html: missing JSON-LD block")
        else:
            try:
                ld_data = json.loads(ld_matches[0])
                graph = ld_data.get("@graph", [])
                types = {item.get("@type") for item in graph if isinstance(item, dict)}
                for req_type in ("SoftwareApplication", "Organization", "WebSite", "FAQPage"):
                    if req_type not in types:
                        errors.append(f"index.html: JSON-LD @graph missing `{req_type}`")
            except json.JSONDecodeError as exc:
                errors.append(f"index.html: invalid JSON-LD: {exc}")
        if not any(e.startswith(("HTML[", "index.html")) for e in errors):
            checks_passed.append("HTML discovery links, JSON-LD (@graph), and WebMCP script verified")

    finally:
        server.shutdown()
        server.server_close()

    # 10. JS syntax checks + existing GR_Web validation scripts
    for js_file in ("assets/js/webmcp.js", "cloudflare/agentready-edge-worker.js"):
        res = subprocess.run(["node", "--check", str(ROOT / js_file)], capture_output=True, text=True)
        if res.returncode != 0:
            errors.append(f"{js_file}: node --check failed: {res.stderr.strip()}")
        else:
            checks_passed.append(f"{js_file} syntax OK")

    for npm_cmd in (["npm", "run", "validate:geo"], ["npm", "run", "security:check"], ["npm", "test"]):
        res = subprocess.run(npm_cmd, cwd=ROOT, capture_output=True, text=True)
        if res.returncode != 0:
            errors.append(f"{' '.join(npm_cmd)} failed:\n{res.stdout}\n{res.stderr}")
        else:
            checks_passed.append(" ".join(npm_cmd))

    if errors:
        print("FAIL — AgentReady verification found issues:", file=sys.stderr)
        for err in errors:
            print(f"  - {err}", file=sys.stderr)
        return 1

    print("PASS — All AgentReady & GR_Web checks succeeded:")
    for item in checks_passed:
        print(f"  [OK] {item}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
