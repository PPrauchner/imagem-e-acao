/**
 * @file Test point 2: the running server, with simulated clients really connected.
 */
import assert from 'node:assert/strict';
import { networkInterfaces } from 'node:os';
import { test } from 'node:test';

import { connect, start } from './support/client.js';

const PREPARATION = { turn: 0, phase: 'preparation' };

test('a phone joins with a name and appears on the shared screen and on other phones', async (t) => {
  const server = await start(t);
  const sharedScreen = await connect(t, server);
  const otherPhone = await connect(t, server);

  const first = await sharedScreen.next();
  assert.deepEqual(first.players, []);
  assert.deepEqual(first.moment, PREPARATION);
  await otherPhone.next();

  const answer = await server.act({ type: 'join', ...PREPARATION, name: 'Ana' });
  assert.equal(answer.status, 200);
  assert.ok(answer.body.token);

  const players = [{ id: 'p1', name: 'Ana' }];
  assert.deepEqual((await sharedScreen.next()).players, players);
  assert.deepEqual((await otherPhone.next()).players, players);
});

test('the token identifies the Player on their own phone and reaches nobody else', async (t) => {
  const server = await start(t);
  const { body } = await server.act({ type: 'join', ...PREPARATION, name: 'Ana' });

  const ownPhone = await connect(t, server, body.token);
  assert.deepEqual((await ownPhone.next()).me, { id: 'p1', name: 'Ana' });

  for (const token of [undefined, 'made-up']) {
    const view = await (await connect(t, server, token)).next();
    assert.equal(view.me, null);
    assert.equal(JSON.stringify(view).includes(body.token), false);
  }
});

test('each connection first receives the complete state', async (t) => {
  const server = await start(t);
  for (const name of ['Ana', 'Beto']) await server.act({ type: 'join', ...PREPARATION, name });

  const late = await (await connect(t, server)).next();
  assert.deepEqual(late, {
    moment: PREPARATION,
    matchPhase: 'preparation',
    players: [{ id: 'p1', name: 'Ana' }, { id: 'p2', name: 'Beto' }],
    teams: [],
    startObstacle: 'Para iniciar, é preciso ter pelo menos 4 Jogadores.',
    turn: null,
    me: null,
  });
});

test('the server ignores a late action and refuses a broken one', async (t) => {
  const server = await start(t);

  const late = await server.act({ type: 'join', turn: 3, phase: 'time-running', name: 'Ana' });
  assert.deepEqual([late.status, late.body.reason], [409, 'stale']);

  const unnamed = await server.act({ type: 'join', ...PREPARATION, name: ' ' });
  assert.equal(unnamed.status, 422);
  assert.ok(unnamed.body.message);

  for (const body of ['{', 'null', '[]', '1', `"${'x'.repeat(20_000)}"`]) {
    assert.equal((await server.act(body)).status, 400);
  }
  assert.deepEqual((await (await connect(t, server)).next()).players, []);
});

test('a phone cannot pass itself off as the Host or as another Player', async (t) => {
  const server = await start(t);
  const { body } = await server.act({ type: 'join', ...PREPARATION, name: 'Ana' });

  const again = await server.act(
    { type: 'join', ...PREPARATION, name: 'Eva', actor: { kind: 'guest' }, token: 'chosen' },
    { headers: { 'x-player-token': body.token } },
  );
  assert.equal(again.status, 403);
});

test('the Host, who also plays, draws and starts, and every screen shows whose turn it is', async (t) => {
  const server = await start(t);
  const tokens = [];
  for (const name of ['Anfitriã', 'Beto', 'Caio', 'Duda']) {
    tokens.push((await server.act({ type: 'join', ...PREPARATION, name })).body.token);
  }
  const sharedScreen = await connect(t, server);
  const hostPhone = await connect(t, server, tokens[0]);
  assert.match((await sharedScreen.next()).startObstacle, /Sorteie/);
  await hostPhone.next();

  assert.equal((await server.actAsHost({ type: 'draw-teams', ...PREPARATION })).status, 200);
  const drawn = await sharedScreen.next();
  assert.equal(drawn.startObstacle, null);
  assert.equal(drawn.turn, null);
  for (const team of drawn.teams) {
    assert.deepEqual(Object.keys(team), ['id', 'name', 'color', 'playerIds']);
  }
  await hostPhone.next();

  assert.equal((await server.actAsHost({ type: 'start-match', ...PREPARATION })).status, 200);
  const started = await sharedScreen.next();
  assert.equal(started.matchPhase, 'in-progress');
  assert.equal(started.startObstacle, null);
  assert.deepEqual(started.turn, {
    teamId: started.teams[0].id,
    performerId: started.teams[0].playerIds[0],
  });
  assert.deepEqual(await hostPhone.next(), { ...started, me: { id: 'p1', name: 'Anfitriã' } });
});

test('Host actions are only accepted from the notebook and from its own page', async (t) => {
  const server = await start(t);
  // An unknown action: 422 means it got through to the Game, 403 that it did not.
  const action = { type: 'made-up', ...PREPARATION };
  assert.equal((await server.actAsHost(action)).status, 422);

  for (const headers of [
    {},
    { origin: 'null' },
    { origin: 'http://example.com' },
    { origin: `http://localhost:${server.port + 1}` },
    { origin: 'http://example.com', host: 'example.com' },
  ]) {
    assert.equal((await server.actAsHost(action, { headers })).status, 403);
  }
});

const lanAddress = Object.values(networkInterfaces())
  .flat()
  .find(({ family, internal }) => family === 'IPv4' && !internal)?.address;

test('Host actions are refused from the local network', { skip: !lanAddress }, async (t) => {
  const server = await start(t);
  const base = `http://${lanAddress}:${server.port}`;

  for (const origin of [server.origin, base]) {
    const answer = await server.actAsHost({ type: 'made-up' }, { base, headers: { origin } });
    assert.equal(answer.status, 403);
  }
});

test('the pages are served and load nothing from the internet', async (t) => {
  const { origin } = await start(t);

  for (const path of ['/', '/tela']) {
    const page = await fetch(origin + path);
    assert.equal(page.status, 200);
    assert.match(page.headers.get('content-type'), /text\/html/);
    // The browser itself blocks whatever is not in the game's own address.
    assert.match(page.headers.get('content-security-policy'), /default-src 'self'/);

    const assets = [...(await page.text()).matchAll(/(?:src|href)="([^"]+)"/g)];
    assert.ok(assets.length > 0);
    for (const [, asset] of assets) {
      assert.match(asset, /^\/\w/);
      assert.equal((await fetch(origin + asset)).status, 200, asset);
    }
  }
});

test('files outside the public folder are not served', async (t) => {
  const { origin } = await start(t);
  for (const path of ['/../package.json', '/%2e%2e/package.json', '/..%5cpackage.json', '/player']) {
    assert.equal((await fetch(origin + path)).status, 404, path);
  }
});
