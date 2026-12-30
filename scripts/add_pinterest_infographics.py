#!/usr/bin/env python3
"""Render Pinterest-hosted visual guides without any outbound Pinterest links.

Pinterest may host the image bytes on i.pinimg.com, but every clickable image and
button routes only to the corresponding Google Play Books purchase page. Direct
Pinterest pin links and Pinterest embed scripts are intentionally forbidden.
"""

from __future__ import annotations

import html
import json
import pathlib
import re
import sys
from urllib.parse import urlsplit

ROOT = pathlib.Path(__file__).resolve().parents[1]
BOOKS_DIR = ROOT / "books"
DATA = BOOKS_DIR / "pinterest-infographics.json"
START = "<!-- pinterest-infographics:start -->"
END = "<!-- pinterest-infographics:end -->"


def esc(value):
    return html.escape(str(value or ""), quote=True)


def valid_google_books_url(url: str) -> bool:
    try:
        parts = urlsplit(str(url or ""))
    except ValueError:
        return False
    return (
        parts.scheme == "https"
        and (parts.hostname or "").lower() == "play.google.com"
        and parts.path == "/store/books/details"
        and bool(re.search(r"(?:^|&)id=[A-Za-z0-9_-]+(?:&|$)", parts.query))
    )


def valid_pinimg_url(url: str) -> bool:
    try:
        parts = urlsplit(str(url or ""))
    except ValueError:
        return False
    return (
        parts.scheme == "https"
        and (parts.hostname or "").lower() == "i.pinimg.com"
        and parts.path.lower().endswith((".jpg", ".jpeg", ".png", ".webp"))
    )


def render_card(pin, google_url):
    title = esc(pin.get("title") or "Book infographic")
    desc = esc(pin.get("description") or "")
    alt = esc(pin.get("alt_text") or pin.get("title") or "Book infographic")
    image_url = str(pin.get("image_url") or "").strip()

    return f'''    <figure class="pinterest-infographic-card">
      <h3>{title}</h3>
      <a class="pinterest-infographic-image-link" href="{esc(google_url)}" target="_blank" rel="noopener noreferrer" aria-label="View or buy the book on Google Books">
        <img src="{esc(image_url)}" alt="{alt}" title="{title}" loading="lazy" decoding="async">
      </a>
      <figcaption>{desc}</figcaption>
      <div class="pinterest-infographic-actions">
        <a class="action primary" href="{esc(google_url)}" target="_blank" rel="noopener noreferrer">View / Buy on Google Books</a>
      </div>
    </figure>'''


def render_section(config):
    title = esc(config.get("section_title") or "Visual Guides & Infographics")
    intro = esc(config.get("intro") or "")
    google_url = str(config.get("google_books_url") or "").strip()
    pins = config.get("pins") or []
    cards = "\n".join(render_card(pin, google_url) for pin in pins)
    return f'''{START}
<section class="section pinterest-infographics" aria-labelledby="pinterest-infographics-title">
  <style>
    .pinterest-infographics{{margin-top:44px;padding-top:30px}}
    .pinterest-infographics>p{{max-width:820px}}
    .pinterest-infographic-grid{{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px;margin-top:24px}}
    .pinterest-infographic-card{{margin:0;padding:20px;border:1px solid var(--line);border-radius:18px;background:#fff;box-shadow:0 8px 24px rgba(15,23,42,.05)}}
    .pinterest-infographic-card h3{{margin:0 0 14px;font-size:20px;line-height:1.35}}
    .pinterest-infographic-image-link{{display:block;text-decoration:none}}
    .pinterest-infographic-image-link img{{display:block;width:100%;height:auto;max-height:760px;object-fit:contain;border-radius:14px;border:1px solid var(--line);background:#f3f4f6}}
    .pinterest-infographic-card figcaption{{margin-top:14px;font-size:15px;line-height:1.65;color:var(--muted)}}
    .pinterest-infographic-actions{{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:14px}}
    .pinterest-infographic-actions .action{{margin:0}}
    @media(max-width:760px){{.pinterest-infographic-grid{{grid-template-columns:1fr}}}}
  </style>
  <h2 id="pinterest-infographics-title">{title}</h2>
  <p>{intro}</p>
  <div class="pinterest-infographic-grid">
{cards}
  </div>
</section>
{END}'''



