import json, os, sys, time, datetime, urllib.request
from playwright.sync_api import sync_playwright, expect

BASE = os.environ.get("BASE_URL", "http://localhost:4173")
MOCK = os.environ.get("MOCK_URL", "http://localhost:54321")
LABEL = os.environ.get("LABEL", "run")
OUT = os.environ.get("OUT", f"/home/claude/work/testing/results-{LABEL}.json")

results = []
console_issues = []
failed_requests = []

def admin(path, body=None):
    req = urllib.request.Request(MOCK + path, data=json.dumps(body).encode() if body is not None else None,
                                 headers={"content-type": "application/json"}, method="POST" if body is not None else "GET")
    return json.loads(urllib.request.urlopen(req).read() or b"null")

def record(name, ok, note=""):
    results.append({"test": name, "ok": bool(ok), "note": note})
    print(("PASS " if ok else "FAIL ") + name + (f"  -- {note}" if note else ""), flush=True)

def run(name, fn):
    try:
        r = fn()
        if isinstance(r, tuple):
            record(name, r[0], r[1])
        else:
            record(name, True, "")
    except Exception as e:
        record(name, False, f"{type(e).__name__}: {str(e).splitlines()[0][:300]}")

def iso(days):
    d = datetime.date.today() + datetime.timedelta(days=days)
    return d.isoformat()

def new_page(browser, width=1440, height=900, storage=None):
    ctx = browser.new_context(viewport={"width": width, "height": height})
    pg = ctx.new_page()
    pg.on("console", lambda m: console_issues.append({"type": m.type, "text": m.text[:300], "url": pg.url}) if m.type in ("error", "warning") else None)
    pg.on("pageerror", lambda e: console_issues.append({"type": "pageerror", "text": str(e)[:300], "url": pg.url}))
    pg.on("response", lambda r: failed_requests.append({"status": r.status, "url": r.url[:140], "method": r.request.method}) if r.status >= 400 and "/__admin" not in r.url else None)
    return ctx, pg

def signup(pg, name, email, pw="password123"):
    pg.goto(BASE + "/signup")
    pg.fill("#signup-name", name); pg.fill("#signup-email", email)
    pg.fill("#signup-password", pw); pg.fill("#signup-confirm-password", pw)
    pg.click("button.auth-submit")
    pg.wait_for_selector(".header__title", timeout=10000)

def login(pg, email, pw="password123"):
    pg.goto(BASE + "/login")
    pg.fill("#login-email", email); pg.fill("#login-password", pw)
    pg.click("button.auth-submit")

def goto(pg, path):
    pg.evaluate("p => { history.pushState({}, '', p); dispatchEvent(new PopStateEvent('popstate')); }", path)
    pg.wait_for_timeout(250)

def settle(pg, ms=500):
    pg.wait_for_timeout(ms)

PAGES = ["/", "/learning", "/tasks", "/goals", "/calendar", "/analytics", "/reports", "/settings"]
VIEWPORTS = [(1440, 900), (1024, 768), (768, 1024), (390, 844), (360, 740)]

def overflow_report(pg):
    return pg.evaluate("""() => {
      const vw = document.documentElement.clientWidth;
      const doc = document.documentElement.scrollWidth;
      const offenders = []; const clippedList = [];
      document.querySelectorAll('body *').forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return;
        const cs = getComputedStyle(el);
        if (cs.position === 'fixed' || cs.visibility === 'hidden' || cs.display === 'none') return;
        // ignore elements inside a scroll container that scrolls horizontally on purpose
        let p = el.parentElement, scrollable = false, hiddenClip = false;
        while (p && p !== document.body) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll') { scrollable = true; break; } if (o === 'hidden' || o === 'clip') { const pr = p.getBoundingClientRect(); if (r.right > pr.right + 1 || r.left < pr.left - 1) hiddenClip = true; } p = p.parentElement; }
        if (scrollable) return;
        if (hiddenClip) { if (r.width > 8) clippedList.push({ tag: el.tagName.toLowerCase(), cls: (typeof el.className === 'string' ? el.className : '').slice(0, 60) }); return; }
        // off-canvas sidebar on mobile is intentionally translated away
        if (el.closest('.sidebar, .sidebar-backdrop')) return;
        if (r.right > vw + 1 || r.left < -1) offenders.push({ tag: el.tagName.toLowerCase(), cls: (el.className && el.className.baseVal === undefined ? el.className : '').toString().slice(0, 60), left: Math.round(r.left), right: Math.round(r.right) });
      });
      return { vw, doc, overflow: doc > vw + 1, offenders: offenders.slice(0, 6), count: offenders.length, clipped: clippedList.slice(0, 6), clippedCount: clippedList.length };
    }""")

