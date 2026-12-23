// The rules of the room server, straight against its SQL.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { startRoomServer } from './helpers/room-server.mjs';

let server;
before(async () => { server = await startRoomServer(); });
after(() => server?.close());

const create = (color = 'w', minutes = 0, increment = 0) => server.rpc('create_room', { color, minutes, increment });
async function pair(...options) {
  const host = await create(...options);
  const guest = await server.rpc('join_room', { code: ` ${host.code.toLowerCase()} ` });
  const as = (seat) => (action, more = {}) => server.rpc('room', { id: seat.id, token: seat.token, action, game: 1, ...more });
  return { host, guest, h: as(host), g: as(guest) };
}
// lets time pass for a room
const wait = (id, seconds, column = 'turn_at') => server.db.query(`update private.rooms set ${column} = ${column} - $2 * interval '1 second' where id = $1`, [id, seconds]);

test('a room has two seats, opposite colours and no third player', async () => {
  const { host, guest, h } = await pair('b');
  assert.match(host.code, /^[A-HJKMNP-Z2-9]{6}$/);
  assert.equal(host.you, 'b');
  assert.equal(guest.you, 'w');
  assert.equal(guest.status, 'playing');
  assert.notEqual(host.token, guest.token);
  assert.deepEqual(await server.rpc('join_room', { code: host.code }), { error: 'full' });
  assert.deepEqual(await server.rpc('join_room', { code: 'ZZZZZZ' }), { error: 'not_found' });
  assert.ok(!JSON.stringify(await h(null)).includes(guest.token));
  assert.deepEqual(await create('x'), { error: 'bad_request' });
});

test('only a seat token gets in, and the table itself is closed', async () => {
  const { host } = await pair();
  const wrong = { id: host.id, token: '00000000-0000-4000-8000-000000000000' };
  assert.deepEqual(await server.rpc('room', { ...wrong, action: 'resign', game: 1 }), { error: 'gone' });
  assert.deepEqual(await server.rpc('room', { id: host.id, token: null }), { error: 'gone' });
  for (const sql of ['select * from private.rooms', "select private.finish(null, 'x', 'w')", 'delete from private.rooms']) {
    await assert.rejects(server.db.transaction(async (tx) => { await tx.exec('set local role anon'); await tx.query(sql); }), /permission denied/);
  }
});

test('takes moves in turn, once each', async () => {
  const { h, g } = await pair();
  assert.deepEqual((await g('move', { ply: 0, move: 'e7e5' })).moves, []);
  assert.deepEqual((await h('move', { ply: 0, move: 'e2e4' })).moves, ['e2e4']);
  assert.deepEqual((await h('move', { ply: 0, move: 'e2e4' })).moves, ['e2e4']); // sent again after a lost reply
  assert.deepEqual((await h('move', { ply: 1, move: 'd2d4' })).moves, ['e2e4']);
  assert.deepEqual((await g('move', { ply: 1, move: "x'; --" })).moves, ['e2e4']);
  assert.deepEqual((await g('move', { ply: 1, move: 'e7e5', game: 2 })).moves, ['e2e4']);
  assert.deepEqual((await g('move', { ply: 1, move: 'e7e5' })).moves, ['e2e4', 'e7e5']);
});

test('runs the clock from the third move, adds the increment and ends the game on time', async () => {
  const { host, h, g } = await pair('w', 3, 2);
  await h('move', { ply: 0, move: 'e2e4' });
  await wait(host.id, 50);
  let room = await g('move', { ply: 1, move: 'e7e5' });
  assert.deepEqual(room.left.b, 180000);
  assert.equal(room.running, 'w');
  await wait(host.id, 10);
  room = await h('move', { ply: 2, move: 'g1f3' });
  assert.ok(room.left.w > 171000 && room.left.w <= 172000, room.left.w);
  await wait(host.id, 181);
  room = await g('move', { ply: 3, move: 'b8c6' }); // too late
  assert.deepEqual([room.status, room.reason, room.winner, room.moves.length, room.left.b], ['over', 'time', 'w', 3, 0]);
});

test('ends by mate, resignation and agreement', async () => {
  let { h, g } = await pair();
  assert.deepEqual((({ status, reason, winner }) => [status, reason, winner])(await h('move', { ply: 0, move: 'e2e4', ended: 'mate' })), ['over', 'mate', 'w']);
  ({ h, g } = await pair());
  assert.equal((await g('resign')).reason, 'abort'); // nobody loses before the game has begun
  ({ h, g } = await pair());
  await h('move', { ply: 0, move: 'e2e4' });
  await g('move', { ply: 1, move: 'e7e5' });
  assert.equal((await g('draw')).draw, 'b');
  assert.equal((await h('move', { ply: 2, move: 'g1f3' })).draw, null);
  await g('draw');
  assert.equal((await h('decline')).draw, null);
  assert.equal((await h('draw')).draw, 'w');
  assert.equal((await h('draw')).status, 'playing'); // cannot accept one's own offer
  assert.equal((await g('draw')).reason, 'agreed');
  assert.equal((await g('resign')).reason, 'agreed');
});

test('rematches with colours swapped, until somebody leaves', async () => {
  const { host, h, g } = await pair('w', 5, 0);
  await h('resign');
  assert.equal((await h('rematch')).rematch, 'w');
  const next = await g('rematch');
  assert.deepEqual([next.game, next.you, next.status, next.moves], [2, 'w', 'playing', []]);
  assert.equal((await h(null)).you, 'b');
  assert.equal((await h('resign')).status, 'playing'); // about game 1
  const left = await h('leave');
  assert.ok(left.closed && left.status === 'over');
  assert.equal((await g('rematch', { game: 2 })).rematch, null);
  assert.ok(host.id);
});

test('lets a player claim the game when the other has been gone for two minutes', async () => {
  const { host, h, g } = await pair();
  await h('move', { ply: 0, move: 'e2e4' });
  await g('move', { ply: 1, move: 'e7e5' });
  assert.equal((await h('claim')).status, 'playing');
  await wait(host.id, 121, 'guest_seen');
  assert.ok((await h(null)).away >= 121);
  const room = await h('claim');
  assert.deepEqual([room.reason, room.winner], ['left', 'w']);
});

test('a waiting room goes away when its host leaves', async () => {
  const host = await create();
  assert.deepEqual(await server.rpc('room', { id: host.id, token: host.token, action: 'leave' }), { error: 'gone' });
  assert.deepEqual(await server.rpc('join_room', { code: host.code }), { error: 'not_found' });
});
