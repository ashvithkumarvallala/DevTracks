# Phase 7 Increment 1 – test harness (not part of the app)

These are the tools used to produce the results in `PHASE7_INCREMENT1_REPORT.md`. They are **not** needed to build or run DevTrack, and nothing in `src/` imports them. You can delete this folder.

**They test the front end against a local MOCK of Supabase, not your real project.**

| File | Purpose |
|---|---|
| `mock-supabase.mjs` | Tiny in-memory imitation of Supabase Auth + the table API (per-user isolation, a few CHECK limits from your SQL). Node 18+, no dependencies. |
| `e2e.py` | 46 functional checks + responsive overflow scan (5 viewports x 8 pages). |
| `extra.py` | Targeted reproductions (reminder dismissal, settings draft, drawer, tap targets) and performance measurements. |
| `visual.py`, `coldpage.py` | Cold deep-link screenshots (for before/after diffs) and cold-load byte counts. |
| `css_deps.py` | Static check: CSS used by a code-split page but defined in another page's stylesheet. Run: `python3 phase7-testing/css_deps.py "$(pwd)/src"` |
| `run.sh` | Builds the app pointing at the mock (using throw-away fake keys passed on the command line, never written to disk), starts the mock + `vite preview`, runs `e2e.py`. |

Requirements: Python 3 with `playwright` (+ a Chromium), Pillow for `visual.py`. Paths inside the scripts point at the author's sandbox (`/home/claude/work/...`); edit them before reuse. Usage: `./phase7-testing/run.sh <path-to-app> <label>`.
