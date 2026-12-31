#!/usr/bin/env python3
"""List the images in HTML and Markdown files and what is wrong with their alt text.

Reads files and prints JSON. Changes nothing and opens no web address.

    python3 find_images.py site/ [more files] [--all]
"""
import argparse
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

PAGES = {".html", ".htm", ".xhtml"}
NOTES = {".md", ".markdown"}
SKIP = {"node_modules", ".git", "vendor", "__pycache__"}
MARKDOWN_IMAGE = re.compile(r"!\[(?P<alt>[^\]]*)\]\(\s*<?(?P<src>[^)\s>]+)>?(?:\s+[\"'(][^)]*)?\)")
FILE_NAME = re.compile(r"^[\w\- .%]+\.(?:jpe?g|png|gif|webp|svg|avif|heic|bmp|tiff?)$", re.I)
CAMERA = re.compile(r"^(?:img|dsc|dscn|pxl|screenshot|screen shot|untitled|image|photo|picture|graphic|chart|graph|diagram|figure|map|logo|icon|banner)[\s_\-]*[\d\s_\-.:]*$", re.I)
OPENER = re.compile(r"^(?:an?\s+|the\s+)?(?:image|picture|photo|graphic|icon)\s+(?:of|showing)\b", re.I)


def problem(alt, alone_in_link):
    if alt is None:
        return "no alt attribute"
    text = " ".join(alt.split())
    if not text:
        return "the only content of a link or button, with nothing to announce" if alone_in_link else None
    if FILE_NAME.match(text) or CAMERA.match(text):
        return "a file name, or a word that doesn't say what is in the picture"
    if OPENER.match(text):
        return "starts by saying it is an image"
    if len(text) > 150:
        return f"{len(text)} characters long"
    return None


class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.images, self.heading, self.text = [], "", ""
        self.in_heading, self.hidden, self.control = None, 0, None
        self.waiting = []  # Images still collecting the text that follows them.

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in ("script", "style", "template", "title"):
            self.hidden += 1
        elif re.fullmatch(r"h[1-6]", tag):
            self.in_heading, self.heading = tag, ""
        elif tag in ("a", "button"):
            self.control = {"text": attrs.get("aria-label") or "", "images": [], "to": attrs.get("href")}
        elif tag == "img":
            decorative = attrs.get("role") in ("presentation", "none") or attrs.get("aria-hidden") == "true"
            # An alt with no value, as in <img alt>, counts as empty.
            alt = (attrs["alt"] or "") if "alt" in attrs else ("" if decorative else None)
            image = {
                "line": self.getpos()[0],
                "src": attrs.get("src") or attrs.get("data-src") or "",
                "alt": alt,
                "heading": self.heading.strip(),
                "text_before": self.text.strip()[-200:],
                "text_after": "",
                "alone_in_link": False,
            }
            if self.control is not None and self.control["to"]:
                image["link_to"] = self.control["to"]
            self.images.append(image)
            self.waiting.append(image)
            if self.control is not None and not decorative:
                self.control["images"].append(image)

    handle_startendtag = handle_starttag

    def handle_endtag(self, tag):
        if tag in ("script", "style", "template", "title"):
            self.hidden = max(0, self.hidden - 1)
        elif tag == self.in_heading:
            self.in_heading = None
        elif tag in ("a", "button") and self.control is not None:
            named = self.control["text"].strip() or any((i["alt"] or "").strip() for i in self.control["images"])
            if not named:
                for image in self.control["images"]:
                    image["alone_in_link"] = True
            self.control = None

    def handle_data(self, data):
        if self.hidden:
            return
        if self.in_heading:
            self.heading += data
        self.text = (self.text + " " + " ".join(data.split()))[-400:] if data.strip() else self.text
        if self.control is not None:
            self.control["text"] += data
        for image in self.waiting:
            image["text_after"] = " ".join(f"{image['text_after']} {data}".split())[:160]
        self.waiting = [image for image in self.waiting if len(image["text_after"]) < 160]


def in_markdown(text):
    images, heading, before, fence, waiting = [], "", "", False, []
    for number, line in enumerate(text.splitlines(), 1):
        if line.lstrip().startswith(("```", "~~~")):
            fence = not fence
            continue
        if fence:
            continue
        title = re.match(r"\s{0,3}#{1,6}\s+(.*?)\s*#*\s*$", line)
        if title:
            heading = title[1]
        plain = MARKDOWN_IMAGE.sub("", line).strip()
        if plain:
            for image in waiting:
                image["text_after"] = plain[:160]
            waiting = []
        for match in MARKDOWN_IMAGE.finditer(line):
            lead = (before + " " + MARKDOWN_IMAGE.sub("", line[: match.start()])).strip()
            images.append({"line": number, "src": match["src"], "alt": match["alt"], "heading": heading, "text_before": lead[-200:], "text_after": MARKDOWN_IMAGE.sub("", line[match.end() :]).strip()[:160], "alone_in_link": False})
            if not images[-1]["text_after"]:
                waiting.append(images[-1])
        if plain and not title:
            before = (before + " " + plain)[-400:]
    # HTML inside Markdown is common in READMEs.
    page = Page()
    page.feed(text)
    return sorted(images + page.images, key=lambda i: i["line"])


def files(targets):
    for target in map(Path, targets):
        if target.is_dir():
            for path in sorted(target.rglob("*")):
                if path.suffix.lower() in PAGES | NOTES and path.is_file() and not SKIP & set(path.parts):
                    yield path
        elif target.is_file():
            yield target
        else:
            sys.exit(f"There is nothing at {target}.")


def main():
    parser = argparse.ArgumentParser(description="List images and what is wrong with their alt text.")
    parser.add_argument("targets", nargs="+", help="folders or files")
    parser.add_argument("--all", action="store_true", help="also list images with nothing wrong")
    args = parser.parse_args()
    found, total, read = [], 0, 0
    for path in files(args.targets):
        text = path.read_text("utf-8", errors="replace")
        read += 1
        if path.suffix.lower() in NOTES:
            images = in_markdown(text)
        else:
            page = Page()
            page.feed(text)
            images = page.images
        for image in images:
            total += 1
            wrong = problem(image["alt"], image["alone_in_link"])
            # Markdown can't say "decorative", so an empty one there is worth a look.
            if wrong is None and path.suffix.lower() in NOTES and not (image["alt"] or "").strip():
                wrong = "empty: fine for decoration, not for anything else"
            if wrong is None and not args.all:
                continue
            address = urlsplit(image["src"])
            local = None if address.scheme or address.netloc or not address.path else path.parent / unquote(address.path)
            found.append({"file": str(path), **image, "on_disk": bool(local and local.is_file()), "problem": wrong})
    print(json.dumps({"files": read, "images": total, "with_problems": sum(bool(i["problem"]) for i in found), "list": found}, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
