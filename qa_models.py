from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
Thread(target=ThreadingHTTPServer(("127.0.0.1",8765),SimpleHTTPRequestHandler).serve_forever,daemon=True).start()
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    page=browser.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.route("https://geocoding-api.open-meteo.com/**",lambda r:r.abort())
    page.goto("http://127.0.0.1:8765/index.html?v=065",wait_until="networkidle")
    page.locator(".day-look .look-photo").first.wait_for()
    assert page.locator(".day-look .look-photo").count()==3
    assert page.evaluate("Promise.all(Array.from(document.querySelectorAll('.day-look img')).map(i=>i.decode())).then(()=>true)")
    page.locator(".day-look").first.click()
    page.locator(".person-preview img").wait_for()
    assert page.evaluate("currentRender(proposal.garment_ids).outfit_key===outfitKey(proposal.garment_ids)")
    page.locator(".outfit-piece").first.click()
    page.locator(".replacement-item").first.click()
    assert page.locator(".person-preview img").count()==0 or page.evaluate("currentRender(proposal.garment_ids).outfit_key===outfitKey(proposal.garment_ids)")
    page.locator('#nav [data-action="nav:wardrobe"]').click()
    assert page.locator(".model-garment").count()==7
    assert not errors,errors
    print("PASS: three model photos, seven catalog previews, outfit-key consistency, no JS errors")
    browser.close()
