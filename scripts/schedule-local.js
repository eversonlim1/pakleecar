// 컴퓨터 안에서만 쓰는 예약 스케줄 서버 (Supabase 없이).
// 홈페이지와 같은 schedule.html 화면을 띄우고, 예약은 whatsapp/schedule.json 에 저장한다.
// 이 컴퓨터(127.0.0.1)에서만 열리므로 비밀번호는 묻지 않는다.
//
//   node scripts/schedule-local.js          → http://127.0.0.1:8770/schedule/
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { cleanRow, validateRow } = require('../lib/schedule');

const ROOT = path.join(__dirname, '..');
const DATA = path.join(ROOT, 'whatsapp', 'schedule.json');
const PAGE = path.join(ROOT, 'schedule.html');
const PORT = Number(process.env.SCHEDULE_PORT || 8770);

function readAll() {
  if (!fs.existsSync(DATA)) return { nextId: 1, items: [] };
  return JSON.parse(fs.readFileSync(DATA, 'utf8'));
}
function writeAll(db) {
  const tmp = DATA + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DATA);
}

function send(res, code, body, type = 'application/json; charset=utf-8') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve) => {
    let s = '';
    req.on('data', (c) => { s += c; });
    req.on('end', () => { try { resolve(s ? JSON.parse(s) : {}); } catch { resolve(null); } });
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const p = url.pathname.replace(/\/+$/, '') || '/';

  if (req.method === 'GET' && (p === '/' || p === '/schedule' || p === '/schedule/index.html')) {
    return send(res, 200, fs.readFileSync(PAGE), 'text/html; charset=utf-8');
  }
  if (p === '/api/login' && req.method === 'POST') {
    return send(res, 200, { token: 'local' });
  }
  if (p === '/api/admin-schedule') {
    const db = readAll();
    if (req.method === 'GET') return send(res, 200, { schedule: db.items });
    if (req.method === 'POST') {
      const body = await readBody(req);
      if (!body) return send(res, 400, { error: 'bad json' });
      const row = cleanRow(body);
      const problem = validateRow(row, true);
      if (problem) return send(res, 400, { error: problem });
      const item = { status: 'confirmed', ...row, id: db.nextId++, created_at: new Date().toISOString() };
      db.items.push(item);
      writeAll(db);
      return send(res, 201, { item });
    }
  }
  const m = p.match(/^\/api\/admin-schedule\/(\d+)$/);
  if (m) {
    const id = Number(m[1]);
    const db = readAll();
    const i = db.items.findIndex((x) => x.id === id);
    if (i < 0) return send(res, 404, { error: 'not found' });
    if (req.method === 'PUT') {
      const body = await readBody(req);
      if (!body) return send(res, 400, { error: 'bad json' });
      const row = cleanRow(body);
      const problem = validateRow(row, false);
      if (problem) return send(res, 400, { error: problem });
      db.items[i] = { ...db.items[i], ...row };
      writeAll(db);
      return send(res, 200, { item: db.items[i] });
    }
    if (req.method === 'DELETE') {
      db.items.splice(i, 1);
      writeAll(db);
      res.writeHead(204);
      return res.end();
    }
  }
  send(res, 404, { error: 'not found' });
});

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') process.exit(0); // 이미 켜져 있으면 조용히 끝낸다
  throw e;
});
server.listen(PORT, '127.0.0.1', () => console.log(`http://127.0.0.1:${PORT}/schedule/`));
