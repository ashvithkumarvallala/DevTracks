// Minimal in-memory mock of the Supabase endpoints DevTrack uses. TEST HARNESS ONLY.
// It enforces per-user isolation (like RLS) and a few schema constraints from supabase/*.sql.
import http from 'node:http';
import { URL } from 'node:url';

const PORT = Number(process.env.PORT || 54321);
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const users = new Map(); // email -> {id,email,password,meta}
const tables = {}; // table -> rows[]
const log = [];
const failNext = { rules: [] }; // fault injection

const CONSTRAINTS = {
  tasks: (r) => (r.title && String(r.title).trim().length <= 500 ? null : '23514'),
  goals: (r) => (r.title && String(r.title).trim().length <= 500 ? null : '23514'),
  notifications: (r) =>
    String(r.title || '').length > 200 || String(r.message || '').length > 600 ? '23514' : null,
};
const PK = { profiles: ['user_id'], user_preferences: ['user_id'], data_migrations: ['user_id'] };
const pkOf = (t) => PK[t] || ['user_id', 'id'];

function token(user) {
  const now = Math.floor(Date.now() / 1000);
  const payload = { sub: user.id, role: 'authenticated', aud: 'authenticated', email: user.email, exp: now + 3600, iat: now };
  return `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(payload)}.sig`;
}
function session(user) {
  return {
    access_token: token(user), token_type: 'bearer', expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: `rt-${user.id}`,
    user: userJson(user),
  };
}
const userJson = (u) => ({ id: u.id, aud: 'authenticated', role: 'authenticated', email: u.email,
  user_metadata: u.meta, app_metadata: {}, identities: [{ id: u.id }], created_at: new Date().toISOString() });
const uidFrom = (req) => {
  const h = req.headers.authorization || '';
  try { return JSON.parse(Buffer.from(h.split('.')[1], 'base64url').toString()).sub; } catch { return null; }
};

function seed(user) {
  tables.profiles ||= []; tables.categories ||= [];
  tables.profiles.push({ user_id: user.id, name: user.meta.name || user.email.split('@')[0], role: 'Developer', theme: 'light', created_at: new Date().toISOString() });
  [['python', 'Python', '#F5B718', 'Py'], ['web-dev', 'Web Development', '#1D63F0', 'Web'], ['java', 'Java', '#F06438', 'Jv'], ['dsa', 'Data Structures & Algorithms', '#19C893', 'DSA'], ['ml', 'Machine Learning', '#7C3AED', 'ML']]
    .forEach(([id, name, color, short_label], i) => tables.categories.push({ user_id: user.id, id, name, color, short_label, sort_order: i }));
}

function applyFilters(rows, params) {
  let out = rows;
  for (const [k, v] of params) {
    if (['select', 'order', 'on_conflict', 'limit', 'offset', 'columns'].includes(k)) continue;
    const m = /^(eq|is)\.(.*)$/.exec(v);
    if (m) out = out.filter((r) => String(r[k] ?? 'null') === m[2] || (m[2] === 'null' && r[k] == null));
  }
  const order = params.get('order');
  if (order) {
    const [col, dir] = order.split('.');
    out = [...out].sort((a, b) => (a[col] > b[col] ? 1 : a[col] < b[col] ? -1 : 0) * (dir === 'desc' ? -1 : 1));
  }
  return out;
}

