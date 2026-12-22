# Extra targeted reproductions + performance measurements. Mock-backed (not live Supabase).
import sys, time, json, os
from e2e import *

def cdp_metrics(pg, client):
    m = client.send("Performance.getMetrics")["metrics"]
    return {x["name"]: x["value"] for x in m}

out = {"label": LABEL, "repro": [], "perf": {}}
def rec(name, ok, note=""):
    out["repro"].append({"test": name, "ok": bool(ok), "note": note}); print(("PASS " if ok else "FAIL ")+name+(f" -- {note}" if note else ""), flush=True)

admin("/__admin/reset", {})
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx, pg = new_page(b)
    email = f"ex{int(time.time())}@example.com"
    signup(pg, "Extra", email)

    # ---- reminders: dismiss must stick ----
    admin("/__admin/seed", {"email": email, "table": "tasks", "rows": [
        {"id": "od1", "title": "Overdue one", "category": "Python", "priority": "high", "completed": False, "due_date": f"{iso(-2)}T12:00:00+00:00", "due_time": "", "created_at": f"{iso(-4)}T10:00:00+00:00"}]})
    pg.reload(); pg.wait_for_selector(".header__title"); settle(pg, 1500)
    n0 = len(admin('/__admin/dump').get('notifications', []))
    pg.click(".notif-trigger"); settle(pg, 300)
    pg.click('button[aria-label^="Dismiss"]'); settle(pg, 1500)
    n1 = len(admin('/__admin/dump').get('notifications', []))
    rec("reminders: dismissing a reminder removes it (same session)", n1 == 0, f"before={n0} after={n1}")
    pg.keyboard.press("Escape"); pg.reload(); pg.wait_for_selector(".header__title"); settle(pg, 1800)
    n2 = len(admin('/__admin/dump').get('notifications', []))
    rec("reminders: dismissed reminder does not come back after reload", n2 == 0, f"after reload={n2}")

    # ---- settings draft survives background refresh ----
    goto(pg, "/settings"); settle(pg, 500)
    cb = pg.locator("input[type=checkbox]").nth(1)
    before = cb.is_checked(); cb.click(); settle(pg, 200)
    pg.wait_for_timeout(31000)
    pg.evaluate("window.dispatchEvent(new Event('focus'))"); settle(pg, 1500)
    after = pg.locator("input[type=checkbox]").nth(1).is_checked()
    rec("settings: unsaved notification-settings draft survives background refresh", after != before, f"initial={before} after-refresh={after} (expected {not before})")
    reqs = [l for l in admin('/__admin/log') if l['method']=='GET' and l['table']=='tasks']
    out["perf"]["task_GET_requests_so_far"] = len(reqs)

    # ---- landscape phone: can every nav link be reached? ----
    pg.set_viewport_size({"width": 844, "height": 390}); settle(pg, 300)
    pg.goto(BASE + "/"); pg.wait_for_selector(".header__title"); settle(pg, 500)
    pg.click('button[aria-label="Open navigation menu"]'); settle(pg, 600)
    info = pg.evaluate("""() => { const s=document.querySelector('.sidebar'); const links=[...s.querySelectorAll('.sidebar__link')]; const nav=s.querySelector('.sidebar__nav'); const cs=getComputedStyle(s); return {vh: innerHeight, navVisibleH: Math.round(nav.clientHeight), navScrollH: nav.scrollHeight, sidebarScrollH: s.scrollHeight, sidebarClientH: s.clientHeight, sidebarOverflowY: cs.overflowY}; }""")
    roomy = info["navVisibleH"] >= info["navScrollH"] or info["navVisibleH"] >= 200 or (info["sidebarOverflowY"] in ("auto","scroll") and info["navVisibleH"] >= info["navScrollH"])
    rec("responsive: landscape phone drawer shows the full nav list (>=200px visible or whole drawer scrolls)", roomy, json.dumps(info))
    pg.set_viewport_size({"width": 390, "height": 844}); settle(pg, 200)
    pg.reload(); pg.wait_for_selector(".header__title"); settle(pg, 500)
    pg.click('button[aria-label="Open navigation menu"]'); settle(pg, 500)
    pg.keyboard.press("Escape"); settle(pg, 300)
    rec("a11y: Escape closes mobile navigation drawer", not pg.evaluate("document.querySelector('.sidebar').classList.contains('sidebar--open')"))
    try: pg.click('button[aria-label="Close navigation menu"]', timeout=1500)
    except Exception: pass
    # header search dropdown width on mobile
    pg.fill('.header__search input', 'o'); settle(pg, 400)
    w = pg.evaluate("(() => { const d=document.querySelector('.header__search-dropdown'); return d ? Math.round(d.getBoundingClientRect().width) : 0; })()")
    rec("responsive: mobile header search dropdown is usable width (>=250px)", w >= 250, f"width={w}px")

    # ---- tap-target sizes on mobile ----
    sizes = pg.evaluate("""() => { const q=(s)=>{const e=document.querySelector(s); if(!e) return null; const r=e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)];}; return {}; }""")
    goto(pg, "/tasks"); settle(pg, 300)
    admin("/__admin/seed", {"email": email, "table": "tasks", "rows": [{"id":"tt","title":"Touch target task","category":"Python","priority":"low","completed":False,"created_at":f"{iso(0)}T10:00:00+00:00"}]})
    pg.reload(); pg.wait_for_selector(".header__title"); settle(pg, 700)
    def hit(sel):
        return pg.evaluate("""(s) => { const e=document.querySelector(s); if(!e) return null; const r=e.getBoundingClientRect(); const cs=getComputedStyle(e,'::after'); let w=r.width,h=r.height; if(cs.content && cs.content!=='none' && cs.position==='absolute'){ const a=parseFloat(cs.top), b=parseFloat(cs.bottom), l=parseFloat(cs.left), rr=parseFloat(cs.right); if(!isNaN(a)&&!isNaN(b)) h = r.height - a - b; if(!isNaN(l)&&!isNaN(rr)) w = r.width - l - rr; } return [Math.round(w), Math.round(h)]; }""", sel)
    for label, sel in [("task checkbox", ".task-row__check"), ("task delete", ".task-row__delete")]:
        sz = hit(sel); rec(f"touch target @390: {label} hit area >= 36px", bool(sz) and min(sz) >= 36, f"{sz}")
    goto(pg, "/calendar"); settle(pg, 500)
    sz = hit(".cal-view-btn"); rec("touch target @390: calendar view tabs height >= 36px", bool(sz) and sz[1] >= 36, f"{sz}")
    goto(pg, "/reports"); settle(pg, 700)
    sz = hit(".analytics-pill"); rec("touch target @390: report period pills height >= 36px", bool(sz) and sz[1] >= 36, f"{sz}")
    # long category name row on reports
    admin("/__admin/seed", {"email": email, "table": "categories", "rows": [{"id":"lc","name":"An Extremely Long Category Name For Layout Testing","color":"#EC4899","short_label":"ELC","sort_order":9}]})
    pg.reload(); pg.wait_for_selector(".header__title"); settle(pg, 900)
    vis = pg.evaluate("""() => { const rows=[...document.querySelectorAll('.reports-cat-row')]; const last=rows[rows.length-1]; if(!last) return null; const r=last.getBoundingClientRect(); return [...last.children].map(c=>{const cr=c.getBoundingClientRect(); return {cls:c.className, right: Math.round(cr.right), rowRight: Math.round(r.right), w: Math.round(cr.width)}}); }""")
    inside = bool(vis) and all(c["right"] <= c["rowRight"] + 1 for c in vis)
    rec("responsive: long category name does not push report row content outside its card @390", inside, json.dumps(vis))
    ctx.close()

    # ---------------- PERFORMANCE ----------------
    admin("/__admin/reset", {})
    ctx, pg = new_page(b, 1440, 900)
    email = f"perf{int(time.time())}@example.com"
    signup(pg, "Perf", email)
    cats = ["python","web-dev","java","dsa","ml"]
    admin("/__admin/seed", {"email": email, "table": "topics", "rows": [
        {"id": f"tp{i}", "category_id": cats[i%5], "title": f"Topic number {i}", "completed": i%2==0, "hours": 1+(i%4), "completed_at": f"{iso(-(i%60))}T12:00:00+00:00" if i%2==0 else None, "created_at": f"{iso(-(i%90))}T10:00:00+00:00"} for i in range(300)]})
    admin("/__admin/seed", {"email": email, "table": "tasks", "rows": [
        {"id": f"tk{i}", "title": f"Task number {i}", "category": "Python", "priority": ["high","medium","low"][i%3], "completed": i%3==0, "completed_at": f"{iso(-(i%30))}T12:00:00+00:00" if i%3==0 else None, "due_date": f"{iso((i%40)-20)}T12:00:00+00:00", "due_time": "", "created_at": f"{iso(-(i%60))}T10:00:00+00:00"} for i in range(600)]})
    admin("/__admin/seed", {"email": email, "table": "goals", "rows": [
        {"id": f"gl{i}", "title": f"Goal {i}", "timeframe": "Weekly", "target": 10, "current": i%10, "unit": "items", "due_date": f"{iso((i%30)-10)}T12:00:00+00:00", "due_time": "", "created_at": f"{iso(-(i%30))}T10:00:00+00:00"} for i in range(60)]})
    pg.reload(); pg.wait_for_selector(".header__title"); settle(pg, 3000)

    client = ctx.new_cdp_session(pg); client.send("Performance.enable")
    m0 = cdp_metrics(pg, client)
    box = pg.locator('input[aria-label="Search topics, tasks, and goals"]'); box.click()
    t0 = time.time()
    for ch in "topic number 12":
        pg.keyboard.type(ch); 
    pg.wait_for_timeout(600)
    m1 = cdp_metrics(pg, client)
    out["perf"]["dashboard_search_typing_15chars"] = {
        "script_ms": round((m1["ScriptDuration"]-m0["ScriptDuration"])*1000), "layout_ms": round((m1["LayoutDuration"]-m0["LayoutDuration"])*1000),
        "recalc_style_ms": round((m1["RecalcStyleDuration"]-m0["RecalcStyleDuration"])*1000), "task_ms": round((m1["TaskDuration"]-m0["TaskDuration"])*1000)}
    print("typing cost:", out["perf"]["dashboard_search_typing_15chars"])
    ctx.close()

    # cold load measurements (cache disabled, CDP byte counting)
    ctx = b.new_context(viewport={"width": 1440, "height": 900})
    pg = ctx.new_page()
    login(pg, email); pg.wait_for_selector(".header__title", timeout=10000); settle(pg, 1500)
    client = ctx.new_cdp_session(pg); client.send("Network.enable"); client.send("Network.setCacheDisabled", {"cacheDisabled": True})
    reqs = {}; done = {}
    client.on("Network.responseReceived", lambda e: reqs.__setitem__(e["requestId"], (e["response"]["url"], e["type"])))
    client.on("Network.loadingFinished", lambda e: done.__setitem__(e["requestId"], e["encodedDataLength"]))
    t0 = time.time()
    pg.goto(BASE + "/"); pg.wait_for_selector(".header__title"); pg.wait_for_selector(".dashboard", timeout=10000)
    pg.wait_for_selector("svg.recharts-surface", timeout=10000); settle(pg, 800)
    totals = {"Script": 0, "Stylesheet": 0, "Image": 0, "Font": 0, "XHR/Fetch": 0, "Other": 0}; nreq = 0; scripts = []
    for rid, (url, typ) in reqs.items():
        if rid not in done: continue
        if "localhost:4173" in url or "localhost:5432" in url:
            k = {"Script": "Script", "Stylesheet": "Stylesheet", "Image": "Image", "Font": "Font"}.get(typ, "Other"); nreq += 1
            totals[k] += done[rid]
            if typ == "Script": scripts.append((url.split("/")[-1], done[rid]))
    nav = pg.evaluate("(() => { const n=performance.getEntriesByType('navigation')[0]; const fcp=performance.getEntriesByName('first-contentful-paint')[0]; return {domContentLoaded: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd), fcp: fcp?Math.round(fcp.startTime):None}; })()".replace("None","null"))
    out["perf"]["cold_dashboard_load"] = {"transferred_bytes": totals, "app_requests": nreq, "scripts": scripts, **nav}
    print("cold load:", out["perf"]["cold_dashboard_load"])
    ctx.close()
    b.close()
json.dump(out, open(f"/home/claude/work/testing/extra-{LABEL}.json", "w"), indent=1)