def render_article_figure(pin, google_url):
    title = esc(pin["title"])
    figure_cta = pin.get("figure_cta")
    reading_link = (
        f' <a class="pinterest-brief-reading-link" href="{esc(google_url)}" target="_blank" rel="noopener noreferrer">{esc(figure_cta)}</a>'
        if figure_cta else ""
    )
    return f'''      <figure class="pinterest-brief-figure">
        <a class="pinterest-brief-image" href="{esc(google_url)}" target="_blank" rel="noopener noreferrer" aria-label="Explore Divergence Trading From Zero on Google Play Books: {title}">
          <img src="{esc(pin["image_url"])}" alt="{esc(pin["alt_text"])}" loading="lazy" decoding="async">
        </a>
        <figcaption>
          <h4>{esc(pin["caption"])}</h4>
          <p>{esc(pin["description"])}{reading_link}</p>
          <p class="pinterest-brief-credit">Source credit: {esc(pin["credit"])}. External visual reference.</p>
        </figcaption>
      </figure>'''


def render_grouped_section(config):
    google_url = config["google_books_url"]
    articles = config["articles"]
    jump_links = "\n".join(
        f'    <a href="#divergence-brief-{esc(article["slug"])}">{esc(article["title"].split(":")[0])}</a>'
        for article in articles
    )
    blocks = []
    for article in articles:
        slug = esc(article["slug"])
        figures = "\n".join(render_article_figure(pin, google_url) for pin in article["pins"])
        refs = article.get("refs") or []
        ref_block = ""
        if refs:
            links = " · ".join(
                f'<a href="{esc(ref["url"])}" target="_blank" rel="noopener noreferrer">{esc(ref["label"])}</a>'
                for ref in refs
            )
            ref_block = f'<p class="pinterest-brief-references">Technical reference: {links}</p>'
        blocks.append(f'''  <article class="pinterest-brief" id="divergence-brief-{slug}" aria-labelledby="divergence-brief-heading-{slug}" itemscope itemtype="https://schema.org/Article">
    <h3 id="divergence-brief-heading-{slug}" itemprop="headline">{esc(article["title"])}</h3>
    <p itemprop="description" class="pinterest-brief-intro">{esc(article["intro"])}</p>
    <div class="pinterest-brief-grid">
{figures}
    </div>
    {ref_block}
    <div class="pinterest-brief-next">
      <p>{esc(article["cta"])}</p>
      <a class="action primary" href="{esc(google_url)}" target="_blank" rel="noopener noreferrer">Explore this topic in Divergence Trading From Zero on Google Play Books</a>
    </div>
  </article>''')
    return f'''{START}
<section class="section pinterest-infographics pinterest-divergence-briefs" id="divergence-visual-lab" aria-labelledby="divergence-visual-lab-heading">
  <style>
    .pinterest-divergence-briefs{{margin:2.15rem 0;line-height:1.68;overflow-wrap:anywhere;scroll-margin-top:1rem}}
    .pinterest-divergence-briefs>h2{{font-size:clamp(1.55rem,3.1vw,2.3rem);line-height:1.2;margin:0 0 .8rem}}
    .pinterest-divergence-briefs>p{{max-width:86ch}}
    .pinterest-brief-nav{{display:flex;gap:.55rem;flex-wrap:wrap;margin:1.3rem 0}}
    .pinterest-brief-nav a{{border:1px solid #7d8b9b;border-radius:999px;padding:.35rem .7rem;font-size:.87rem;line-height:1.4;text-decoration:none}}
    .pinterest-brief{{min-width:0;scroll-margin-top:1rem;border:1px solid #9aa8b8;border-radius:18px;margin:1.35rem 0;padding:clamp(.9rem,2.4vw,1.5rem);box-shadow:0 5px 20px rgba(15,23,42,.05)}}
    .pinterest-brief>h3{{font-size:clamp(1.22rem,2.2vw,1.65rem);line-height:1.3;margin:0 0 .8rem}}
    .pinterest-brief-intro{{max-width:90ch;margin:0 0 1.25rem}}
    .pinterest-brief-grid{{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1.15rem;align-items:start}}
    .pinterest-brief-figure{{margin:0;min-width:0;padding:.85rem;border:1px solid #a8b5c1;border-radius:13px;background:rgba(72,145,170,.035)}}
    .pinterest-brief-figure:only-child{{grid-column:1/-1;width:100%;max-width:760px;justify-self:center}}
    .pinterest-brief-image{{display:block;border-radius:10px;text-decoration:none;background:rgba(128,128,128,.06)}}
    .pinterest-brief-image img{{display:block;width:100%;height:auto;max-height:780px;object-fit:contain;border-radius:10px}}
    .pinterest-brief-image:focus-visible,.pinterest-brief-nav a:focus-visible{{outline:3px solid #2082a0;outline-offset:3px}}
    .pinterest-brief-figure h4{{font-size:1.07rem;line-height:1.38;margin:.9rem 0 .35rem}}
    .pinterest-brief-figure p{{font-size:.96rem;margin:.55rem 0;line-height:1.65}}
    .pinterest-brief-reading-link{{display:block;margin-top:.7rem;font-weight:650;text-decoration:underline;text-underline-offset:.16em}}
    .pinterest-brief-credit,.pinterest-brief-references,.pinterest-brief-source-note{{font-size:.85rem!important;line-height:1.55;opacity:.85}}
    .pinterest-brief-next{{padding:.95rem 1rem;border-left:4px solid #2082a0;border-radius:8px;background:rgba(72,145,170,.09);margin:1.15rem 0 0}}
    .pinterest-brief-next p{{margin:0 0 .65rem}}
    .pinterest-brief-next .action{{white-space:normal;max-width:100%;margin:0;line-height:1.4}}
    @media(max-width:760px){{.pinterest-brief-grid{{grid-template-columns:1fr;gap:.85rem}}.pinterest-brief{{padding:.85rem}}.pinterest-brief-figure{{padding:.65rem}}}}
  </style>
  <h2 id="divergence-visual-lab-heading">{esc(config["section_title"])}</h2>
  <p>{esc(config["intro"])}</p>
  <p class="pinterest-brief-source-note">{esc(config["source_note"])}</p>
  <nav class="pinterest-brief-nav" aria-label="Visual lab articles">
{jump_links}
  </nav>
{chr(10).join(blocks)}
</section>
{END}'''


