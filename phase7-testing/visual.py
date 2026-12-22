import os, sys, json, time
from e2e import *
from PIL import Image, ImageChops
LABEL = os.environ["LABEL"]; OUTDIR = f"/home/claude/work/testing/visual-{LABEL}"; os.makedirs(OUTDIR, exist_ok=True)
admin("/__admin/reset", {})
FIXED = lambda d: f"2026-12-{d:02d}T12:00:00+00:00"
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx, pg = new_page(b, 1440, 900)
    email = "visual@example.com"; signup(pg, "Visual User", email)
    cats = ["python", "web-dev", "java", "dsa", "ml"]
    admin("/__admin/seed", {"email": email, "table": "topics", "rows": [{"id": f"t{i}", "category_id": cats[i % 5], "title": f"Topic {i}", "completed": i % 2 == 0, "hours": 2, "completed_at": FIXED(10 + i % 10) if i % 2 == 0 else None, "created_at": FIXED(1)} for i in range(14)]})
    admin("/__admin/seed", {"email": email, "table": "tasks", "rows": [{"id": f"k{i}", "title": f"Visual task {i}", "category": "Python", "priority": ["high", "medium", "low"][i % 3], "completed": i % 4 == 0, "completed_at": FIXED(15) if i % 4 == 0 else None, "due_date": FIXED(10 + i * 2), "due_time": "", "scheduled_date": FIXED(10 + i * 2), "created_at": FIXED(3)} for i in range(8)]})
    admin("/__admin/seed", {"email": email, "table": "goals", "rows": [{"id": f"g{i}", "title": f"Visual goal {i}", "timeframe": ["Weekly", "Monthly"][i % 2], "target": 10, "current": 3 * i, "unit": "items", "due_date": FIXED(20 + i), "due_time": "", "created_at": FIXED(2)} for i in range(3)]})
    state = ctx.storage_state(); ctx.close()
    for (w, h) in [(1440, 900), (390, 844)]:
        for path in PAGES:
            c = b.new_context(viewport={"width": w, "height": h}, storage_state=state)
            pg = c.new_page(); pg.goto(BASE + path); pg.wait_for_selector(".header__title", timeout=10000); pg.wait_for_timeout(1800)
            pg.screenshot(path=f"{OUTDIR}/{w}-{path.strip('/') or 'dashboard'}.png", full_page=True, animations="disabled")
            c.close()
    b.close()
