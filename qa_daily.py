import json
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path("qa-out");out.mkdir(exist_ok=True)
server=ThreadingHTTPServer(("127.0.0.1",8765),SimpleHTTPRequestHandler)
Thread(target=server.serve_forever,daemon=True).start()
results=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    for width,height in [(390,844),(360,740),(430,932)]:
        page=browser.new_page(viewport={"width":width,"height":height},is_mobile=True,has_touch=True)
        errors=[]
        page.on("pageerror",lambda e: errors.append(str(e)))
        # Reproducible forecast fixture. No live service or paid provider is called.
        page.route("https://geocoding-api.open-meteo.com/**",lambda r:r.fulfill(json={"results":[{"latitude":59.94,"longitude":30.31,"name":"Санкт-Петербург"}]}))
        def forecast(r):
            day=page.evaluate("new Date().toISOString().slice(0,10)")
            h={"time":[day+"T"+str(i).zfill(2)+":00" for i in range(24)]}
            h.update({"temperature_2m":[5]*24,"apparent_temperature":[2]*24,"rain":[0]*24,"snowfall":[0]*24,"wind_speed_10m":[12]*24})
            r.fulfill(json={"current":{"temperature_2m":5,"apparent_temperature":2,"rain":0,"snowfall":0,"wind_speed_10m":12},"hourly":h,"daily":{"time":[day],"temperature_2m_min":[2],"temperature_2m_max":[7]}})
        # Avoid calling evaluate from route callback; use UTC date fixture.
        from datetime import date
        dt=date.today().isoformat()
        def fixture(r):
            fields={"temperature_2m":5,"apparent_temperature":2,"rain":0,"snowfall":0,"wind_speed_10m":12}
            r.fulfill(json={"current":fields,"hourly":{"time":[dt+"T"+str(i).zfill(2)+":00" for i in range(24)],**{k:[v]*24 for k,v in fields.items()}},"daily":{"time":[dt],"temperature_2m_min":[2],"temperature_2m_max":[7]}})
        page.route("https://api.open-meteo.com/**",fixture)
        page.goto("http://127.0.0.1:8765/index.html?v=064",wait_until="networkidle")
        page.locator(".day-plan").first.wait_for()
        assert page.locator(".day-plan").count()==2
        assert page.locator(".day-look").count()==3
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
        page.wait_for_function("dayForecast!==null")
        assert "5°" in page.locator(".day-weather").inner_text()
        assert page.evaluate("new Set(dayLooks.map(p=>outfitKey(p.garment_ids))).size")==3
        page.evaluate("Promise.all(Array.from(document.images).map(i=>i.decode().catch(()=>{})))")
        assert not page.evaluate("[...document.images].filter(i=>!i.naturalWidth).map(i=>i.src)")
        page.screenshot(path=str(out/f"today-{width}.png"))
        page.locator('[data-action="day-plan:new"]').click()
        page.locator('#day-plan-form [name=title]').fill("Вечерняя встреча")
        page.locator('#day-plan-form [name=kind]').select_option("Встреча")
        page.locator('#day-plan-form [name=time]').fill("19:00")
        page.locator('#day-plan-form button[type=submit]').click()
        page.get_by_text("Вечерняя встреча",exact=True).first.wait_for()
        assert page.locator(".day-plan").count()==3
        page.locator(".day-look").first.click()
        page.locator(".outfit-piece").first.wait_for()
        assert page.locator(".outfit-canvas").count()==0
        page.screenshot(path=str(out/f"looks-{width}.png"))
        page.locator('#nav [data-action="nav:today"]').click()
        page.locator('#day-ask [name=message]').fill("Что надеть на семинар?")
        page.locator('#day-ask button').click()
        page.locator(".message").last.wait_for()
        assert "Что надеть на семинар?" in page.locator(".messages").inner_text()
        page.locator('#nav [data-action="nav:profile"]').click()
        page.locator('[data-action="integrations"]').click()
        assert page.locator(".integration-list>div").count()==5
        page.locator('[data-action="close"]').click()
        assert not errors,errors
        results.append({"width":width,"plans":3,"recommendations":3,"weather":"fixture","errors":errors})
        page.close()
    browser.close()
(out/"report.json").write_text(json.dumps(results,indent=2))
print("PASS",results)
