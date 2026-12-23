'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const WebSocket = require('ws');
const { createRelay } = require('../relay.js');

const PORT = 18980;
let relay;
before(() => { relay = createRelay({ port: PORT, host: '127.0.0.1', origins: ['http://ok.test'] }); });
after(() => relay.close());

function client(origin = 'http://ok.test') {
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}`, { origin });
  const inbox = [], waiters = [];
  ws.on('message', (d) => { const m = JSON.parse(d); const w = waiters.findIndex(x => x.f(m)); if (w >= 0) waiters.splice(w, 1)[0].r(m); else inbox.push(m); });
  const next = (f = () => true, ms = 1000) => new Promise((r, j) => {
    const i = inbox.findIndex(f); if (i >= 0) return r(inbox.splice(i, 1)[0]);
    const w = { f, r }; waiters.push(w);
    setTimeout(() => { const k = waiters.indexOf(w); if (k >= 0) { waiters.splice(k, 1); j(new Error('timeout')); } }, ms);
  });
  const open = new Promise((r, j) => { ws.on('open', r); ws.on('error', j); ws.on('unexpected-response', () => j(new Error('rejected'))); });
  return { ws, open, next, inbox, send: (o) => ws.send(JSON.stringify(o)) };
}

test('room by code: up to 4 players, fifth refused, unique nicks', async () => {
  const a = client(); await a.open; a.send({ t: 'create', spawn: [1, 0, 2, 0] });
  const j = await a.next(m => m.t === 'joined');
  assert.match(j.room, /^[A-Z2-9]{4}$/);
  assert.deepStrictEqual(j.spawn, [1, 0, 2, 0]);
  const others = [];
  for (let i = 0; i < 3; i++) { const c = client(); await c.open; c.send({ t: 'join', room: j.room.toLowerCase() }); others.push([c, await c.next(m => m.t === 'joined')]); }
  const nicks = new Set([j.you.nick, ...others.map(([, m]) => m.you.nick)]);
  assert.strictEqual(nicks.size, 4);
  assert.strictEqual(others[2][1].players.length, 3);
  const e = client(); await e.open; e.send({ t: 'join', room: j.room });
  assert.deepStrictEqual(await e.next(m => m.t === 'err'), { t: 'err', e: 'full' });
  for (const c of [a, e, ...others.map(([c]) => c)]) c.ws.close();
});

test('forwarding stays inside the room and the sender gets nothing back', async () => {
  const a = client(), b = client(), x = client();
  await Promise.all([a.open, b.open, x.open]);
  a.send({ t: 'create' }); const r1 = await a.next(m => m.t === 'joined');
  x.send({ t: 'create' }); await x.next(m => m.t === 'joined');
  b.send({ t: 'join', room: r1.room }); await b.next(m => m.t === 'joined');
  await a.next(m => m.t === 'pj');
  a.send({ t: 'st', p: [1, 2, 3] });
  const got = await b.next(m => m.t === 'st');
  assert.deepStrictEqual(got.p, [1, 2, 3]);
  assert.strictEqual(got.f, r1.you.id);
  await new Promise(r => setTimeout(r, 100));
  assert.ok(!x.inbox.some(m => m.t === 'st'));
  assert.ok(!a.inbox.some(m => m.t === 'st'));
  for (const c of [a, b, x]) c.ws.close();
});

test('parked cars and fallen props are remembered for late joiners', async () => {
  const a = client(); await a.open; a.send({ t: 'create' });
  const j = await a.next(m => m.t === 'joined');
  a.send({ t: 'car', id: '0,0:c1', p: [1, 0.6, 2, 0, 0, 0, 1] });
  a.send({ t: 'prop', l: [['0,0:p3', 5, 0.3, 6, 0, 0, 0, 1, 1], ['0,0:p4', 1, 1, 1, 0, 0, 0, 1, 0]] });
  await new Promise(r => setTimeout(r, 50));
  const b = client(); await b.open; b.send({ t: 'join', room: j.room });
  const jb = await b.next(m => m.t === 'joined');
  assert.deepStrictEqual(jb.cars['0,0:c1'], [1, 0.6, 2, 0, 0, 0, 1]);
  assert.deepStrictEqual(jb.props['0,0:p3'], [5, 0.3, 6, 0, 0, 0, 1]);
  assert.ok(!('0,0:p4' in jb.props));
  a.ws.close(); b.ws.close();
});

test('host passes on when the host leaves', async () => {
  const a = client(), b = client(); await Promise.all([a.open, b.open]);
  a.send({ t: 'create' }); const j = await a.next(m => m.t === 'joined');
  b.send({ t: 'join', room: j.room }); const jb = await b.next(m => m.t === 'joined');
  a.ws.close();
  assert.strictEqual((await b.next(m => m.t === 'host')).id, jb.you.id);
  b.ws.close();
});

test('flooding is cut at the rate limit, unknown types are dropped', async () => {
  const a = client(), b = client(); await Promise.all([a.open, b.open]);
  a.send({ t: 'create' }); const j = await a.next(m => m.t === 'joined');
  b.send({ t: 'join', room: j.room }); await b.next(m => m.t === 'joined');
  await new Promise(r => setTimeout(r, 1100));
  for (let i = 0; i < 100; i++) a.send({ t: 'st', i });
  a.send({ t: 'chat', text: 'x' });
  await new Promise(r => setTimeout(r, 200));
  const st = b.inbox.filter(m => m.t === 'st').length;
  assert.ok(st >= 55 && st <= 62, 'got ' + st);
  assert.ok(!b.inbox.some(m => m.t === 'chat'));
  a.ws.close(); b.ws.close();
});

test('shared events go to the others with the sender id', async () => {
  const a = client(), b = client(); await Promise.all([a.open, b.open]);
  a.send({ t: 'create' }); const j = await a.next(m => m.t === 'joined');
  b.send({ t: 'join', room: j.room }); await b.next(m => m.t === 'joined');
  a.send({ t: 'ev', l: [['a', 'egg', 0, 2]] });
  const e = await b.next(m => m.t === 'ev');
  assert.deepEqual(e.l, [['a', 'egg', 0, 2]]); assert.equal(e.f, j.you.id);
  a.ws.close(); b.ws.close();
});

test('foreign origin and oversized messages are refused', async () => {
  const bad = client('https://evil.test');
  await assert.rejects(bad.open);
  const a = client(); await a.open;
  const closed = new Promise(r => a.ws.on('close', r));
  a.ws.send('x'.repeat(5000));
  await closed;
});
