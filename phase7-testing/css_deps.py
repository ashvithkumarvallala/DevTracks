import re, os, sys, collections
SRC = sys.argv[1]
def read(p): return open(p, encoding='utf-8').read()
def resolve(frm, spec):
    base = os.path.normpath(os.path.join(os.path.dirname(frm), spec))
    for ext in ['', '.js', '.jsx', '.css']:
        if os.path.isfile(base+ext): return base+ext
    for ext in ['.js', '.jsx']:
        if os.path.isfile(os.path.join(base, 'index'+ext)): return os.path.join(base, 'index'+ext)
    return None
imp = re.compile(r"""import\s+(?:[^'"]*?from\s+)?['"](\.{1,2}/[^'"]+)['"]""")
dyn = re.compile(r"""import\(\s*['"](\.{1,2}/[^'"]+)['"]\s*\)""")
def graph(entry, follow_dynamic=False):
    seen, stack = set(), [entry]
    while stack:
        f = stack.pop()
        if f in seen or not f: continue
        seen.add(f)
        if not f.endswith(('.js', '.jsx')): continue
        s = read(f)
        specs = imp.findall(s) + (dyn.findall(s) if follow_dynamic else [])
        for spec in specs:
            r = resolve(f, spec)
            if r: stack.append(r)
    return seen
cls_def = re.compile(r"\.([A-Za-z_][A-Za-z0-9_-]*)")
def css_classes(f):
    s = re.sub(r"/\*.*?\*/", "", read(f), flags=re.S)
    return set(cls_def.findall(re.sub(r"\{[^}]*\}", "{}", s)))
def jsx_classes(f):
    s = read(f); toks = set()
    for m in re.finditer(r"className=(?:\"([^\"]*)\"|\{`([^`]*)`\}|\{'([^']*)'\})", s):
        txt = ' '.join(g for g in m.groups() if g)
        txt = re.sub(r"\$\{[^}]*\}", " ", txt)
        toks |= {t for t in txt.split() if re.fullmatch(r"[a-z][a-z0-9_-]*", t) and ('-' in t or '_' in t)}
    # class names inside conditionals/ternaries within template literals
    for m in re.finditer(r"['\"`]([a-z][a-z0-9]*(?:[-_]{1,2}[a-z0-9]+)+)['\"`]", s):
        toks.add(m.group(1))
    return toks
main = os.path.join(SRC, 'main.jsx')
eager = graph(main)
eager_css = set()
for f in eager:
    if f.endswith('.css'): eager_css.add(f)
for f in list(eager):
    if f.endswith(('.js','.jsx')):
        for spec in imp.findall(read(f)):
            r = resolve(f, spec)
            if r and r.endswith('.css'): eager_css.add(r)
all_css = [os.path.join(dp, n) for dp, _, ns in os.walk(SRC) for n in ns if n.endswith('.css')]
defs = {c: css_classes(c) for c in all_css}
lazy_entries = {}
for f in eager:
    if f.endswith('.jsx') or f.endswith('.js'):
        for spec in dyn.findall(read(f)):
            r = resolve(f, spec)
            if r: lazy_entries[r] = f
problems = collections.defaultdict(list)
for entry in sorted(lazy_entries):
    mods = graph(entry) - eager
    mods_all = graph(entry)
    css_avail = set(eager_css)
    for m in mods_all:
        if m.endswith(('.js','.jsx')):
            for spec in imp.findall(read(m)):
                r = resolve(m, spec)
                if r and r.endswith('.css'): css_avail.add(r)
    avail_classes = set().union(*(defs[c] for c in css_avail if c in defs))
    for m in mods_all:
        if not m.endswith('.jsx'): continue
        for t in sorted(jsx_classes(m)):
            if t in avail_classes: continue
            owners = [os.path.relpath(c, SRC) for c in all_css if t in defs[c]]
            if owners: problems[os.path.relpath(entry, SRC)].append((os.path.relpath(m, SRC), t, owners))
if not problems: print("No cross-chunk CSS dependencies found.")
for entry, items in problems.items():
    print(f"\n[{entry}] uses classes whose CSS is NOT loaded with it:")
    seen=set()
    for m, t, owners in items:
        if (m,t) in seen: continue
        seen.add((m,t)); print(f"   {m}: .{t}  -> defined only in {owners}")
