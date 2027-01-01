"""Look at the review records on the live site in a real browser.

First with the real result of the daily comparison, then with a made-up one, in which an author has changed a skill.
The made-up result exists only in this browser. Nobody else sees it.
"""
import datetime
import json
import os
import sys
import urllib.request

from playwright.sync_api import sync_playwright

SITE = os.environ.get("SITE", "https://2ee2ee2ee.github.io/skillyard")
with urllib.request.urlopen(f"{SITE}/upstream-status.json") as answer:
    real = json.load(answer)["skills"]

failed = []


def check(good, what):
    print("ok  " if good else "FAIL", what)
    if not good:
        failed.append(what)


def fits(page):
    return page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")


made_up = {
    slug: {
        **entry,
        "state": "changed",
        "noticed": "2027-01-01",
        "latest": {"commit": "b" * 40, "date": "2027-01-01"},
        "changes": 3,
        "files": [
            {"path": "SKILL.md", "how": "changed"},
            {"path": "scripts/a_new_script_with_a_rather_long_name_to_see_if_it_wraps_on_a_phone.py", "how": "added"},
            {"path": "examples/old.py", "how": "removed"},
        ],
    }
    for slug, entry in real.items()
}

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    for width in (1280, 375):
        for name, answer in (("real", None), ("made-up", made_up), ("missing", 404)):
            page = browser.new_page(viewport={"width": width, "height": 800})
            if name != "real":
                page.route(
                    "**/upstream-status.json",
                    lambda route, _, answer=answer: route.fulfill(status=404, body="")
                    if answer == 404
                    else route.fulfill(status=200, content_type="application/json", body=json.dumps({"skills": answer})),
                )
            for slug, entry in real.items():
                page.goto(f"{SITE}/skills/{slug}/")
                row = page.locator("#upstream")
                row.get_by_text("Looking up the last comparison").wait_for(state="detached")
                text = row.inner_text()
                flag = page.get_by_role("link", name="Newer version not reviewed")
                label = f"{width} px, {name}, {slug}"
                if name == "real":
                    day = datetime.datetime.fromisoformat(entry["comparedAt"].replace("Z", "+00:00"))
                    check(f"Compared {day:%b} {day.day}, {day.year}" in text, f"{label}: {entry['state']}, dated {day:%Y-%m-%d}")
                    check((flag.count() == 1) == (entry["state"] == "changed"), f"{label}: marked only if it changed")
                elif name == "made-up":
                    check("hasn't been reviewed" in text and "1 file changed, 1 added, 1 removed" in text, f"{label}: says it isn't reviewed")
                    flag.click()
                    # The page glides there, and on a phone the way is long.
                    last = None
                    for _ in range(40):
                        page.wait_for_timeout(250)
                        here = page.evaluate("window.scrollY")
                        if here == last:
                            break
                        last = here
                    box = row.bounding_box()
                    print("    ", box)
                    check(box is not None and 0 <= box["y"] < 800, f"{label}: the mark at the top leads to the explanation")
                    check(page.get_by_text("Files: automatic checks passed").is_visible(), f"{label}: our checks still stand")
                else:
                    check("isn't available" in text and "hasn't changed it" not in text, f"{label}: doesn't claim to be up to date")
                check(fits(page), f"{label}: nothing sticks out sideways")
            page.close()
    # Beside the README, the label stays in view while you scroll. It has to stop above the prints at the end.
    page = browser.new_page(viewport={"width": 1440, "height": 813})
    page.goto(f"{SITE}/skills/chart-picker/")
    page.keyboard.press("End")
    page.wait_for_timeout(3000)
    label = page.get_by_role("complementary").bounding_box()
    prints = page.get_by_role("region", name="Hanging nearby").bounding_box()
    check(label["y"] + label["height"] <= prints["y"], "the label stops above the prints at the end of the page")
    browser.close()
if failed:
    sys.exit(f"{len(failed)} failed")
