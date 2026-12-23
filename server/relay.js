// Brezhnevka multiplayer relay: rooms by code, up to 4 players, pure forwarding.
// Physics runs on clients; the relay only remembers where parked cars and fallen props ended up,
// so a player who joins later sees the same street. Contract: docs/multiplayer.md
'use strict';
const { WebSocketServer } = require('ws');

const MAX_PLAYERS = 4;
const MAX_BYTES = 2048;
const RATE = 60;             // messages per second per client
const EMPTY_TTL = 120000;    // an empty room lives this long, so a reload can rejoin
const CODE_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const NICKS = ['ezhik', 'los', 'filin', 'barsuk', 'lis', 'enot', 'zayats', 'bober'];
const COLORS = ['#e8503a', '#3a8ee8', '#46c46a', '#f0c030', '#b060e0', '#30c8c8', '#ff8ab0', '#e0e0e0'];
const FORWARD = new Set(['st', 'car', 'prop', 'ball', 'emo', 'ping', 'horn', 'hit', 'ev']);
const MAX_STORED = 400;

function createRelay({ port = 8980, host = '0.0.0.0', origins = null, rate = RATE, log = () => {} } = {}) {
  const rooms = new Map();
  let nextId = 1;
  const wss = new WebSocketServer({
    port, host, maxPayload: MAX_BYTES,
    verifyClient: (info) => !origins || origins.includes(info.origin || 'null')
  });

  const send = (ws, o) => { if (ws.readyState === 1) ws.send(JSON.stringify(o)); };
  const bcast = (room, o, except) => { for (const p of room.players.values()) if (p.id !== except) send(p.ws, o); };
  const pub = (p) => ({ id: p.id, nick: p.nick, color: p.color });
  function newCode() {
    for (;;) {
      let c = ''; for (let i = 0; i < 4; i++) c += CODE_ABC[Math.floor(Math.random() * CODE_ABC.length)];
      if (!rooms.has(c)) return c;
    }
  }
  function enter(room, me) {
    const used = new Set([...room.players.values()].map(p => p.nick));
    const nick = NICKS.find(n => !used.has(n)) || NICKS[me.id % NICKS.length];
    me.nick = nick; me.color = COLORS[NICKS.indexOf(nick) % COLORS.length];
    room.players.set(me.id, me); me.room = room;
    clearTimeout(room.emptyT);
    if (!room.host || !room.players.has(room.host)) room.host = me.id;
    send(me.ws, { t: 'joined', room: room.code, you: pub(me), host: room.host, players: [...room.players.values()].filter(p => p !== me).map(pub), cars: room.cars, props: room.props, spawn: room.spawn });
    bcast(room, { t: 'pj', p: pub(me) }, me.id);
  }
  function leave(me) {
    const room = me.room; if (!room) return;
    room.players.delete(me.id); me.room = null;
    bcast(room, { t: 'pl', id: me.id });
    if (room.host === me.id) {
      const next = room.players.keys().next();
      room.host = next.done ? null : next.value;
      if (room.host) bcast(room, { t: 'host', id: room.host });
    }
    if (!room.players.size) { room.emptyT = setTimeout(() => { if (!room.players.size) rooms.delete(room.code); }, EMPTY_TTL); room.emptyT.unref(); }
  }
  function remember(room, m) {
    if (m.t === 'car' && typeof m.id === 'string' && Array.isArray(m.p)) {
      if (room.cars[m.id] || Object.keys(room.cars).length < MAX_STORED) room.cars[m.id] = m.p;
    }
    if (m.t === 'prop' && Array.isArray(m.l)) {
      for (const e of m.l) if (Array.isArray(e) && typeof e[0] === 'string' && e[8] === 1) {
        if (room.props[e[0]] || Object.keys(room.props).length < MAX_STORED) room.props[e[0]] = e.slice(1, 8);
      }
    }
  }

  wss.on('connection', (ws) => {
    const me = { id: nextId++, ws, room: null, tokens: rate, last: Date.now() };
    ws.on('message', (data) => {
      const now = Date.now();
      me.tokens = Math.min(rate, me.tokens + (now - me.last) * rate / 1000); me.last = now;
      if (me.tokens < 1) return;
      me.tokens -= 1;
      let m; try { m = JSON.parse(data); } catch (e) { return; }
      if (!m || typeof m.t !== 'string') return;
      if (m.t === 'create') {
        if (me.room) leave(me);
        const room = { code: newCode(), players: new Map(), host: null, cars: {}, props: {}, spawn: Array.isArray(m.spawn) ? m.spawn.slice(0, 4).map(Number) : null };
        rooms.set(room.code, room); enter(room, me); log('create', room.code);
      } else if (m.t === 'join') {
        const room = rooms.get(String(m.room || '').toUpperCase());
        if (!room) return send(ws, { t: 'err', e: 'nope' });
        if (room.players.size >= MAX_PLAYERS && !room.players.has(me.id)) return send(ws, { t: 'err', e: 'full' });
        if (me.room) leave(me);
        enter(room, me);
      } else if (m.t === 'leave') {
        leave(me);
      } else if (FORWARD.has(m.t) && me.room) {
        m.f = me.id;
        remember(me.room, m);
        bcast(me.room, m, me.id);
      }
    });
    ws.on('close', () => leave(me));
    // oversized or broken frames end this socket only, never the process
    ws.on('error', () => ws.terminate());
  });

  const beat = setInterval(() => {
    for (const ws of wss.clients) {
      if (ws._dead) { ws.terminate(); continue; }
      ws._dead = true; ws.ping();
      ws.once('pong', () => { ws._dead = false; });
    }
  }, 20000);
  wss.on('close', () => clearInterval(beat));
  return { wss, rooms, close: () => new Promise(r => { clearInterval(beat); for (const c of wss.clients) c.terminate(); wss.close(r); }) };
}

module.exports = { createRelay, MAX_PLAYERS };

if (require.main === module) {
  const origins = (process.env.ORIGINS || 'https://games.batin.uz,http://localhost:8790,http://127.0.0.1:8790,null').split(',');
  createRelay({ port: +(process.env.PORT || 8980), origins, rate: +(process.env.RATE || RATE), log: (...a) => console.log(new Date().toISOString(), ...a) });
  console.log('brezhnevka relay on', process.env.PORT || 8980);
}