def main():
    admin("/__admin/reset", {})
    with sync_playwright() as p:
        browser = p.chromium.launch()
        email = f"alice{int(time.time())}@example.com"

        # ---------------- AUTH ----------------
        ctx, pg = new_page(browser)
        def t_protected_redirect():
            pg.goto(BASE + "/tasks"); pg.wait_for_url("**/login", timeout=8000)
            return True
        run("auth: unauthenticated /tasks redirects to /login", t_protected_redirect)

        def t_signup_validation():
            pg.goto(BASE + "/signup")
            pg.fill("#signup-name", "A"); pg.click("button.auth-submit")
            return ("at least 2 characters" in pg.inner_text("body"), "")
        run("auth: signup validation message", t_signup_validation)

        run("auth: signup creates account and lands on dashboard", lambda: signup(pg, "Alice Tester", email))
        run("auth: default categories seeded (5)", lambda: (pg.evaluate("1") and len(admin('/__admin/dump')['categories']) == 5, ""))

        def t_logout():
            pg.click('button[aria-label="Log out"]'); pg.wait_for_url("**/login", timeout=8000); return True
        run("auth: logout returns to /login", t_logout)

        def t_bad_login():
            login(pg, email, "wrongpass"); pg.wait_for_selector("text=Incorrect email or password", timeout=5000); return True
        run("auth: wrong password shows friendly error", t_bad_login)

        def t_login():
            login(pg, email); pg.wait_for_selector(".header__title", timeout=8000); return True
        run("auth: login succeeds", t_login)

        def t_session_persist():
            pg.reload(); pg.wait_for_selector(".header__title", timeout=8000); return True
        run("auth: session persists across reload", t_session_persist)

        def t_unknown_route():
            pg.goto(BASE + "/does-not-exist"); pg.wait_for_selector(".header__title", timeout=8000)
            return (pg.url.rstrip("/") == BASE, pg.url)
        run("routing: unknown route redirects to dashboard", t_unknown_route)

        # ---------------- LEARNING ----------------
        goto(pg, "/learning"); settle(pg)
        def t_add_category():
            pg.click("text=New Category"); pg.fill("#category-name", "System Design")
            pg.click("text=Create Category"); settle(pg, 700)
            return ("System Design" in pg.inner_text("body"), "")
        run("categories: create category", t_add_category)

        def t_dup_category():
            pg.click("text=New Category"); pg.fill("#category-name", "system design")
            pg.click("text=Create Category"); settle(pg)
            return ("already exists" in pg.inner_text("body"), "")
        run("categories: duplicate name rejected (case-insensitive)", t_dup_category)
        try: pg.click("text=Close")
        except Exception: pass

        def t_add_topic():
            pg.click("button:has-text('All Tracks')"); settle(pg, 300)
            card = pg.locator('article[aria-label="Python"]')
            card.locator('input[aria-label="New topic name for Python"]').fill("Generators")
            card.locator("button:has-text('Add')").click(); settle(pg, 700)
            return ("Generators" in pg.inner_text("body"), "")
        run("topics: add topic", t_add_topic)

        def t_toggle_topic():
            pg.locator('article[aria-label="Python"]').locator("li", has_text="Generators").locator("button").first.click(); settle(pg, 700)
            rows = admin('/__admin/dump')['topics']
            return (rows[0]['completed'] is True and rows[0]['completed_at'], "")
        run("topics: complete topic persists completed_at", t_toggle_topic)

        def t_edit_topic():
            pg.click('button[aria-label=\'Edit "Generators"\']'); pg.fill('input[aria-label="Edit topic name"]', "Generators 2")
            pg.click('button[aria-label="Save topic name"]'); settle(pg, 700)
            return (admin('/__admin/dump')['topics'][0]['title'] == "Generators 2", "")
        run("topics: edit topic title", t_edit_topic)

        def t_delete_category_with_topics():
            # category with topics cannot be deleted (checked in context). Just ensure topic delete works
            pg.click('button[aria-label=\'Delete "Generators 2"\']'); settle(pg, 700)
            return (len(admin('/__admin/dump').get('topics', [])) == 0, "")
        run("topics: delete topic", t_delete_category_with_topics)

        # ---------------- TASKS ----------------
        goto(pg, "/tasks"); settle(pg)
        def t_add_task():
            pg.fill("#task-title", "Write unit tests"); pg.click(".tasks-submit-btn"); settle(pg, 700)
            return ("Write unit tests" in pg.inner_text("body"), "")
        run("tasks: add task", t_add_task)

        def t_task_validation():
            pg.fill("#task-title", "ab"); pg.click(".tasks-submit-btn")
            return ("at least 3 characters" in pg.inner_text("body"), "")
        run("tasks: short title validation", t_task_validation)

        def t_toggle_task():
            pg.locator("button[aria-label*='omplete']").first.click(); settle(pg, 700)
            t = admin('/__admin/dump')['tasks'][0]
            return (t['completed'] is True, "")
        run("tasks: complete task", t_toggle_task)

        def t_long_title():
            pg.fill("#task-title", "x" * 600); pg.click(".tasks-submit-btn"); settle(pg, 900)
            body = pg.inner_text("body")
            tasks = admin('/__admin/dump')['tasks']
            has_long = any(len(t['title']) > 500 for t in tasks)
            return (not has_long, f"UI shows error toast: {'Could not' in body}; maxLength attr={pg.get_attribute('#task-title','maxlength')}")
        run("tasks: 600-char title is blocked or cleanly rejected", t_long_title)
        pg.fill("#task-title", "")
        pg.wait_for_timeout(3500)

        def t_search_tasks():
            pg.fill('input[aria-label="Search topics, tasks, and goals"]', "unit"); settle(pg)
            n = pg.locator(".task-card, .tasks-stack > *").count()
            pg.fill('input[aria-label="Search topics, tasks, and goals"]', ""); return (n >= 1, "")
        run("search: header search filters tasks page", t_search_tasks)

        def t_delete_task():
            for _ in range(5):
                if pg.locator("button[aria-label^='Delete task']").count() == 0: break
                pg.locator("button[aria-label^='Delete task']").first.click(); settle(pg, 600)
            return (len(admin('/__admin/dump').get('tasks', [])) == 0, "")
        run("tasks: delete task", t_delete_task)

        # ---------------- GOALS ----------------
        goto(pg, "/goals"); settle(pg)
        def t_add_goal():
            pg.fill("#goal-new-title", "Solve 10 graph problems"); pg.fill("#goal-new-target", "3")
            pg.fill("#goal-new-unit", "problems"); pg.fill("#goal-new-due", iso(5)); 
            pg.click(".goals-submit-btn"); settle(pg, 800)
            return ("Solve 10 graph problems" in pg.inner_text("body"), "")
        run("goals: create goal", t_add_goal)

        def t_goal_progress():
            pg.click('button[aria-label^="Increase progress"]'); settle(pg, 600)
            pg.click('button[aria-label^="Increase progress"]'); settle(pg, 700)
            g = admin('/__admin/dump')['goals'][0]
            return (g['current'] == 2, f"current={g['current']}")
        run("goals: progress increments and persists", t_goal_progress)

        def t_goal_complete():
            pg.click('button[aria-label^="Mark"]'); settle(pg, 700)
            g = admin('/__admin/dump')['goals'][0]
            return (g['current'] == g['target'], f"{g['current']}/{g['target']}")
        run("goals: mark complete reaches target", t_goal_complete)

        def t_goal_edit():
            pg.click('button[aria-label^="Edit goal"]'); 
            ti = pg.locator("input[id^='goal-title-']"); ti.fill("Edited goal title")
            pg.locator("button.goals-btn--primary").click(); settle(pg, 700)
            return (admin('/__admin/dump')['goals'][0]['title'] == "Edited goal title", "")
        run("goals: edit goal", t_goal_edit)

        def t_goal_delete():
            pg.click('button[aria-label^="Delete goal"]'); settle(pg, 300)
            pg.locator(".goal-confirm__actions button").last.click(); settle(pg, 700)
            return (len(admin('/__admin/dump').get('goals', [])) == 0, "")
        run("goals: delete goal (with confirm)", t_goal_delete)

        # ---------------- CALENDAR + NOTIFICATIONS ----------------
        admin("/__admin/seed", {"email": email, "table": "tasks", "rows": [
            {"id": "t-over", "title": "Overdue seeded task", "category": "Python", "priority": "high", "completed": False, "due_date": f"{iso(-3)}T12:00:00+00:00", "due_time": "", "created_at": f"{iso(-5)}T10:00:00+00:00"},
            {"id": "t-soon", "title": "Due soon seeded task", "category": "Java", "priority": "medium", "completed": False, "due_date": f"{iso(1)}T12:00:00+00:00", "due_time": "09:00 am", "scheduled_date": f"{iso(1)}T12:00:00+00:00", "created_at": f"{iso(-1)}T10:00:00+00:00"},
        ]})
        pg.reload(); pg.wait_for_selector(".header__title"); settle(pg, 1500)

        def t_notifications_generated():
            rows = admin('/__admin/dump').get('notifications', [])
            return (len(rows) >= 2, f"{len(rows)} notifications")
        run("notifications: reminders auto-generated for overdue + upcoming tasks", t_notifications_generated)

        def t_notif_badge_and_read():
            badge = pg.locator(".notif-badge").inner_text()
            pg.click(".notif-trigger"); settle(pg, 300)
            pg.click("text=Mark all"); settle(pg, 700)
            unread = [n for n in admin('/__admin/dump')['notifications'] if not n['is_read']]
            return (len(unread) == 0, f"badge was {badge}")
        run("notifications: badge + mark all read", t_notif_badge_and_read)

        def t_notif_no_dupes_after_reload():
            before = len(admin('/__admin/dump')['notifications'])
            pg.keyboard.press("Escape"); pg.reload(); pg.wait_for_selector(".header__title"); settle(pg, 1500)
            after = len(admin('/__admin/dump')['notifications'])
            return (before == after, f"{before}->{after}")
        run("notifications: no duplicates after reload (dedupe)", t_notif_no_dupes_after_reload)

        def t_notif_clear():
            pg.click(".notif-trigger"); pg.click('button[aria-label="Clear all notifications"]'); pg.click(".notif-confirm .notif-text-btn--danger"); settle(pg, 800)
            return (len(admin('/__admin/dump').get('notifications', [])) == 0, "")
        run("notifications: clear all", t_notif_clear)
        pg.keyboard.press("Escape")

        goto(pg, "/calendar"); settle(pg, 600)
        def t_calendar_views():
            ok = []
            for v in ["Week", "Day", "Month"]:
                pg.click(f"button[role=tab]:has-text('{v}')"); settle(pg, 300)
                ok.append(pg.locator(".cal-period-title").inner_text() != "")
            return (all(ok), "")
        run("calendar: Month/Week/Day views render", t_calendar_views)

        def t_calendar_nav():
            title = pg.locator(".cal-period-title").inner_text()
            pg.click('button[aria-label="Next month"]'); settle(pg, 200)
            t2 = pg.locator(".cal-period-title").inner_text()
            pg.click('button[aria-label="Previous month"]'); settle(pg, 200)
            return (title != t2 and pg.locator(".cal-period-title").inner_text() == title, f"{title} -> {t2}")
        run("calendar: next/previous month navigation", t_calendar_nav)

        def t_calendar_schedule_task():
            pg.click("text=Schedule item"); settle(pg, 300)
            pg.fill("input[placeholder^='e.g., Review SQL']", "Calendar created task")
            pg.locator(".cal-modal input[type=date]").first.fill(iso(2))
            pg.locator(".cal-modal button[type=submit]").click(); settle(pg, 900)
            rows = [t for t in admin('/__admin/dump')['tasks'] if t['title'] == "Calendar created task"]
            return (len(rows) == 1, "")
        run("calendar: schedule new task via modal", t_calendar_schedule_task)

        def t_calendar_schedule_goal():
            pg.click("text=Schedule item"); settle(pg, 300)
            pg.click("button[role=tab]:has-text('Goal')"); settle(pg, 200)
            pg.fill("input[placeholder^='e.g., Complete Graph']", "Calendar goal")
            pg.locator(".cal-modal input[type=date]").last.fill(iso(4))
            pg.locator(".cal-modal button[type=submit]").click(); settle(pg, 900)
            rows = [t for t in admin('/__admin/dump').get('goals', []) if t['title'] == "Calendar goal"]
            return (len(rows) == 1, "")
        run("calendar: schedule new goal via modal", t_calendar_schedule_goal)

        # ---------------- ANALYTICS / REPORTS ----------------
        goto(pg, "/analytics"); settle(pg, 1200)
        run("analytics: page renders charts (svg present)", lambda: (pg.locator("svg.recharts-surface").count() >= 1, f"{pg.locator('svg.recharts-surface').count()} charts"))
        goto(pg, "/reports"); settle(pg, 1200)
        def t_reports():
            pg.click("button[role=tab]:has-text('Weekly')") if pg.locator("button[role=tab]:has-text('Weekly')").count() else None
            settle(pg, 400)
            return (pg.locator(".reports-kpis").count() == 1, "")
        run("reports: renders KPIs and period switch", t_reports)
        def t_reports_invalid_range():
            inputs = pg.locator(".reports-date-inputs input")
            inputs.nth(0).fill(iso(5)); inputs.nth(1).fill(iso(1)); settle(pg, 300)
            return (pg.locator(".reports-error").count() == 1, "")
        run("reports: invalid range shows error state", t_reports_invalid_range)

        # ---------------- SETTINGS / DASHBOARD CUSTOMIZE ----------------
        goto(pg, "/settings"); settle(pg, 400)
        def t_profile():
            pg.locator("input[maxlength='80']").fill("Alice Renamed"); pg.click("text=Save profile"); settle(pg, 800)
            return (admin('/__admin/dump')['profiles'][0]['name'] == "Alice Renamed", "")
        run("settings: save profile name", t_profile)
        def t_theme():
            pg.click('button[aria-label^="Switch to dark"]'); settle(pg, 800)
            return (pg.evaluate("document.documentElement.getAttribute('data-theme')") == "dark" and admin('/__admin/dump')['profiles'][0]['theme'] == 'dark', "")
        run("settings: dark theme persists", t_theme)
        def t_notif_prefs():
            pg.click("text=Save notification settings"); settle(pg, 800)
            return (len(admin('/__admin/dump').get('user_preferences', [])) == 1, "")
        run("settings: notification prefs saved (user_preferences row)", t_notif_prefs)

        goto(pg, "/"); settle(pg, 600)
        def t_customizer():
            pg.click("text=Customize"); settle(pg, 400)
            dlg = pg.locator("[role=dialog]").first
            ok = dlg.is_visible()
            pg.keyboard.press("Escape"); settle(pg, 200)
            return (ok and not pg.locator("[role=dialog]").count(), "")
        run("dashboard: customizer opens and closes with Escape", t_customizer)

        # ---------------- CROSS-USER ISOLATION ----------------
        ctx2, pg2 = new_page(browser)
        email2 = f"bob{int(time.time())}@example.com"
        signup(pg2, "Bob", email2); settle(pg2, 800)
        def t_isolation():
            goto(pg2, "/tasks"); settle(pg2, 500)
            body = pg2.inner_text("body")
            return ("Overdue seeded task" not in body and "Calendar created task" not in body, "")
        run("security(mock): second user does not see first user's tasks", t_isolation)
        def t_isolation_requests():
            log = admin('/__admin/log')
            bad = [l for l in log if l['method'] == 'GET' and 'user_id=eq.' in l['query'] is False]
            return (all('user_id=eq.' in l['query'] for l in log if l['method'] in ('GET', 'PATCH', 'DELETE')), "every read/update/delete request carries a user_id filter")
        run("security: all client queries include explicit user_id filter", t_isolation_requests)
        ctx2.close()

        # ---------------- ERROR HANDLING ----------------
        def t_write_failure_rolls_back():
            goto(pg, "/tasks"); settle(pg, 400)
            admin("/__admin/fail", {"table": "tasks", "method": "POST", "status": 500, "message": "boom"})
            pg.fill("#task-title", "Will fail to save"); pg.click(".tasks-submit-btn"); settle(pg, 1200)
            body = pg.inner_text("body")
            return ("Could not add the task" in body and "The change was undone" in body, "")
        run("errors: failed write shows toast and rolls back optimistic task", t_write_failure_rolls_back)

        def t_load_failure():
            admin("/__admin/fail", {"table": "tasks", "method": "GET", "status": 500, "message": "db down"})
            pg.reload(); pg.wait_for_selector("text=could not be loaded", timeout=8000)
            ok = pg.locator("button:has-text('Try again')").count() == 1
            pg.click("button:has-text('Try again')"); pg.wait_for_selector(".header__title", timeout=8000)
            return (ok, "")
        run("errors: load failure shows retry screen and recovers", t_load_failure)

        # ---------------- LONG TITLE REMINDER REGRESSION ----------------
        def t_long_title_reminder():
            admin("/__admin/seed", {"email": email, "table": "tasks", "rows": [
                {"id": "t-long", "title": "L" * 240, "category": "Python", "priority": "low", "completed": False, "due_date": f"{iso(-1)}T12:00:00+00:00", "due_time": "", "created_at": f"{iso(-2)}T10:00:00+00:00"}]})
            n0 = len(admin('/__admin/dump').get('notifications', []))
            admin("/__admin/fail", {"table": "__none__"})
            pg.reload(); pg.wait_for_selector(".header__title"); settle(pg, 2000)
            rows = admin('/__admin/dump').get('notifications', [])
            body = pg.inner_text("body")
            return (any(r['entity_id'] == 't-long' for r in rows) and "Could not sync reminders" not in body, f"notifications {n0}->{len(rows)}; toast: {'Could not sync reminders' in body}")
        run("regression: 240-char task title does not break reminder sync", t_long_title_reminder)

        ctx.close()

        # ---------------- RESPONSIVE SCAN ----------------
        overflow_rows = []
        ctx3, pg3 = new_page(browser, 1440, 900)
        login(pg3, email); pg3.wait_for_selector(".header__title", timeout=8000)
        # make richer data for layout checks
        admin("/__admin/seed", {"email": email, "table": "goals", "rows": [
            {"id": "g-long", "title": "A fairly long goal title to test wrapping behaviour on very small screens", "timeframe": "Weekly", "target": 10, "current": 4, "unit": "problems", "due_date": f"{iso(3)}T12:00:00+00:00", "due_time": "", "created_at": f"{iso(-1)}T10:00:00+00:00"}]})
        admin("/__admin/seed", {"email": email, "table": "categories", "rows": [
            {"id": "long-cat", "name": "An Extremely Long Category Name For Layout Testing", "color": "#EC4899", "short_label": "ELC", "sort_order": 9}]})
        for (w, h) in VIEWPORTS:
            pg3.set_viewport_size({"width": w, "height": h})
            for path in PAGES:
                pg3.goto(BASE + path); pg3.wait_for_selector(".header__title", timeout=8000); settle(pg3, 900)
                rep = overflow_report(pg3)
                if w in (390, 1024):
                    os.makedirs(f"/home/claude/work/testing/shots-{LABEL}", exist_ok=True)
                    pg3.screenshot(path=f"/home/claude/work/testing/shots-{LABEL}/{w}-{path.strip('/') or 'dashboard'}.png", full_page=True)
                overflow_rows.append({"viewport": f"{w}x{h}", "page": path, **rep})
        ctx3.close()
        # extra: modal + dropdown overflow on mobile
        ctx4, pg4 = new_page(browser, 390, 844)
        login(pg4, email); pg4.wait_for_selector(".header__title", timeout=8000)
        extras = []
        goto(pg4, "/calendar"); settle(pg4, 600)
        pg4.click("text=Schedule item"); settle(pg4, 400)
        modal_rect = pg4.evaluate("""() => { const m = document.querySelector('.cal-modal'); if(!m) return null; const r = m.getBoundingClientRect(); return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,vw:innerWidth,vh:innerHeight, scrollH:m.scrollHeight, clientH:m.clientHeight, overflowY:getComputedStyle(m).overflowY}; }""")
        extras.append({"item": "calendar modal @390", "rect": modal_rect})
        pg4.keyboard.press("Escape")
        goto(pg4, "/"); settle(pg4, 500)
        pg4.click('button[aria-label="Open navigation menu"]'); settle(pg4, 500)
        side = pg4.evaluate("""() => { const s = document.querySelector('.sidebar'); const r = s.getBoundingClientRect(); return {left:r.left,right:r.right,bottom:r.bottom,vh:innerHeight, vw: innerWidth}; }""")
        extras.append({"item": "mobile sidebar open @390", "rect": side})
        pg4.keyboard.press("Escape"); settle(pg4, 300)
        extras.append({"item": "mobile sidebar still open after Escape", "open": pg4.evaluate("document.querySelector('.sidebar').classList.contains('sidebar--open')")})
        try: pg4.click('button[aria-label="Close navigation menu"]', timeout=1500)
        except Exception: pass
        settle(pg4, 400)
        pg4.click('.header__search input'); pg4.fill('.header__search input', 'a'); settle(pg4, 300)
        dd = pg4.evaluate("""() => { const d = document.querySelector('.header__search-dropdown'); if(!d) return null; const r = d.getBoundingClientRect(); return {left:r.left,right:r.right,vw:innerWidth}; }""")
        extras.append({"item": "header search dropdown @390", "rect": dd})
        pg4.click(".notif-trigger"); settle(pg4, 300)
        np_ = pg4.evaluate("""() => { const d = document.querySelector('.notif-popover'); if(!d) return null; const r = d.getBoundingClientRect(); return {left:r.left,right:r.right,vw:innerWidth}; }""")
        extras.append({"item": "notification popover @390", "rect": np_})
        ctx4.close()
        browser.close()

    summary = {"label": LABEL, "results": results, "overflow": overflow_rows, "extras": extras,
               "console_issues": console_issues, "failed_requests": failed_requests}
    json.dump(summary, open(OUT, "w"), indent=1)
    passed = sum(r["ok"] for r in results)
    print(f"\n{passed}/{len(results)} functional checks passed")
    bad = [o for o in overflow_rows if o["overflow"] or o["count"] or o["clippedCount"]]
    print(f"responsive: {len(bad)}/{len(overflow_rows)} page/viewport combos with overflow or off-screen elements")

if __name__ == "__main__":
    main()
