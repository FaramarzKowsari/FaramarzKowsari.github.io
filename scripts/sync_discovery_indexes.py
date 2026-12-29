#!/usr/bin/env python3
"""Synchronize discovery surfaces with the actual published book cards.

Only catalog, navigation indexes, structured list metadata and sitemap index
are changed; individual book landing pages and the manuscripts are untouched.
For books absent from catalog.json, use existing visible metadata and Book
JSON-LD rather than generating unverified descriptions or publication facts.
"""
from __future__ import annotations

import html
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.parse import urlparse, parse_qs
from xml.etree import ElementTree
from build_ai_discovery import book_entry

ROOT = Path(__file__).resolve().parents[1]
BOOKS = ROOT / "books"
SITE = "https://faramarzkowsari.github.io"
BOOKS_URL = SITE + "/books/"
SCRIPT = re.compile(r'(<script\b[^>]*type=["\']application/ld\+json["\'][^>]*>)(.*?)(</script>)', re.I | re.S)
CARD = re.compile(r'<h2>\s*<a href="\./([^/]+)/">(.*?)</a>\s*</h2>', re.I | re.S)
TEXT_ENTRY = re.compile(r'<article\b[^>]*class="[^"]*\bbook-entry\b[^"]*"[^>]*>\s*<h3><a href="([^"]+)"', re.I | re.S)
LLMS_ENTRY = re.compile(r'^- \[.*?\]\((https://faramarzkowsari.github.io/books/[^/]+/)\)', re.M)
FULL_ENTRY = re.compile(r'^- Canonical page: (https://faramarzkowsari.github.io/books/[^/]+/)', re.M)
PROJECT_START = "<!-- public-project-index:start -->"
PROJECT_END = "<!-- public-project-index:end -->"


def clean(s):
    return re.sub(r"\s+", " ", str(s or "")).strip()


def strip_tags(s):
    return clean(html.unescape(re.sub(r"<[^>]+>", "", s)))


def nodes(value):
    if isinstance(value, dict):
        yield value
        for child in value.values():
            if isinstance(child, (dict, list)):
                yield from nodes(child)
    elif isinstance(value, list):
        for child in value:
            yield from nodes(child)


def is_type(node, kind):
    value = node.get("@type")
    return value == kind or isinstance(value, list) and kind in value


class Metadata(HTMLParser):
    def __init__(self, page):
        super().__init__(convert_charrefs=True)
        self.meta = {}
        self.links = []
        self.canonical = None
        self.language = None
        self.feed(page)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "meta":
            k = a.get("name") or a.get("property")
            if k and a.get("content"):
                self.meta[k.lower()] = a["content"]
        if tag == "html":
            self.language = a.get("lang")
        if tag == "link" and a.get("rel") == "canonical":
            self.canonical = a.get("href")
        if tag == "a" and a.get("href"):
            self.links.append(a["href"])


def book_from_page(slug, title):
    path = BOOKS / slug / "index.html"
    page = path.read_text(encoding="utf-8")
    metadata = Metadata(page)
    url = BOOKS_URL + slug + "/"
    if metadata.canonical != url:
        raise ValueError(f"Canonical mismatch: {path}")
    book = None
    for match in SCRIPT.finditer(page):
        try:
            data = json.loads(match.group(2))
        except json.JSONDecodeError:
            continue
        book = next((n for n in nodes(data) if is_type(n, "Book")), None)
        if book:
            break
    if not book:
        raise ValueError(f"Missing Book schema: {path}")
    google = next((u for u in metadata.links if urlparse(u).hostname == "play.google.com" and urlparse(u).path.startswith("/store/books/details") and parse_qs(urlparse(u).query).get("id")), "")
    if not google:
        raise ValueError(f"No published Google Books destination: {path}")
    gid = parse_qs(urlparse(google).query)["id"][0]
    genres = book.get("genre")
    category = genres[0] if isinstance(genres, list) and genres else genres if isinstance(genres, str) else "Books"
    code = clean(book.get("inLanguage") or metadata.language)
    languages = {"en": "English", "fa": "Persian", "tr": "Turkish", "de": "German", "es": "Spanish", "fr": "French", "ru": "Russian", "pt": "Portuguese"}
    preview = next((u for u in metadata.links if urlparse(u).hostname == "play.google.com" and urlparse(u).path == "/books/reader" and gid in parse_qs(urlparse(u).query).get("id", [])), "")
    description = clean(book.get("description") or metadata.meta.get("description"))
    return {
        "slug": slug, "title": title, "subtitle": clean(book.get("alternativeHeadline")),
        "author": "Faramarz Kowsari", "language": languages.get(code.split("-")[0], code),
        "category": clean(category), "summary": description,
        "seo_description": clean(metadata.meta.get("description")) or description,
        "seo": {}, "key_topics": [], "learning": [], "target_audience": "",
        "url": url, "google_books_id": gid, "google_books_url": google,
        "preview_url": preview, "cover_url": metadata.meta.get("og:image", ""),
        "published_date": clean(book.get("datePublished")), "isbn": clean(book.get("isbn")),
        "doi": "", "page_count": book.get("numberOfPages") or "",
        "metadata_source": "published landing page metadata; no additional source-review claims",
    }


