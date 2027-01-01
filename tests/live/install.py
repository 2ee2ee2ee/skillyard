"""Open every skill page on the live site, tick the box, take the commands off the page and run them.

Installs each skill, removes it, and installs it again. On Windows it does so in both kinds of PowerShell, and on a
Mac in both bash and zsh. With one skill it then does what can go wrong: installing over an edited copy and bringing that
back, a wrong fingerprint, a package that doesn't unpack, and a last step that fails.
"""
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright

SITE = os.environ.get("SITE", "https://2ee2ee2ee.github.io/skillyard")
SKILLS = Path.home() / ".claude" / "skills"

WINDOWS = os.name == "nt"
SHELLS = [["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File"], ["pwsh", "-NoProfile", "-File"]] if WINDOWS else [["bash"], *([["zsh"]] if shutil.which("zsh") else [])]


def execute(shell, command):
    """Runs a command from the page, word for word, in a new script file."""
    with tempfile.TemporaryDirectory() as folder:
        script = Path(folder) / ("command.ps1" if WINDOWS else "command.sh")
        script.write_text(command, encoding="utf-8")
        return subprocess.run([*shell, str(script)], capture_output=True, text=True, timeout=180)


BACKUPS = Path.home() / ".skillyard"
# Each makes one step of the command fail. They go before the command, in the same script.
if WINDOWS:
    NO_UNPACK = 'function Expand-Archive { throw "pretend the package is broken" }'
    NO_LAST_MOVE = """function Move-Item($from, $to) {
  if ("$from" -like "*/new/*") { throw "pretend the disk is full" }
  Microsoft.PowerShell.Management\\Move-Item $from $to
}"""
else:
    NO_UNPACK = "unzip() { mkdir -p new; echo half > new/half; return 1; }"
    NO_LAST_MOVE = 'mv() { case "$1" in new/*) return 1;; *) command mv "$@";; esac; }'


def files(folder):
    return {path.relative_to(folder).as_posix(): path.read_bytes() for path in folder.rglob("*") if path.is_file()} if folder.exists() else {}


def try_hard(shell, slug, command, restore):
    """What can go wrong, with one skill. Returns what didn't hold."""
    here, backups = SKILLS / slug, BACKUPS / "claude-code" / slug
    wrong = []

    def expect(good, what):
        print("ok  " if good else "FAIL", f"{shell[0]}: {what}")
        if not good:
            wrong.append(f"{shell[0]}: {what}")

    shutil.rmtree(here, ignore_errors=True)
    shutil.rmtree(BACKUPS, ignore_errors=True)
    run = execute(shell, command)
    shipped = files(here)
    expect(run.returncode == 0 and "SKILL.md" in shipped and not files(BACKUPS), "a new install leaves only the skill")

    (here / "SKILL.md").write_text("my own words", encoding="utf-8")
    (here / "left-over.txt").write_text("from an older version", encoding="utf-8")
    mine = files(here)
    fingerprint = re.search(r"\b[0-9a-f]{64}\b", command)[0]
    for what, script in (
        ("a wrong fingerprint", command.replace(fingerprint, "0" * 64)),
        ("a package that doesn't unpack", f"{NO_UNPACK}\n{command}"),
        ("a last step that fails", f"{NO_LAST_MOVE}\n{command}"),
    ):
        run = execute(shell, script)
        good = run.returncode != 0 and files(here) == mine and not files(BACKUPS)
        expect(good, f"{what} changes nothing in an edited copy")
        if not good:
            print(run.returncode, sorted(files(here)), sorted(files(BACKUPS)), run.stdout, run.stderr)

    run = execute(shell, command)
    expect(run.returncode == 0 and files(here) == shipped, "installing over an edited copy gives exactly the shipped files")
    expect([files(old) for old in backups.glob("*/old")] == [mine], "the edited copy is in the backups, whole")
    run = execute(shell, restore)
    expect(run.returncode == 0 and files(here) == mine, "the restore command brings the edited copy back")
    run = execute(shell, restore)
    expect(run.returncode != 0 and files(here) == mine, "without a backup, restoring changes nothing")
    shutil.rmtree(here, ignore_errors=True)
    shutil.rmtree(BACKUPS, ignore_errors=True)
    execute(shell, command)
    return wrong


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
        elif slug == "csv-janitor":
            restore = page.get_by_label("Restore command").inner_text()
            for shell in SHELLS:
                failed.extend(try_hard(shell, slug, command, restore))
    browser.close()
if failed:
    sys.exit("Failed: " + ", ".join(failed))