def grouped_pins(articles):
    """Flatten grouped article figures for shared URL validation."""
    return [pin for article in articles for pin in article["pins"]]


def validate_articles(articles):
    if not isinstance(articles, list) or not articles:
        return False
    slugs = set()
    urls = set()
    for article in articles:
        if not isinstance(article, dict):
            return False
        slug = article.get("slug", "")
        if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug) or slug in slugs:
            return False
        slugs.add(slug)
        if not all(article.get(key) for key in ("title", "intro", "cta")):
            return False
        pins = article.get("pins")
        if not isinstance(pins, list) or not pins:
            return False
        for pin in pins:
            if not isinstance(pin, dict) or not all(pin.get(key) for key in ("image_url", "title", "alt_text", "caption", "description", "credit")):
                return False
            url = pin["image_url"]
            if url in urls:
                return False
            urls.add(url)
        for ref in article.get("refs") or []:
            if not isinstance(ref, dict) or not ref.get("label") or not ref.get("url"):
                return False
            try:
                parsed = urlsplit(ref["url"])
            except ValueError:
                return False
            host = (parsed.hostname or "").lower()
            if parsed.scheme != "https" or not host or host == "i.pinimg.com" or host == "pinterest.com" or host.endswith(".pinterest.com"):
                return False
    return True


