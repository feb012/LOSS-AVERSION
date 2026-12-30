const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { randomInt, randomUUID, createHmac } = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const SECRET = process.env.SECRET;
if (!SECRET) throw new Error('Set SECRET first');
const sign = t => createHmac('sha256', SECRET).update(t).digest('hex');

const db = new DatabaseSync(process.env.DB_FILE || path.join(__dirname, 'scores.db'));
db.exec(`CREATE TABLE IF NOT EXISTS players (
  sub TEXT PRIMARY KEY, session TEXT, name TEXT, cls TEXT,
  set_no INTEGER NOT NULL DEFAULT 0, points INTEGER NOT NULL DEFAULT 100,
  rolls INTEGER NOT NULL DEFAULT 0)`);

const WINS = [5, 10, 15, 20, 25];

// A link made by the Google Form script looks like ?t=id.signature
const linkUser = token => {
  const [id, sig] = String(token).split('.');
  return id && sig === sign(id) ? id : null;
};

const state = session => db.prepare('SELECT name, cls, set_no, points, rolls FROM players WHERE session = ?').get(String(session));

async function api(url, body) {
  if (url === '/api/login') {
    const sub = linkUser(body.token);
    if (!sub) return null;
    const session = randomUUID();
    db.prepare('INSERT INTO players (sub, session) VALUES (?, ?) ON CONFLICT(sub) DO UPDATE SET session = excluded.session').run(sub, session);
    return { session, ...state(session) };
  }
  const s = String(body.session);
  const game = state(s);
  if (!game) return null;
  if (url === '/api/start') {
    const name = String(body.name || '').trim().slice(0, 16);
    const cls = String(body.cls || '').trim().slice(0, 10);
    if (!name || !cls) return null;
    if (!game.name) db.prepare('UPDATE players SET name = ?, cls = ? WHERE session = ?').run(name, cls, s);
    return state(s);
  }
  if (url === '/api/play' && game.name && game.set_no < 5 && body.set === game.set_no && ['roll', 'pass'].includes(body.choice)) {
    const die = body.choice === 'roll' ? randomInt(1, 7) : null;
    const change = die === null ? 0 : die % 2 === 0 ? WINS[game.set_no] : -10;
    db.prepare('UPDATE players SET set_no = set_no + 1, points = points + ?, rolls = rolls + ? WHERE session = ?').run(change, die === null ? 0 : 1, s);
    return { die, ...state(s) };
  }
  return null;
}

const top = () => db.prepare('SELECT name, cls, points AS score FROM players WHERE set_no = 5 ORDER BY points DESC, rowid LIMIT 20').all();
const page = path.join(__dirname, 'public', 'index.html');
const send = (res, status, data, type = 'application/json') => {
  res.writeHead(status, { 'Content-Type': type });
  res.end(type === 'application/json' ? JSON.stringify(data) : data);
};

http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (req.method === 'GET' && url === '/') return send(res, 200, fs.readFileSync(page), 'text/html; charset=utf-8');
  if (req.method === 'GET' && url === '/api/scores') return send(res, 200, top());
  if (req.method !== 'POST') return send(res, 404, { error: 'Not found' });
  let raw = '';
  req.on('data', c => { raw += c; if (raw.length > 5000) req.destroy(); });
  req.on('end', async () => {
    try {
      const out = await api(url, JSON.parse(raw || '{}'));
      send(res, out ? 200 : 400, out || { error: 'Invalid request' });
    } catch {
      send(res, 400, { error: 'Invalid request' });
    }
  });
}).listen(process.env.PORT || 3000, () => console.log('100 Points is running'));