const send = (res, code, body, extra = {}) => {
  res.writeHead(code, { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*', ...extra });
  res.end(body === undefined ? '' : JSON.stringify(body));
};

http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204);
  const url = new URL(req.url, `http://localhost:${PORT}`);
  let raw = ''; for await (const c of req) raw += c;
  const body = raw ? JSON.parse(raw) : undefined;
  const path = url.pathname;

  if (path === '/__admin/reset') { users.clear(); for (const k in tables) delete tables[k]; failNext.rules = []; log.length = 0; return send(res, 200, { ok: true }); }
  if (path === '/__admin/log') return send(res, 200, log);
  if (path === '/__admin/dump') return send(res, 200, tables);
  if (path === '/__admin/fail') { failNext.rules.push(body); return send(res, 200, { ok: true }); }
  if (path === '/__admin/seed') {
    const u = users.get(body.email); const rows = tables[body.table] ||= [];
    body.rows.forEach((r) => rows.push({ user_id: u.id, ...r })); return send(res, 200, { ok: true });
  }

  // ---------- AUTH ----------
  if (path === '/auth/v1/signup') {
    if (users.has(body.email)) return send(res, 200, { ...userJson(users.get(body.email)), identities: [] });
    const user = { id: crypto.randomUUID(), email: body.email, password: body.password, meta: body.data || {} };
    users.set(body.email, user); seed(user);
    return send(res, 200, session(user));
  }
  if (path === '/auth/v1/token') {
    const gt = url.searchParams.get('grant_type');
    if (gt === 'password') {
      const u = users.get(body.email);
      if (!u || u.password !== body.password) return send(res, 400, { code: 'invalid_credentials', error_code: 'invalid_credentials', msg: 'Invalid login credentials', message: 'Invalid login credentials' });
      return send(res, 200, session(u));
    }
    if (gt === 'refresh_token') {
      const u = [...users.values()].find((x) => `rt-${x.id}` === body.refresh_token);
      return u ? send(res, 200, session(u)) : send(res, 400, { code: 'refresh_token_not_found', message: 'bad' });
    }
  }
  if (path === '/auth/v1/user') { const id = uidFrom(req); const u = [...users.values()].find((x) => x.id === id); return u ? send(res, 200, userJson(u)) : send(res, 401, { message: 'no' }); }
  if (path === '/auth/v1/logout') return send(res, 204);

  // ---------- REST ----------
  const rpc = /^\/rest\/v1\/rpc\/(.+)$/.exec(path);
  const rest = /^\/rest\/v1\/([a-z_]+)$/.exec(path);
  const uid = uidFrom(req);
  if (!uid) return send(res, 401, { message: 'JWT required', code: 'PGRST301' });
  if (rpc) return send(res, 200, { ok: false, status: 'account_not_empty', message: 'mock' });
  if (!rest) return send(res, 404, { message: 'not found' });
  const table = rest[1];
  const rows = (tables[table] ||= []);
  log.push({ method: req.method, table, query: url.search, uid });

  const rule = failNext.rules.findIndex((r) => (!r.table || r.table === table) && (!r.method || r.method === req.method));
  if (rule >= 0) { const r = failNext.rules[rule]; if (r.once !== false) failNext.rules.splice(rule, 1); return send(res, r.status || 500, { message: r.message || 'injected failure', code: r.code || 'XX000' }); }

  const prefer = req.headers.prefer || '';
  const wantsRows = prefer.includes('return=representation');
  const single = (req.headers.accept || '').includes('vnd.pgrst.object');
  const finish = (data, code = 200) => {
    if (single) {
      if (data.length !== 1) return send(res, 406, { code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned', details: `The result contains ${data.length} rows` });
      return send(res, code, data[0]);
    }
    return send(res, code, data);
  };
  const mine = () => rows.filter((r) => r.user_id === uid);

  if (req.method === 'GET') {
    const filtered = applyFilters(mine(), url.searchParams);
    const range = (req.headers.range || '').match(/(\d+)-(\d+)/);
    const page = range ? filtered.slice(+range[1], +range[2] + 1) : filtered;
    if (single && req.headers.accept.includes('nulls=null')) return send(res, 200, page[0] ?? null);
    return finish(page);
  }
  const items = Array.isArray(body) ? body : body ? [body] : [];
  if (req.method === 'POST') {
    const upsert = prefer.includes('resolution=');
    const ignore = prefer.includes('ignore-duplicates');
    const conflictCols = (url.searchParams.get('on_conflict') || pkOf(table).join(',')).split(',');
    const inserted = [];
    for (const it of items) {
      if (it.user_id !== uid) return send(res, 403, { code: '42501', message: 'new row violates row-level security policy' });
      const bad = CONSTRAINTS[table]?.(it); if (bad) return send(res, 400, { code: bad, message: 'check constraint violated' });
      const dup = rows.find((r) => conflictCols.every((c) => r[c] === it[c])) || rows.find((r) => pkOf(table).every((c) => r[c] === it[c]));
      if (dup) {
        if (!upsert) return send(res, 409, { code: '23505', message: 'duplicate key value violates unique constraint' });
        if (ignore) continue;
        Object.assign(dup, it); inserted.push(dup); continue;
      }
      const row = { created_at: new Date().toISOString(), ...it }; rows.push(row); inserted.push(row);
    }
    return wantsRows ? finish(inserted, 201) : send(res, 201);
  }
  if (req.method === 'PATCH') {
    const target = applyFilters(mine(), url.searchParams);
    for (const r of target) { const bad = CONSTRAINTS[table]?.({ ...r, ...body }); if (bad) return send(res, 400, { code: bad, message: 'check constraint violated' }); }
    target.forEach((r) => Object.assign(r, body));
    return wantsRows ? finish(target) : send(res, 204);
  }
  if (req.method === 'DELETE') {
    const target = applyFilters(mine(), url.searchParams);
    target.forEach((r) => rows.splice(rows.indexOf(r), 1));
    return wantsRows ? finish(target) : send(res, 204);
  }
  send(res, 405, { message: 'method' });
}).listen(PORT, () => console.log(`mock supabase on ${PORT}`));