def replace_or_insert(text, block, grouped=False):
    pattern = re.compile(re.escape(START) + r".*?" + re.escape(END), re.S)
    if pattern.search(text):
        return pattern.sub(block, text, count=1)
    if grouped:
        overview = re.search(r'<section\b[^>]*\bid=["\']overview["\'][^>]*>', text, re.I)
        if overview:
            point = overview.start()
            return text[:point] + block + "\n" + text[point:]
        hero = re.search(r'<section\b[^>]*class=["\'][^"\']*\bbook-top\b[^"\']*["\'][^>]*>.*?</section>', text, re.I | re.S)
        if hero:
            point = hero.end()
            return text[:point] + "\n" + block + text[point:]
    if "</main>" in text:
        return text.replace("</main>", block + "\n</main>", 1)
    return text + "\n" + block + "\n"


def remove_legacy_pinterest_script(text: str) -> str:
    return re.sub(
        r'\s*<script\b[^>]*src=["\']https://assets\.pinterest\.com/js/pinit\.js["\'][^>]*></script>\s*',
        "\n",
        text,
        flags=re.I,
    )


def main():
    if not DATA.exists():
        print("No Pinterest infographic data file; nothing to do.")
        return

    payload = json.loads(DATA.read_text(encoding="utf-8"))
    if not isinstance(payload, dict):
        raise SystemExit("books/pinterest-infographics.json must contain a JSON object")

    errors = []
    updated = 0

    for slug, config in payload.items():
        page = BOOKS_DIR / slug / "index.html"
        if not page.exists():
            errors.append(f"{slug}: missing book page")
            continue

        google_url = str(config.get("google_books_url") or "").strip()
        if not valid_google_books_url(google_url):
            errors.append(f"{slug}: invalid Google Play Books URL")
            continue

        articles = config.get("articles")
        if articles is not None:
            if not validate_articles(articles):
                errors.append(f"{slug}: invalid grouped articles, duplicate IDs/URLs, incomplete image metadata or invalid reference")
                continue
            pins = grouped_pins(articles)
        else:
            pins = config.get("pins") or []
        if not pins:
            errors.append(f"{slug}: no visual-guide images configured")
            continue

        for index, pin in enumerate(pins, start=1):
            if not isinstance(pin, dict):
                errors.append(f"{slug}: visual guide {index} must be an object")
                continue
            image_url = str(pin.get("image_url") or "").strip()
            if not valid_pinimg_url(image_url):
                errors.append(
                    f"{slug}: visual guide {index} must use a direct i.pinimg.com image URL"
                )
            if pin.get("pin_url"):
                errors.append(
                    f"{slug}: visual guide {index} contains a forbidden Pinterest pin link"
                )

        if errors:
            continue

        text = page.read_text(encoding="utf-8")
        text = remove_legacy_pinterest_script(text)
        block = render_grouped_section(config) if articles else render_section(config)

        # Hard invariant: Pinterest can host image bytes, but cannot receive clicks.
        if 'href="https://www.pinterest.' in block or 'href="https://i.pinimg.com/' in block:
            errors.append(f"{slug}: rendered visual section contains an outbound Pinterest link")
            continue

        # Grouped figures may have an optional reading link as well as their image link.
        # Count only the CTAs actually rendered, plus one action per article.
        expected_links = (
            len(pins) + len(articles) + sum(bool(pin.get("figure_cta")) for pin in pins)
            if articles else len(pins) * 2
        )
        actual_links = block.count(f'href="{esc(google_url)}"')
        if actual_links != expected_links:
            errors.append(
                f"{slug}: every image and action must link to Google Books "
                f"(expected {expected_links}, found {actual_links})"
            )
            continue

        text = replace_or_insert(text, block, grouped=bool(articles))
        page.write_text(text, encoding="utf-8")
        updated += 1

    if errors:
        for item in errors:
            print("ERROR:", item)
        print(f"Pinterest visual-guide layer FAILED with {len(errors)} error(s).")
        sys.exit(1)

    print(
        f"Updated Pinterest-hosted visual sections on {updated} book page(s); "
        "all user clicks route only to Google Play Books."
    )


if __name__ == "__main__":
    main()

