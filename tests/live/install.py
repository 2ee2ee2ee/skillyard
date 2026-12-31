"""Open every skill page on the live site, tick the box, take the commands off the page and run them.

Installs each skill, removes it, and installs it again. On Windows it does so in both kinds of PowerShell.
"""
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright

SITE = os.environ.get("SITE", "https://2ee2ee2ee.github.io/skillyard")
SKILLS = Path.home() / ".claude" / "skills"

WINDOWS = os.name == "nt"
SHELLS = [["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File"], ["pwsh", "-NoProfile", "-File"]] if WINDOWS else [["bash"]]


def execute(shell, command):
    """Runs a command from the page, word for word, in a new script file."""
    with tempfile.TemporaryDirectory() as folder:
        script = Path(folder) / ("command.ps1" if WINDOWS else "command.sh")
        script.write_text(command, encoding="utf-8")
        return subprocess.run([*shell, str(script)], capture_output=True, text=True, timeout=180)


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
        remove = page.get_by_label("Remove command").inner_text()
        good = locked and ("Get-FileHash" in command) == WINDOWS
        output = ""
        for shell in SHELLS:
            for step in (command, remove, command):
                run = execute(shell, step)
                there = (SKILLS / slug / "SKILL.md").is_file()
                output += f"{shell[0]} exit {run.returncode}, SKILL.md there: {there}\n{run.stdout}{run.stderr}"
                good = good and run.returncode == 0 and there == (step == command) and (step == remove or ": OK" in run.stdout)
        version = re.search(r"-([^-]+)\.zip", command)[1]
        print("ok  " if good else "FAIL", slug, version)
        if not good:
            failed.append(slug)
            print(f"locked before the tick: {locked}\n{command}\n{remove}\n{output}")
    browser.close()
if failed:
    sys.exit("Failed: " + ", ".join(failed))
