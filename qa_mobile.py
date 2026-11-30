import pathlib, threading, functools, json
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
out=pathlib.Path("visual-qa");out.mkdir(exist_ok=True)
server=ThreadingHTTPServer(("127.0.0.1",8765),SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever,daemon=True).start()
errors=[];results={}
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,args=["--no-sandbox"])
    for width,height in [(390,844),(430,844),(360,740)]:
        page=browser.new_page(viewport={"width":width,"height":height},device_scale_factor=1,is_mobile=True,has_touch=True)
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.goto("http://127.0.0.1:8765/index.html?v=060",wait_until="networkidle")
        page.locator(".today-look .outfit-canvas").wait_for()
        page.evaluate("Promise.all(Array.from(document.images).map(i=>i.decode().catch(()=>{})))")
        page.screenshot(path=str(out/f"today-{width}.png"))
        metrics=page.evaluate("""()=>{const c=document.querySelector('.today-look .outfit-canvas'),r=c.getBoundingClientRect(),layers=[...c.querySelectorAll('.outfit-layer')].map(e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,right:b.right,bottom:b.bottom,inside:b.x>=r.x-1&&b.y>=r.y-1&&b.right<=r.right+1&&b.bottom<=r.bottom+1}});return {width:r.width,height:r.height,layers,broken:[...document.images].filter(x=>!x.naturalWidth).map(x=>x.src)}}""")
        assert all(x["inside"] for x in metrics["layers"]),metrics
        assert not metrics["broken"],metrics
        assert abs(metrics["width"]/metrics["height"]-.8)<.015,metrics
        for i,x in enumerate(metrics["layers"]):
            for y in metrics["layers"][i+1:]:
                assert min(x["right"],y["right"])-max(x["x"],y["x"])<=1 or min(x["bottom"],y["bottom"])-max(x["y"],y["y"])<=1,(x,y)
        page.locator('#nav [data-action="nav:wardrobe"]').click()
        page.locator('.grid .tile').first.wait_for()
        page.evaluate("Promise.all(Array.from(document.images).map(i=>i.decode().catch(()=>{})))")
        n=page.locator('.grid .tile').count()
        assert n==32,n
        bad=page.evaluate("[...document.images].filter(i=>!i.naturalWidth).map(i=>i.src)")
        assert not bad,bad
        page.screenshot(path=str(out/f"wardrobe-{width}.png"))
        page.locator('#nav [data-action="nav:looks"]').click()
        page.locator('#outfit-canvas').wait_for()
        page.screenshot(path=str(out/f"editor-{width}.png"))
        results[str(width)]={"today":metrics,"wardrobe_count":n,"editor":True}
        page.close()
    browser.close()
(out/"report.json").write_text(json.dumps({"results":results,"errors":errors},indent=2))
assert not errors,errors
print("PASS",results)
