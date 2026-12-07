"""Remove duplicated navigation/preview cards without rewriting book content."""
from pathlib import Path
import re
import html
from collections import Counter

ROOT = Path(__file__).resolve().parents[1]
RULES = {
    "topic-index-cta": "topic-index-link",
    "google-books-preview": "google-books-preview",
    "trading-library-link": "trading-library-link",
}

def pattern(cls, marker):
    return re.compile(
        rf'(?:<!--\s*{re.escape(marker)}:start\s*-->\s*)?'
        rf'<section\b[^>]*\bclass\s*=\s*["\x27][^"\x27]*\b{re.escape(cls)}\b[^"\x27]*["\x27][^>]*>'
        r'(?:(?!<section\b).)*?</section\s*>'
        rf'(?:\s*<!--\s*{re.escape(marker)}:end\s*-->)?',
        re.S | re.I,
    )

def links(block):
    return tuple(sorted(set(html.unescape(u) for u in re.findall(
        r'<a\b[^>]*\bhref\s*=\s*["\x27]([^"\x27]+)["\x27]', block, re.I))))

def deduplicate(text, cls, marker):
    rx = pattern(cls, marker)
    groups = {}
    for m in rx.finditer(text):
        key = links(m.group())
        if key:
            groups.setdefault(key, []).append(m)
    remove = set()
    for matches in groups.values():
        if len(matches) < 2:
            continue
        keep = next((m for m in matches if m.group().lstrip().startswith("<!--")), matches[0])
        remove.update(m.start() for m in matches if m.start() != keep.start())
    return rx.sub(lambda m: "" if m.start() in remove else m.group(), text), len(remove)

def main():
    checked = changed = 0
    counts = Counter()
    unresolved = []
    for path in sorted((ROOT / "books").rglob("index.html")):
        if path.relative_to(ROOT / "books").parts[0] in {"author", "topics"}:
            continue
        text = path.read_text(encoding="utf-8")
        if not re.search(r'<(?:main|section)\b[^>]*\bclass=["\x27][^"\x27]*\bbook-(?:page|top)\b', text, re.I):
            continue
        checked += 1
        original = text
        for cls, marker in RULES.items():
            text, n = deduplicate(text, cls, marker)
            counts[cls] += n
            assert deduplicate(text, cls, marker)[1] == 0
            remaining = list(pattern(cls, marker).finditer(text))
            if len(remaining) > 1:
                unresolved.append(f"{path.relative_to(ROOT)}: {cls}, distinct destinations")
        if text != original:
            path.write_text(text, encoding="utf-8")
            changed += 1
            print("UPDATED", path.relative_to(ROOT))
    print(f"Checked {checked} book pages; changed {changed}; removed {dict(counts)}")
    for entry in unresolved:
        print("REVIEW:", entry)
    print(f"Distinct-destination cases retained: {len(unresolved)}")

if __name__ == "__main__":
    main()
