"""Written the way the Webapp Testing skill says to, for its page's example: does the form show an error for a wrong address?"""
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page()
    said = []
    page.on("console", lambda message: said.append(message.text))
    page.goto("http://localhost:5173")
    page.wait_for_load_state("networkidle")
    error = page.get_by_role("alert")
    assert not error.is_visible(), "the error shows before anyone typed"

    page.get_by_label("Email").fill("not-an-address")
    page.get_by_role("button", name="Sign up").click()
    error.wait_for(state="visible", timeout=3000)
    page.screenshot(path="/tmp/wrong-address.png", full_page=True)
    print("wrong address:", error.inner_text())

    page.get_by_label("Email").fill("someone@example.com")
    page.get_by_role("button", name="Sign up").click()
    error.wait_for(state="hidden", timeout=3000)
    page.screenshot(path="/tmp/right-address.png", full_page=True)
    print("right address: no error")
    print("console:", said)
    assert said == ["submitted false", "submitted true"], said
    browser.close()
