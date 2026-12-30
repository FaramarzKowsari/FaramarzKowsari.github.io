#!/usr/bin/env python3
"""Read-only reconciliation of an owner-supplied Pinterest export.

Input: CSV rows or JSON array (or {"items": [...]}) of string pin_id/id,
image_url (or Pinterest API media.images), destination_url/link and owner
(username or board_owner.username). Never request a credential or update GitHub.
Output: a candidate CSV to stdout, including all unresolved/ambiguous rows.
"""
import argparse
import csv
import json
import re
import sys
from pathlib import Path
from urllib.parse import urlsplit

CDN = re.compile(r"^/(?:\d+x(?:\d+)?|originals)/([a-f0-9]{2}/[a-f0-9]{2}/[a-f0-9]{2}/[a-f0-9]{32}\.(?:jpe?g|png|webp))$", re.I)
ID = re.compile(r"^[0-9]{1,25}$")
SITE = "faramarzkowsari.github.io"
OWNER = "faramarzkowsari"

def image_key(url):
    try:
        u = urlsplit(url)
        m = CDN.fullmatch(u.path) if u.scheme == "https" and u.netloc == "i.pinimg.com" else None
        return m.group(1).lower() if m else ""
    except (TypeError, ValueError):
        return ""

def book_slug(url):
    try:
        u = urlsplit(url)
        m = re.fullmatch(r"/books/([a-z0-9-]+)(?:/index\.html|/)?", u.path)
        return m.group(1) if u.scheme == "https" and u.netloc == SITE and m else ""
    except (TypeError, ValueError):
        return ""

def read_export(path):
    if path.suffix.lower() == ".csv":
        with path.open(encoding="utf-8-sig", newline="") as f:
            return list(csv.DictReader(f))
    with path.open(encoding="utf-8-sig") as f:
        data = json.load(f)
    return data if isinstance(data, list) else data["items"]

def index_export(records):
    index, id_keys, id_destinations = {}, {}, {}
    for r in records:
        pin = r.get("pin_id") or r.get("id")
        if not isinstance(pin, str) or not ID.fullmatch(pin):
            raise ValueError("Pin IDs must be exact decimal strings, never JSON numbers.")
        owner = r.get("owner") or (r.get("board_owner") or {}).get("username") or ""
        if isinstance(owner, dict):
            owner = owner.get("username", "")
        if not isinstance(owner, str) or owner.casefold().lstrip("@") != OWNER:
            continue
        destination = book_slug(r.get("destination_url") or r.get("link") or "")
        id_destinations.setdefault(pin, set()).add(destination)
        urls = [r.get("image_url") or ""]
        images = (r.get("media") or {}).get("images") or {}
        if isinstance(images, dict):
            urls += [i.get("url", "") for i in images.values() if isinstance(i, dict)]
        for key in {image_key(u) for u in urls} - {""}:
            index.setdefault(key, set()).add((pin, destination))
            id_keys.setdefault(pin, set()).add(key)
    return index, id_keys, id_destinations

def reconcile(audit, records):
    index, id_keys, id_destinations = index_export(records)
    for row in audit:
        key, book = row["cdn_key"], row["book"]
        if not key:
            continue
        observed = index.get(key, set())
        candidates = {pin for pin, dest in observed if dest == book and len(id_keys[pin]) == 1 and len(id_destinations[pin]) == 1}
        # A different ID with the same image and correct destination is an
        # ambiguity, not proof of which Pin was published first.
        current = row.get("selected_id") or ""
        if len(candidates) == 1:
            candidate = next(iter(candidates))
            state = "review_conflict_with_draft" if current and current != candidate else "exact_image_owner_destination_match"
            selected = candidate if state == "exact_image_owner_destination_match" else ""
        elif len(candidates) > 1:
            state, selected = "multiple_candidate_ids", ""
        else:
            state, selected = ("owner_image_seen_destination_unconfirmed" if observed else "no_exact_owned_image"), ""
        yield {"book":book,"image_url":row["image_url"],"draft_id":current,
               "candidate_ids":";".join(sorted(candidates)),"proposed_id":selected,"status":state}

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("export", type=Path)
    parser.add_argument("--audit", type=Path, default=Path(__file__).with_name("pinterest-image-audit.csv"))
    args = parser.parse_args()
    with args.audit.open(encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))
    out = csv.DictWriter(sys.stdout, fieldnames=["book","image_url","draft_id","candidate_ids","proposed_id","status"])
    out.writeheader()
    out.writerows(reconcile(rows, read_export(args.export)))

if __name__ == "__main__":
    main()