def update_jsonld_list(document, entries):
    changed = False
    def patch(m):
        nonlocal changed
        try:
            data = json.loads(m.group(2))
        except json.JSONDecodeError:
            return m.group(0)
        listing = next((n for n in nodes(data) if is_type(n, "ItemList") and "itemListElement" in n), None)
        if listing is None:
            return m.group(0)
        listing["numberOfItems"] = len(entries)
        listing["itemListElement"] = entries
        changed = True
        return m.group(1) + json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + m.group(3)
    result = SCRIPT.sub(patch, document)
    if not changed:
        raise ValueError("Could not find discovery ItemList")
    return result


def write_if_changed(path, text):
    if path.read_text(encoding="utf-8") != text:
        path.write_text(text, encoding="utf-8")
        return True
    return False


def set_count(text, pattern, count):
    result, n = re.subn(pattern, lambda m: m[1] + str(count) + m[2], text, count=1)
    if n != 1:
        raise ValueError("Discovery count marker missing")
    return result


def add_projects(text, section):
    text = re.sub(r"\n*" + re.escape(PROJECT_START) + r".*?" + re.escape(PROJECT_END) + r"\n*", "\n", text, flags=re.S)
    return text.rstrip() + "\n\n" + PROJECT_START + "\n" + section + "\n" + PROJECT_END + "\n"


def project_section():
    projects = json.loads((ROOT / "projects.json").read_text(encoding="utf-8"))
    rows = ["## Public research and software projects", "", "Project summaries and source repositories; use each canonical project page and its release/citation metadata for project-specific claims.", ""]
    for p in sorted(projects, key=lambda p: p.get("name", "").casefold()):
        name = p.get("name", "")
        url = p.get("html_url", "")
        if p.get("private") or p.get("fork") or p.get("archived") or not name or not url.startswith("https://github.com/FaramarzKowsari/") or name.lower() == "faramarzkowsaritest":
            continue
        suffix = " — " + clean(p.get("description")) if p.get("description") else ""
        if p.get("has_pages"):
            live = SITE + "/" + name + "/"
            rows.append(f"- [{name}]({live}){suffix} ([source repository]({url}))")
        else:
            rows.append(f"- [{name}]({url}){suffix}")
    return "\n".join(rows)


