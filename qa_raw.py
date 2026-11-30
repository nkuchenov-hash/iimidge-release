from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path("qa-out");out.mkdir(exist_ok=True)
Thread(target=ThreadingHTTPServer(("127.0.0.1",8765),SimpleHTTPRequestHandler).serve_forever,daemon=True).start()
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    for width in [360,390,430]:
        page=browser.new_page(viewport={"width":width,"height":844},is_mobile=True,has_touch=True)
        errors=[]
        page.on("pageerror",lambda e: errors.append(str(e)))
        page.goto("http://127.0.0.1:8765/index.html?v=066",wait_until="networkidle")
        page.locator(".raw-tile").first.wait_for()
        assert page.locator(".raw-tile").count()==31
        assert page.evaluate("state.garments.length===0 && state.looks.length===0 && state.planner.length===0 && state.uploads.every(p=>p.status==='pending')")
        page.evaluate("Promise.all(Array.from(document.querySelectorAll('.raw-photo img')).map(i=>{i.loading='eager';return i.decode()})).then(()=>true)")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
        page.screenshot(path=str(out/f"uploads-{width}.png"))
        page.locator(".raw-photo").first.click()
        page.locator(".raw-original").wait_for()
        page.locator('[data-action="close"]').click()
        page.locator('[data-action="ward:items"]').click()
        assert page.locator(".tile").count()==0
        page.locator('[data-action="ward:uploads"]').click()
        page.locator('[data-action="upload-new"]').click()
        page.locator('#raw-upload-form input').set_input_files("raw-uploads/01-white-tee.webp")
        page.locator('#raw-upload-form button[type=submit]').click()
        page.wait_for_function("state.uploads.length===32")
        assert not errors,errors
        page.reload(wait_until="networkidle")
        page.wait_for_function("state.uploads.length===32")
        page.close()
    browser.close()
print("PASS: raw queue 31, no old demo data, all photos decode, add persists, three mobile widths")
