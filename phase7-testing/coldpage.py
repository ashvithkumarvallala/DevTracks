import sys, time, json
from e2e import *
PAGE = os.environ.get("PAGE", "/tasks")
admin("/__admin/reset", {})
with sync_playwright() as p:
    b = p.chromium.launch(); ctx, pg = new_page(b, 1440, 900)
    email = "cold@example.com"; signup(pg, "Cold", email); state = ctx.storage_state(); ctx.close()
    res = []
    for _ in range(3):
        c = b.new_context(viewport={"width": 1440, "height": 900}, storage_state=state); pg = c.new_page()
        cl = c.new_cdp_session(pg); cl.send("Network.enable"); cl.send("Network.setCacheDisabled", {"cacheDisabled": True})
        reqs, done = {}, {}
        cl.on("Network.responseReceived", lambda e: reqs.__setitem__(e["requestId"], (e["response"]["url"], e["type"])))
        cl.on("Network.loadingFinished", lambda e: done.__setitem__(e["requestId"], e["encodedDataLength"]))
        pg.goto(BASE + PAGE); pg.wait_for_selector(".header__title"); pg.wait_for_timeout(1500)
        js = sum(done[r] for r, (u, t) in reqs.items() if r in done and t == "Script" and "localhost:4173" in u)
        css = sum(done[r] for r, (u, t) in reqs.items() if r in done and t == "Stylesheet" and "localhost:4173" in u)
        img = sum(done[r] for r, (u, t) in reqs.items() if r in done and t == "Image" and "localhost:4173" in u)
        fcp = pg.evaluate("Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime||0)")
        res.append((js, css, img, fcp)); c.close()
    b.close()
print(PAGE, "median JS bytes", sorted(r[0] for r in res)[1], "CSS", sorted(r[1] for r in res)[1], "img", sorted(r[2] for r in res)[1], "FCP ms", sorted(r[3] for r in res)[1])
