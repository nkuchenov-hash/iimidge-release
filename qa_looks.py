from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path("qa-out");out.mkdir(exist_ok=True)
server=ThreadingHTTPServer(("127.0.0.1",8765),SimpleHTTPRequestHandler)
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    page=browser.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.goto("http://127.0.0.1:8765/index.html?v=062",wait_until="networkidle")
    page.locator('#nav [data-action="nav:looks"]').click()
    page.locator(".outfit-strip .outfit-piece").first.wait_for()
    assert page.locator(".outfit-tools").count()==0
    assert page.locator(".outfit-canvas").count()==0
    first=page.evaluate("proposal.garment_ids.slice()")
    page.locator('[data-action="suggest"]').click()
    page.wait_for_timeout(200)
    second=page.evaluate("proposal.garment_ids.slice()")
    assert first!=second,(first,second)
    page.locator('.outfit-piece').first.click()
    replacement=page.locator('.replacement-item').first
    replacement.wait_for()
    replacement.click()
    assert second!=page.evaluate("proposal.garment_ids.slice()")
    page.locator('[data-action="tryon-open"]').click()
    assert "недоступна" in page.locator("#modal-content").inner_text()
    page.locator('[data-action="close"]').click()
    page.locator('[data-action="save-look"]').click()
    page.locator('#look-form [name=name]').fill("QA outfit")
    page.locator('#look-form button[type=submit]').click()
    page.get_by_text("QA outfit",exact=True).first.wait_for()
    assert not errors,errors
    page.screenshot(path=str(out/"looks.png"))
    print("PASS: no collage, different suggestions, replacement, honest offline fitting, save; no JS errors")
    browser.close()
