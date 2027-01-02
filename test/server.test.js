/**
 * @file Test point 2: the running server, with simulated clients really connected.
 */
import assert from 'node:assert/strict';
import { networkInterfaces } from 'node:os';
import { test } from 'node:test';

import { connect, start } from './support/client.js';

const PREPARATION = { turn: 0, phase: 'preparation', allPlay: false };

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
    winnerId: null,
    boardSize: 20,
    freeChoice: false,
    physicalDice: false,
    specialSpaces: [
      { type: 'advance-2', space: 4 },
      { type: 'all-play', space: 6 },
      { type: 'go-back-2', space: 8 },
      { type: 'advance-2', space: 12 },
      { type: 'all-play', space: 14 },
      { type: 'go-back-2', space: 17 },
    ],
    players: [{ id: 'p1', name: 'Ana' }, { id: 'p2', name: 'Beto' }],
    lastClaim: null,
    teams: [],
    absentPlayerIds: [],
    startObstacle: 'Para iniciar, é preciso ter pelo menos 4 Jogadores.',
    turn: null,
    lastResult: null,
    correction: null,
    resumeChoice: false,
    notice: null,
    expiresIn: null,
    me: null,
  });
});

test('only the Host chooses the size of the Board, and every screen receives it', async (t) => {
  const server = await start(t);
  const { body } = await server.act({ type: 'join', ...PREPARATION, name: 'Ana' });
  const clients = [await connect(t, server), await connect(t, server, body.token)];
  for (const client of clients) assert.equal((await client.next()).boardSize, 20);

  const choice = { type: 'choose-board-size', ...PREPARATION, size: 40 };
  const headers = { 'x-player-token': body.token };
  assert.equal((await server.act(choice, { headers })).status, 403);

  assert.equal((await server.actAsHost(choice)).status, 200);
  for (const client of clients) {
    const { boardSize, specialSpaces } = await client.next();
    assert.equal(boardSize, 40);
    assert.equal(specialSpaces.length, 12);
    assert.deepEqual(specialSpaces.at(-1), { type: 'go-back-2', space: 37 });
  }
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
    assert.deepEqual(Object.keys(team), ['id', 'name', 'color', 'icon', 'playerIds', 'position']);
  }
  await hostPhone.next();

  assert.equal((await server.actAsHost({ type: 'start-match', ...PREPARATION })).status, 200);
  const started = await sharedScreen.next();
  assert.equal(started.matchPhase, 'in-progress');
  assert.equal(started.startObstacle, null);
  assert.deepEqual(started.turn, {
    teamId: started.teams[0].id,
    performerId: started.teams[0].playerIds[0],
    category: null,
    card: null,
    cardSwapped: false,
    remaining: null,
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
      assert.match(asset, /^\/(?!\/)/);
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

/**
 * Starts a server with four Players, already in the first Turn, and everyone connected.
 *
 * @param {import('node:test').TestContext} t
 * @param {object} [options] - Passed on to `startServer`.
 */
async function startMatch(t, options) {
  const server = await start(t, options);
  const tokens = {};
  for (const [index, name] of ['Ana', 'Beto', 'Caio', 'Duda'].entries()) {
    const { body } = await server.act({ type: 'join', ...PREPARATION, name });
    tokens[`p${index + 1}`] = body.token;
  }
  await server.actAsHost({ type: 'draw-teams', ...PREPARATION });
  await server.actAsHost({ type: 'start-match', ...PREPARATION });

  const sharedScreen = await connect(t, server);
  const { turn } = await sharedScreen.next();
  const performer = await connect(t, server, tokens[turn.performerId]);
  await performer.next();
  const others = [await connect(t, server)];
  for (const [id, token] of Object.entries(tokens)) {
    if (id !== turn.performerId) others.push(await connect(t, server, token));
  }
  for (const other of others) await other.next();

  const headers = { 'x-player-token': tokens[turn.performerId] };
  return {
    server,
    sharedScreen,
    performer,
    others,
    tokens,
    /** Acts as the Performer of the first Turn, with a button drawn at this phase. */
    perform: (type, phase) =>
      server.act({ type, turn: 1, phase, allPlay: false }, { headers }),
  };
}

test('until the result is marked, the Card is sent to the Performer only', async (t) => {
  const match = await startMatch(t, { turnDurations: { standard: 30, hard: 30 } });
  const { server, sharedScreen, performer, others, perform } = match;
  const steps = [
    [() => perform('roll-category', 'awaiting-category-roll'), 'card-dealt'],
    [() => perform('start-time', 'card-dealt'), 'time-running'],
    // The time ends by itself.
    [() => null, 'awaiting-result'],
  ];

  let card;
  for (const [step, phase] of steps) {
    const answer = await step();
    const own = await performer.next();
    assert.equal(own.moment.phase, phase);
    assert.match(own.turn.card, /^secret-/);
    ({ card } = own.turn);

    // Whoever connects now, or tries to act, must not get it either.
    const intruder = await server.act({ type: 'roll-category', ...own.moment });
    const received = [answer, intruder, await (await connect(t, server, 'made-up')).next()];
    for (const client of [sharedScreen, ...others]) {
      const view = await client.next();
      assert.equal(view.moment.phase, phase);
      assert.deepEqual(view.turn.category, own.turn.category);
      received.push(view);
    }
    assert.doesNotMatch(JSON.stringify(received), /secret-/);
  }

  await perform('mark-wrong', 'awaiting-result');
  for (const client of [sharedScreen, performer, ...others]) {
    const { turn, lastResult } = await client.next();
    assert.equal(lastResult.card, card);
    assert.equal(lastResult.correct, false);
    assert.equal(turn.card, null);
  }
});

test('who is in no Team receives the time, the Category and the positions, never the Card', async (t) => {
  const { server, perform } = await startMatch(t);
  const late = { type: 'join', turn: 1, phase: 'awaiting-category-roll', allPlay: false };
  const { body } = await server.act({ ...late, name: 'Atrasada' });
  await perform('roll-category', 'awaiting-category-roll');
  await perform('start-time', 'card-dealt');

  const view = await (await connect(t, server, body.token)).next();
  assert.equal(view.me.name, 'Atrasada');
  assert.ok(view.turn.remaining > 0);
  assert.ok(view.turn.category.name);
  assert.deepEqual(view.teams.map(({ position }) => position), [0, 0]);
  assert.doesNotMatch(JSON.stringify(view), /secret-/);
});

test('a swapped Card and the new one reach the Performer only, who is told the swap is gone', async (t) => {
  const { sharedScreen, performer, others, perform } = await startMatch(t);
  await perform('roll-category', 'awaiting-category-roll');
  for (const client of [sharedScreen, performer, ...others]) {
    assert.equal((await client.next()).turn.cardSwapped, false);
  }

  const answer = await perform('swap-card', 'card-dealt');
  assert.equal(answer.status, 200);
  const own = (await performer.next()).turn;
  assert.match(own.card, /^secret-.*-2$/);
  assert.equal(own.cardSwapped, true);
  const received = [answer];
  for (const client of [sharedScreen, ...others]) received.push(await client.next());
  assert.doesNotMatch(JSON.stringify(received), /secret-/);

  assert.equal((await perform('swap-card', 'card-dealt')).status, 422);
  await perform('start-time', 'card-dealt');
  await perform('mark-correct', 'time-running');
  for (const client of [sharedScreen, ...others]) {
    await client.next();
    const view = await client.next();
    assert.equal(view.lastResult.card, own.card);
    assert.doesNotMatch(JSON.stringify(view), /secret-.*-1/);
  }
});

test('after the Host changes the Performer, only the new one receives the Card', async (t) => {
  const { server, sharedScreen, performer, others, tokens, perform } = await startMatch(t);
  await perform('roll-category', 'awaiting-category-roll');
  for (const client of [performer, ...others]) await client.next();
  const { moment, turn, teams } = await sharedScreen.next();
  const { playerIds } = teams.find(({ id }) => id === turn.teamId);
  const playerId = playerIds.find((id) => id !== turn.performerId);
  const swap = { type: 'swap-performer', ...moment, playerId };

  const headers = { 'x-player-token': tokens[playerId] };
  assert.equal((await server.act(swap, { headers })).status, 403);
  const received = [await server.actAsHost(swap)];
  assert.equal(received[0].status, 200);
  const views = [];
  for (const client of [sharedScreen, performer, ...others]) views.push(await client.next());
  for (const view of views) assert.equal(view.turn.performerId, playerId);
  const own = views.find(({ me }) => me?.id === playerId);
  assert.match(own.turn.card, /^secret-.*-2$/);
  received.push(...views.filter((view) => view !== own));
  assert.doesNotMatch(JSON.stringify(received), /secret-/);
});

test('every screen receives who is absent, and only the Host marks it or skips the Turn', async (t) => {
  const { server, sharedScreen, others, tokens } = await startMatch(t);
  const moment = { turn: 1, phase: 'awaiting-category-roll', allPlay: false };
  const headers = { 'x-player-token': tokens.p1 };
  for (const type of ['mark-absent', 'mark-present', 'skip-turn']) {
    assert.equal((await server.act({ type, ...moment, playerId: 'p2' }, { headers })).status, 403);
  }

  for (const [type, expected] of [['mark-absent', ['p2']], ['mark-present', []]]) {
    const answer = await server.actAsHost({ type, ...moment, playerId: 'p2' });
    assert.equal(answer.status, 200);
    for (const client of [sharedScreen, ...others]) {
      assert.deepEqual((await client.next()).absentPlayerIds, expected);
    }
  }
  assert.equal((await server.actAsHost({ type: 'skip-turn', ...moment })).status, 200);
  assert.equal((await sharedScreen.next()).moment.phase, 'turn-done');
});

test('the server decides the end of the time, and the screens receive what is left', async (t) => {
  const duration = 300;
  const match = await startMatch(t, { turnDurations: { standard: duration, hard: duration } });
  const { server, sharedScreen, perform } = match;
  await perform('roll-category', 'awaiting-category-roll');
  assert.equal((await sharedScreen.next()).turn.remaining, null);
  await perform('start-time', 'card-dealt');

  const { remaining } = (await sharedScreen.next()).turn;
  assert.ok(remaining > 0 && remaining <= duration);

  // Someone joining meanwhile neither restarts nor stops the time.
  await new Promise((resolve) => setTimeout(resolve, 20));
  const running = { turn: 1, phase: 'time-running', allPlay: false };
  await server.act({ type: 'join', ...running, name: 'Atrasada' });
  const later = (await sharedScreen.next()).turn.remaining;
  assert.ok(later < remaining);

  const timeUp = await sharedScreen.next();
  assert.equal(timeUp.moment.phase, 'awaiting-result');
  assert.equal(timeUp.turn.remaining, null);

  // The tap left the phone while the time was still running there.
  const late = await perform('mark-correct', 'time-running');
  assert.equal(late.status, 200);
  assert.equal((await sharedScreen.next()).lastResult.correct, true);
  const again = await perform('mark-correct', 'time-running');
  assert.equal(again.status, 409);
});

test('a phone cannot end the time, nor act for the Performer', async (t) => {
  const { server, perform } = await startMatch(t);
  await perform('roll-category', 'awaiting-category-roll');
  await perform('start-time', 'card-dealt');

  const running = { turn: 1, phase: 'time-running', allPlay: false };
  for (const type of ['end-time', 'mark-correct']) {
    const forged = { type, ...running, actor: { kind: 'clock' } };
    assert.equal((await server.act(forged)).status, 403);
    assert.equal((await server.actAsHost(forged)).status, 403);
  }
});

test('without a Deck, everything works until the category roll, which says why', async (t) => {
  const { perform } = await startMatch(t, { deck: null });
  const answer = await perform('roll-category', 'awaiting-category-roll');
  assert.equal(answer.status, 422);
  assert.match(answer.body.message, /Baralho/);
});

test('a Match is played to the end by phones, and every screen gets positions and winner', async (t) => {
  const { server, sharedScreen, others, tokens } = await startMatch(t);
  const act = (type, playerId, moment) =>
    server.act({ type, ...moment }, { headers: { 'x-player-token': tokens[playerId] } });

  let view = await (await connect(t, server)).next();
  while (view.matchPhase === 'in-progress') {
    const { teamId, performerId } = view.turn;
    const { allPlay } = view.moment;
    for (const type of ['roll-category', 'start-time', 'mark-correct']) {
      // Outside "Todos jogam" the Team sent makes no difference.
      const answer = await act(type, performerId, { ...view.moment, teamId });
      assert.equal(answer.status, 200);
      view = await sharedScreen.next();
    }
    assert.equal(view.moment.phase, 'awaiting-movement-roll');

    // Both of the Team tap at the same time; a single roll counts.
    const findTeam = () => view.teams.find(({ id }) => id === teamId);
    const { position, playerIds } = findTeam();
    const { moment } = view;
    const answers = await Promise.all(playerIds.map((id) => act('roll-movement', id, moment)));
    assert.deepEqual(answers.map(({ status }) => status).sort(), [200, 409]);
    view = await sharedScreen.next();
    const { movementRoll, effect } = view.lastResult;
    assert.ok(movementRoll >= 1 && movementRoll <= 6);
    const landing = Math.min(position + movementRoll, view.boardSize);
    const special = view.specialSpaces.find(({ space }) => space === landing) ?? null;
    assert.deepEqual(effect, allPlay && special?.type === 'all-play' ? null : special);
    assert.equal(view.moment.allPlay, effect?.type === 'all-play');
    const moves = { 'advance-2': 2, 'go-back-2': -2, 'all-play': 0 };
    assert.equal(findTeam().position, landing + (effect ? moves[effect.type] : 0));
  }

  assert.equal(view.matchPhase, 'finished');
  assert.equal(view.turn, null);
  assert.equal(view.teams.find(({ id }) => id === view.winnerId).position, view.boardSize);
  let onPhone;
  do onPhone = await others[1].next(); while (onPhone.matchPhase !== 'finished');
  assert.deepEqual({ ...onPhone, me: null }, view);

  // Only the Host begins the rematch, and it reaches the phones without joining again.
  assert.equal((await act('start-rematch', 'p1', view.moment)).status, 403);
  const rematch = { type: 'start-rematch', ...view.moment };
  assert.equal((await server.actAsHost(rematch)).status, 200);
  assert.equal((await server.actAsHost(rematch)).status, 409);
  const { me, ...prepared } = await others[1].next();
  assert.ok(me);
  assert.equal(prepared.matchPhase, 'preparation');
  assert.equal(prepared.startObstacle, null);
  assert.deepEqual(prepared.teams, view.teams.map((team) => ({ ...team, position: 0 })));
});

test('in "Todos jogam" the Card goes to its Performer only, and any Team may win it', async (t) => {
  const match = await startMatch(t, { turnDurations: { standard: 30, hard: 30 } });
  const { server, sharedScreen, tokens } = match;
  const act = (type, playerId, moment, fields) =>
    server.act({ type, ...moment, ...fields }, { headers: { 'x-player-token': tokens[playerId] } });

  // Every die falls on 6, which takes the first Team to the Space.
  t.mock.method(Math, 'random', () => 0.99);
  let view = await (await connect(t, server)).next();
  const firstPerformerId = view.turn.performerId;
  for (const type of ['roll-category', 'start-time', 'mark-correct', 'roll-movement']) {
    await act(type, firstPerformerId, view.moment);
    view = await sharedScreen.next();
  }
  assert.deepEqual(view.moment, { turn: 1, phase: 'awaiting-category-roll', allPlay: true });
  assert.deepEqual(view.lastResult.effect, { type: 'all-play', space: 6 });
  const { performerId, teamId } = view.turn;
  assert.notEqual(performerId, firstPerformerId);

  const other = view.teams.find(({ id }) => id !== teamId);
  for (const type of ['roll-category', 'start-time']) {
    await act(type, performerId, view.moment);
    view = await sharedScreen.next();
    for (const [id, token] of Object.entries(tokens)) {
      const { turn } = await (await connect(t, server, token)).next();
      if (id === performerId) assert.match(turn.card, /^secret-/);
      else assert.equal(turn.card, null);
    }
    assert.equal(view.turn.card, null);
  }

  // The time of the challenge ends by itself too.
  view = await sharedScreen.next();
  assert.deepEqual(view.moment, { turn: 1, phase: 'awaiting-result', allPlay: true });

  assert.equal((await act('mark-correct', performerId, view.moment)).status, 422);
  await act('mark-correct', performerId, view.moment, { teamId: other.id });
  view = await sharedScreen.next();
  assert.equal(view.lastResult.teamId, other.id);
  await act('roll-movement', other.playerIds[0], view.moment);
  view = await sharedScreen.next();
  assert.deepEqual(view.teams.map(({ position }) => position), [6, 6]);
  assert.equal(view.turn.teamId, other.id);
  assert.equal(view.moment.phase, 'turn-done');
});

test('the Host marks the result from the notebook only, and the late Performer is ignored', async (t) => {
  const { server, sharedScreen, tokens, perform } = await startMatch(t);
  await perform('roll-category', 'awaiting-category-roll');
  await perform('start-time', 'card-dealt');
  await sharedScreen.next();
  const { moment } = await sharedScreen.next();

  const mark = { type: 'host-mark-wrong', ...moment };
  for (const token of Object.values(tokens)) {
    const forged = { ...mark, actor: { kind: 'host' } };
    const answer = await server.act(forged, { headers: { 'x-player-token': token } });
    assert.equal(answer.status, 403);
  }
  const outside = { headers: { origin: 'http://example.com' } };
  assert.equal((await server.actAsHost(mark, outside)).status, 403);

  assert.equal((await server.actAsHost(mark)).status, 200);
  const marked = await sharedScreen.next();
  assert.equal(marked.moment.phase, 'turn-done');
  assert.equal(marked.lastResult.correct, false);
  assert.deepEqual(marked.correction, { allPlay: false });
  assert.equal((await perform('mark-correct', 'time-running')).status, 409);
});

test('the Host corrects the result from the notebook, and no phone can do it', async (t) => {
  const { server, sharedScreen, performer, tokens, perform } = await startMatch(t);
  await perform('roll-category', 'awaiting-category-roll');
  await perform('start-time', 'card-dealt');
  await perform('mark-correct', 'time-running');
  for (let view = 0; view < 2; view++) assert.equal((await sharedScreen.next()).correction, null);
  const marked = await sharedScreen.next();
  assert.deepEqual(marked.correction, { allPlay: false });

  const correction = { type: 'correct-result', ...marked.moment, correct: false };
  for (const token of Object.values(tokens)) {
    const forged = { ...correction, actor: { kind: 'host' } };
    const answer = await server.act(forged, { headers: { 'x-player-token': token } });
    assert.equal(answer.status, 403);
  }
  const outside = { headers: { origin: 'http://example.com' } };
  assert.equal((await server.actAsHost(correction, outside)).status, 403);

  assert.equal((await server.actAsHost(correction)).status, 200);
  const corrected = await sharedScreen.next();
  assert.equal(corrected.lastResult.correct, false);
  assert.equal(corrected.moment.phase, 'turn-done');
  let onPhone;
  do onPhone = await performer.next(); while (onPhone.lastResult?.correct !== false);
  assert.deepEqual({ ...onPhone, me: null }, corrected);

  // The same button tapped twice corrects once.
  assert.equal((await server.actAsHost(correction)).status, 409);
});

test('a phone that comes back is the same Player and receives what changed meanwhile', async (t) => {
  const { server, sharedScreen, performer, tokens, perform } = await startMatch(t);
  performer.close();
  // The answer to the tap may be lost, but the tap counts.
  await perform('roll-category', 'awaiting-category-roll');
  await perform('start-time', 'card-dealt');
  await server.act({ type: 'join', turn: 1, phase: 'time-running', allPlay: false, name: 'Eva' });
  let shown;
  do shown = await sharedScreen.next(); while (shown.players.length < 5);

  const { performerId } = shown.turn;
  const back = await (await connect(t, server, tokens[performerId])).next();
  assert.deepEqual(back.me, shown.players.find(({ id }) => id === performerId));
  assert.match(back.turn.card, /^secret-/);
  // The time went on without the phone.
  assert.ok(back.turn.remaining > 0 && back.turn.remaining <= shown.turn.remaining);
  const { card, remaining } = shown.turn;
  assert.deepEqual({ ...back, me: null, turn: { ...back.turn, card, remaining } }, shown);
});

test('actions repeated or late after coming back have no effect', async (t) => {
  const { server, performer, tokens, perform } = await startMatch(t);
  await perform('roll-category', 'awaiting-category-roll');
  const { turn } = await performer.next();
  performer.close();

  const token = tokens[turn.performerId];
  const back = await connect(t, server, token);
  const before = await back.next();

  // The same tap again, one from another Turn and one from before "Todos jogam" ended.
  assert.equal((await perform('roll-category', 'awaiting-category-roll')).status, 409);
  const headers = { 'x-player-token': token };
  for (const moment of [{ turn: 0 }, { allPlay: true }]) {
    const late = { type: 'start-time', ...before.moment, ...moment };
    assert.equal((await server.act(late, { headers })).status, 409);
  }
  // Nor does the phone join again.
  const again = { type: 'join', ...before.moment, name: 'Ana' };
  assert.equal((await server.act(again, { headers })).status, 403);

  assert.deepEqual(await (await connect(t, server, token)).next(), before);
});