def sync():
    visual_path = BOOKS / "index.html"
    visual = visual_path.read_text(encoding="utf-8")
    cards = [(slug, strip_tags(title)) for slug, title in CARD.findall(visual)]
    if not cards or len({slug for slug, _ in cards}) != len(cards):
        raise ValueError("Missing or duplicate public cards; refusing to overwrite indexes")
    entries = [{"@type": "ListItem", "position": i, "url": BOOKS_URL + slug + "/", "name": title}
               for i, (slug, title) in enumerate(cards, 1)]
    expected = {entry["url"] for entry in entries}
    count = len(cards)

    path = BOOKS / "catalog.json"
    catalog = json.loads(path.read_text(encoding="utf-8"))
    existing = {book["url"]: book for book in catalog["books"]}
    if len(existing) != len(catalog["books"]) or set(existing) - expected:
        raise ValueError("Unexpected catalog entries; refusing to remove existing data")
    added = []
    for slug, title in cards:
        url = BOOKS_URL + slug + "/"
        if url not in existing:
            record = book_from_page(slug, title)
            catalog["books"].append(record)
            existing[url] = record
            added.append(record)
    catalog["book_count"] = count
    if set(existing) != expected:
        raise ValueError("Catalog reconciliation failed")
    new_catalog = json.dumps(catalog, ensure_ascii=False, indent=2) + "\n"

    # Reconcile visible index list metadata without rewriting any card.
    new_visual = set_count(update_jsonld_list(visual, entries), r'(<p id="completed-count"[^>]*>)\d+( books\.)', count)

    # Preserve existing, potentially richer text entries; append only missing ones.
    text_path = BOOKS / "all-books" / "index.html"
    text = text_path.read_text(encoding="utf-8")
    old_urls = TEXT_ENTRY.findall(text)
    if len(old_urls) != len(set(old_urls)) or set(old_urls) - expected:
        raise ValueError("Unexpected or duplicate text entries")
    missing = [existing[u["url"]] for u in entries if u["url"] not in old_urls]
    if missing:
        addition = '<section class="category" aria-labelledby="additional-discovery-books"><h2 id="additional-discovery-books">Additional published titles</h2>' + "\n".join(book_entry(b) for b in missing) + '</section>'
        text = text.replace("</main>", addition + "</main>", 1)
    new_text = set_count(update_jsonld_list(text, entries), r'(<p class="count">)\d+( public book pages in this index\.)', count)
    if set(TEXT_ENTRY.findall(new_text)) != expected or len(TEXT_ENTRY.findall(new_text)) != count:
        raise ValueError("Text index reconciliation failed")

    # Retain existing editorial descriptions in both text discovery files.
    project_text = project_section()
    llms_path = ROOT / "llms.txt"
    llms = llms_path.read_text(encoding="utf-8")
    existing_llms = LLMS_ENTRY.findall(llms)
    if len(existing_llms) != len(set(existing_llms)) or set(existing_llms) - expected:
        raise ValueError("Unexpected llms.txt entries")
    new_rows = []
    for entry in entries:
        b = existing[entry["url"]]
        if b["url"] not in existing_llms:
            new_rows.append(f"- [{b['title']}]({b['url']}) — {b['language']}; {b['category']}. {clean(b['seo_description'] or b['summary'])}")
    if new_rows:
        llms = llms.replace("\n## Discovery notes", "\n" + "\n".join(new_rows) + "\n\n## Discovery notes", 1)
    new_llms = add_projects(set_count(llms, r'(?m)(^## Books \()\d+(\))', count), project_text)
    if set(LLMS_ENTRY.findall(new_llms)) != expected or len(LLMS_ENTRY.findall(new_llms)) != count:
        raise ValueError("llms.txt reconciliation failed")

    full_path = ROOT / "llms-full.txt"
    full = full_path.read_text(encoding="utf-8")
    existing_full = FULL_ENTRY.findall(full)
    if len(existing_full) != len(set(existing_full)) or set(existing_full) - expected:
        raise ValueError("Unexpected llms-full.txt entries")
    full_rows = []
    for entry in entries:
        b = existing[entry["url"]]
        if b["url"] in existing_full:
            continue
        full_rows.extend([f"### {b['title']}", "", f"- Canonical page: {b['url']}", f"- Language: {b['language']}", f"- Category: {b['category']}"])
        if b["subtitle"]:
            full_rows.append(f"- Subtitle: {b['subtitle']}")
        if b["google_books_url"]:
            full_rows.append(f"- Google Books: {b['google_books_url']}")
        if b["preview_url"]:
            full_rows.append(f"- Preview: {b['preview_url']}")
        if b["summary"]:
            full_rows.extend(["", b["summary"]])
        full_rows.append("")
    if full_rows:
        full = full.replace("\n## Discovery policy", "\n" + "\n".join(full_rows) + "\n## Discovery policy", 1)
    new_full = add_projects(set_count(full, r'(?m)(^## Books \()\d+(\))', count), project_text)
    if set(FULL_ENTRY.findall(new_full)) != expected or len(FULL_ENTRY.findall(new_full)) != count:
        raise ValueError("llms-full.txt reconciliation failed")

    pending = {path: new_catalog, visual_path: new_visual, text_path: new_text, llms_path: new_llms, full_path: new_full}
    sitemap_path = ROOT / "sitemap-index.xml"
    trading_map = ROOT / "trading-books" / "sitemap.xml"
    if trading_map.exists():
        ElementTree.parse(trading_map)
        sitemap = sitemap_path.read_text(encoding="utf-8")
        target = SITE + "/trading-books/sitemap.xml"
        if target not in sitemap:
            sitemap = sitemap.replace("</sitemapindex>", f"  <sitemap>\n    <loc>{target}</loc>\n  </sitemap>\n</sitemapindex>", 1)
        ElementTree.fromstring(sitemap)
        pending[sitemap_path] = sitemap

    changed = [str(p.relative_to(ROOT)) for p, content in pending.items() if write_if_changed(p, content)]
    print(f"Discovery validation passed: {count} unique published cards and catalog/text/LLM URLs. Added {len(added)} catalog entries; changed: {', '.join(changed) or 'none'}.")


if __name__ == "__main__":
    sync()
