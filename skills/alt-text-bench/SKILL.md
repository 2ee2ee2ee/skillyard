---
name: alt-text-bench
description: Finds images with missing or weak alt text in HTML and Markdown files, and drafts new text from the picture and the words around it. Use for accessibility reviews, or when someone asks for alt text or image descriptions for a site or a set of docs.
license: MIT
compatibility: Needs Python 3.9 or newer, and an agent that can look at images.
metadata:
  version: "1.0.1"
---

# Alt Text Bench

Good alt text depends on why an image is on the page. Read the words around it before you write.

The script is in this skill's own folder, so call it by its full path from there.

## Steps

1. Run `python3 scripts/find_images.py <folder or files>`. It lists every image with its file, its line, the current alt text, the nearest heading, the text just before and after it, the link it sits in, and what looks wrong. Images whose alt text looks fine are only counted. Add `--all` to see those too.
2. Take the ones with a `problem`. For each, open the image itself, then read its `heading`, `text_before` and `text_after`. `alone_in_link` means that the image has to say where `link_to` goes.
3. Decide what the image does there:

| Its job | What to write |
| --- | --- |
| Shows something the text relies on | What matters in it for this page, in one sentence |
| Is the only thing inside a link or a button | Where the link goes or what the button does |
| Is a chart or a diagram | Its message in one sentence. Mark it `person`, because the data needs a longer description from somebody who knows it |
| Repeats the caption or the text beside it, or only decorates | Nothing: an empty `alt=""` |

4. Write the drafts to `alt-text-review.csv` with the columns `file,line,src,current,draft,sure,why`. Save it in the folder you were asked about or above it, not where it would be published. Write `(missing)` in `current` when there is no alt attribute, and `(empty)` in `draft` when the alt should be empty. In `sure`, `yes` means ready to use, `no` means it could go either way and the person should choose, and `person` means that somebody who knows the subject has to finish it. Don't touch the pages.
5. Tell the person how many there are of each, and which ones need them.
6. Change the pages only after they have looked at the file and said so.

## How to write one

- Start with the subject. Skip "image of" and "picture of".
- Stay under about 125 characters. If it needs more, it belongs in the text or a caption.
- Give the words shown in the image if they matter.
- The main picture of a page usually earns a description, even when the text mentions what is in it.
- Name a person only if the page does. Don't guess who somebody is, or their age, gender, ethnicity or health.
- Write in the language of the page.

## Limits

The script reads `<img>` tags and Markdown images. It can't see CSS backgrounds, or images that JavaScript or a template adds later. For a component-based site, run it on the built pages.
