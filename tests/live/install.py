"""Open every skill page on the live site, tick the box, take the install command off the page and run it."""
import os
import re
import subprocess
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

SITE = os.environ.get("SITE", "https://2ee2ee2ee.github.io/skillyard")
SKILLS = Path.home() / ".claude" / "skills"

failed = []
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page()
    page.goto(f"{SITE}/skills/")
    page.wait_for_load_state("networkidle")
    links = page.eval_on_selector_all("main article h3 a", "all => all.map(a => a.href)")
    slugs = sorted({link.rstrip("/").rsplit("/", 1)[-1] for link in links})
    print(len(slugs), "skills listed:", ", ".join(slugs))
    if len(slugs) < 12:
        failed.append(f"only {len(slugs)} skills listed")
    for slug in slugs:
        page.goto(f"{SITE}/skills/{slug}/")
        copy = page.get_by_role("button", name="Copy install command")
        locked = copy.is_disabled()
        page.get_by_role("checkbox").check()
        command = page.get_by_label("Install command").inner_text()
        run = subprocess.run(["bash", "-c", command], capture_output=True, text=True, timeout=120)
        there = (SKILLS / slug / "SKILL.md").is_file()
        good = locked and run.returncode == 0 and ": OK" in run.stdout and there
        version = re.search(r"-([^-]+)\.zip", command)[1]
        print("ok  " if good else "FAIL", slug, version)
        if not good:
            failed.append(slug)
            print(f"locked before the tick: {locked}, exit {run.returncode}, SKILL.md there: {there}\n{command}\n{run.stdout}{run.stderr}")
    browser.close()
if failed:
    sys.exit("Failed: " + ", ".join(failed))
