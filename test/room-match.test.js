/**
 * @file The complete Match in a Room: the running Worker, with simulated clients really
 * connected. Each test uses a Room of its own.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';

import { connect, startRooms } from './support/rooms.js';

const PREPARATION = { turn: 0, phase: 'preparation', allPlay: false };

let rooms;

before(async () => {
  rooms = await startRooms();
});

after(() => rooms?.close());

/** Above the time the local runtime waits before hibernating an idle Room. */
const TURN_LONGER_THAN_IDLE = 15_000;

/** Waits for the first view that satisfies the condition. */
async function nextWhere(client, condition) {
  let view;
  do view = await client.next(); while (!condition(view));
  return view;
}

/** What a page opened now receives first. */
async function viewOf(t, code, token) {
  const page = connect(t, rooms, code, token);
  const view = await page.next();
  page.close();
  return view;
}

/**
 * A new Room with four Players in it, still in the preparation.
 *
 * @param {number} [turnDuration] - In milliseconds; without it, the real ones.
 */
async function gatherPlayers(turnDuration) {
  const { code, hostKey } = await rooms.createRoom();
  if (turnDuration) await rooms.setTurnDuration(code, turnDuration);
  const tokens = {};
  for (const [index, name] of ['Ana', 'Beto', 'Caio', 'Duda'].entries()) {
    const { body } = await rooms.act(code, { type: 'join', ...PREPARATION, name });
    tokens[`p${index + 1}`] = body.token;
  }
  return {
    code,
    hostKey,
    tokens,
    /** Acts as a Player, with a button drawn at this moment. */
    act: (playerId, type, moment, fields) =>
      rooms.act(code, { type, ...moment, ...fields }, tokens[playerId]),
    /** Acts as the Host, with a button drawn at this moment. */
    host: (type, moment, fields) =>
      rooms.actAsHost(code, { type, ...moment, ...fields }, hostKey),
  };
}

/** The same Room, already in the first Turn, with everyone connected. */
async function startMatch(t, { turnDuration, physicalDice = false } = {}) {
  const room = await gatherPlayers(turnDuration);
  const { code, tokens, act, host } = room;
  await host('set-physical-dice', PREPARATION, { enabled: physicalDice });
  await host('draw-teams', PREPARATION);
  assert.equal((await host('start-match', PREPARATION)).status, 200);

  const sharedScreen = connect(t, rooms, code);
  const first = await sharedScreen.next();
  const { performerId } = first.turn;
  const performer = connect(t, rooms, code, tokens[performerId]);
  const others = Object.entries(tokens)
    .filter(([id]) => id !== performerId)
    .map(([, token]) => connect(t, rooms, code, token));
  for (const client of [performer, ...others]) await client.next();
  return {
    ...room,
    first,
    sharedScreen,
    performer,
    others,
    /** Acts as the Performer of the first Turn, with a button drawn at this phase. */
    perform: (type, phase, fields) =>
      act(performerId, type, { turn: 1, phase, allPlay: false }, fields),
  };
}

describe('the Match in a Room', { concurrency: true, timeout: 60_000 }, () => {
  test('until the result is marked, the Card is sent to the Performer only', async (t) => {
    const match = await startMatch(t, { turnDuration: 500 });
    const { code, sharedScreen, performer, others, perform } = match;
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
      const intruder = await rooms.act(code, { type: 'roll-category', ...own.moment });
      const received = [answer, intruder, await viewOf(t, code, 'made-up')];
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

  test('"Continuar" means nothing in a Room, which never stops', async (t) => {
    const { code, performer, perform, host } = await startMatch(t);
    await perform('roll-category', 'awaiting-category-roll');
    await perform('start-time', 'card-dealt');
    const running = { turn: 1, phase: 'time-running', allPlay: false };
    await nextWhere(performer, ({ moment }) => moment.phase === 'time-running');

    // It would deal the same Card again, with the full time.
    assert.equal((await host('resume-match', running)).status, 409);
    assert.deepEqual((await viewOf(t, code)).moment, running);
  });

  test('the time ends on schedule with everyone disconnected and the Room asleep', async (t) => {
    const match = await startMatch(t, { turnDuration: TURN_LONGER_THAN_IDLE });
    const { code, tokens, first, sharedScreen, performer, others, perform } = match;
    await perform('roll-category', 'awaiting-category-roll');
    await perform('start-time', 'card-dealt');
    const { turn } = await nextWhere(sharedScreen, ({ moment }) => moment.phase === 'time-running');
    for (const client of [sharedScreen, performer, ...others]) client.close();
    const starts = await rooms.countStarts(code);

    await sleep(turn.remaining + 1_000);
    // Woken by the alarm, before anyone came back.
    assert.equal(await rooms.countStarts(code), starts + 1);
    const back = await viewOf(t, code, tokens[first.turn.performerId]);
    assert.equal(back.moment.phase, 'awaiting-result');
    assert.equal(back.turn.remaining, null);
    assert.match(back.turn.card, /^secret-/);
    assert.equal((await viewOf(t, code)).turn.card, null);
    assert.equal((await perform('mark-correct', 'awaiting-result')).status, 200);
  });

  test('the screens receive the time left, and a tap made at the last instant counts', async (t) => {
    const duration = 1_500;
    const { code, sharedScreen, perform } = await startMatch(t, { turnDuration: duration });
    await perform('roll-category', 'awaiting-category-roll');
    assert.equal((await sharedScreen.next()).turn.remaining, null);
    await perform('start-time', 'card-dealt');
    const { remaining } = (await sharedScreen.next()).turn;
    const startedAt = Date.now();
    assert.ok(remaining > 0 && remaining <= duration);

    // Someone joining meanwhile neither restarts nor stops the time.
    await sleep(50);
    const running = { turn: 1, phase: 'time-running', allPlay: false };
    await rooms.act(code, { type: 'join', ...running, name: 'Atrasada' });
    assert.ok((await sharedScreen.next()).turn.remaining < remaining);

    const timeUp = await sharedScreen.next();
    const took = Date.now() - startedAt;
    assert.ok(took > remaining - 200 && took < remaining + 1_000, `${took} ms`);
    assert.equal(timeUp.moment.phase, 'awaiting-result');
    assert.equal(timeUp.turn.remaining, null);

    // The tap left the phone while the time was still running there.
    assert.equal((await perform('mark-correct', 'time-running')).status, 200);
    assert.equal((await sharedScreen.next()).lastResult.correct, true);
    assert.equal((await perform('mark-correct', 'time-running')).status, 409);
  });

  test('the time of a Turn that is already over does not end the next one', async (t) => {
    const { sharedScreen, perform, act, host } = await startMatch(t, { turnDuration: 1_500 });
    await perform('roll-category', 'awaiting-category-roll');
    await perform('start-time', 'card-dealt');
    await sleep(700);
    await host('host-mark-wrong', { turn: 1, phase: 'time-running', allPlay: false });
    let view = await nextWhere(sharedScreen, ({ moment }) => moment.phase === 'turn-done');
    const { performerId } = view.turn;
    for (const type of ['roll-category', 'start-time']) {
      assert.equal((await act(performerId, type, view.moment)).status, 200);
      view = await sharedScreen.next();
    }
    const startedAt = Date.now();
    const { remaining } = view.turn;
    view = await sharedScreen.next();
    assert.equal(view.moment.phase, 'awaiting-result');
    assert.ok(Date.now() - startedAt > remaining - 200);
  });

  test('neither a phone nor the Host can end the time or act for the Performer', async (t) => {
    const { code, hostKey, perform } = await startMatch(t);
    await perform('roll-category', 'awaiting-category-roll');
    await perform('start-time', 'card-dealt');
    const running = { turn: 1, phase: 'time-running', allPlay: false };
    for (const type of ['end-time', 'mark-correct']) {
      const forged = { type, ...running, actor: { kind: 'clock' } };
      assert.equal((await rooms.act(code, forged)).status, 403);
      assert.equal((await rooms.actAsHost(code, forged, hostKey)).status, 403);
    }
  });

  test('who is in no Team receives the time, the Category and the positions, never the Card', async (t) => {
    const { code, perform } = await startMatch(t);
    const late = { type: 'join', turn: 1, phase: 'awaiting-category-roll', allPlay: false };
    const { body } = await rooms.act(code, { ...late, name: 'Atrasada' });
    await perform('roll-category', 'awaiting-category-roll');
    await perform('start-time', 'card-dealt');

    const view = await viewOf(t, code, body.token);
    assert.equal(view.me.name, 'Atrasada');
    assert.ok(view.turn.remaining > 0);
    assert.ok(view.turn.category.name);
    assert.deepEqual(view.teams.map(({ position }) => position), [0, 0]);
    assert.doesNotMatch(JSON.stringify(view), /secret-/);
  });

  test('a swapped Card and the new one reach the Performer only', async (t) => {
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
    const { sharedScreen, performer, others, perform, act, host } = await startMatch(t);
    await perform('roll-category', 'awaiting-category-roll');
    for (const client of [performer, ...others]) await client.next();
    const { moment, turn, teams } = await sharedScreen.next();
    const { playerIds } = teams.find(({ id }) => id === turn.teamId);
    const playerId = playerIds.find((id) => id !== turn.performerId);

    assert.equal((await act(playerId, 'swap-performer', moment, { playerId })).status, 403);
    const received = [await host('swap-performer', moment, { playerId })];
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
    const { sharedScreen, others, act, host } = await startMatch(t);
    const moment = { turn: 1, phase: 'awaiting-category-roll', allPlay: false };
    for (const type of ['mark-absent', 'mark-present', 'skip-turn']) {
      assert.equal((await act('p1', type, moment, { playerId: 'p2' })).status, 403);
    }

    for (const [type, expected] of [['mark-absent', ['p2']], ['mark-present', []]]) {
      assert.equal((await host(type, moment, { playerId: 'p2' })).status, 200);
      for (const client of [sharedScreen, ...others]) {
        assert.deepEqual((await client.next()).absentPlayerIds, expected);
      }
    }
    assert.equal((await host('skip-turn', moment)).status, 200);
    assert.equal((await sharedScreen.next()).moment.phase, 'turn-done');
  });

  test('only the key of this Room marks and corrects the result, and the late Performer is ignored', async (t) => {
    const { code, tokens, sharedScreen, perform, host } = await startMatch(t);
    const other = await rooms.createRoom();
    const refuseEveryoneElse = async (action) => {
      for (const token of Object.values(tokens)) {
        const forged = { ...action, actor: { kind: 'host' } };
        assert.equal((await rooms.act(code, forged, token)).status, 403);
      }
      for (const key of [undefined, other.hostKey]) {
        assert.equal((await rooms.actAsHost(code, action, key)).status, 403);
      }
    };
    await perform('roll-category', 'awaiting-category-roll');
    await perform('start-time', 'card-dealt');
    const { moment } = await nextWhere(sharedScreen, (view) => view.moment.phase === 'time-running');

    await refuseEveryoneElse({ type: 'host-mark-wrong', ...moment });
    assert.equal((await host('host-mark-wrong', moment)).status, 200);
    const marked = await sharedScreen.next();
    assert.equal(marked.moment.phase, 'turn-done');
    assert.equal(marked.lastResult.correct, false);
    assert.deepEqual(marked.correction, { allPlay: false });
    assert.equal((await perform('mark-correct', 'time-running')).status, 409);

    await refuseEveryoneElse({ type: 'correct-result', ...marked.moment, correct: true });
    assert.equal((await host('correct-result', marked.moment, { correct: true })).status, 200);
    const corrected = await sharedScreen.next();
    assert.equal(corrected.lastResult.correct, true);
    assert.equal(corrected.moment.phase, 'awaiting-movement-roll');
    // The same button tapped twice corrects once.
    assert.equal((await host('correct-result', marked.moment, { correct: true })).status, 409);
  });

  test('the notebook and the phone of the Host control together, and no view has the key', async (t) => {
    const { code, hostKey, tokens, sharedScreen, perform } = await startMatch(t);
    // The phone is also a Player's, and opened the shared screen in another device.
    const phone = connect(t, rooms, code, tokens.p1);
    const otherScreen = connect(t, rooms, code);
    const screens = [sharedScreen, otherScreen, phone];
    await otherScreen.next();
    assert.equal((await phone.next()).me.id, 'p1');
    const nextOnAll = async () => {
      const views = await Promise.all(screens.map((screen) => screen.next()));
      for (const view of views) assert.equal(JSON.stringify(view).includes(hostKey), false);
      return views;
    };
    const tap = (type, { moment }) => rooms.actAsHost(code, { type, ...moment }, hostKey);

    await perform('roll-category', 'awaiting-category-roll');
    const [onNotebook, onOther, onPhone] = await nextOnAll();
    // Every device taps the same button: the first one counts.
    assert.equal((await tap('skip-turn', onOther)).status, 200);
    const late = await tap('skip-turn', onNotebook);
    assert.deepEqual([late.status, late.body.reason], [409, 'stale']);
    assert.equal((await tap('skip-turn', onPhone)).status, 409);

    // And whoever was late still controls, from the new view.
    const [skipped] = await nextOnAll();
    assert.equal(skipped.moment.phase, 'turn-done');
    assert.equal((await tap('end-match', skipped)).status, 200);
    assert.equal((await nextOnAll())[1].matchPhase, 'finished');
  });

  test('a phone that comes back is the same Player, and its repeated or late taps have no effect', async (t) => {
    const { code, tokens, first, sharedScreen, performer, perform, act } = await startMatch(t);
    const { performerId } = first.turn;
    performer.close();
    // The answer to the tap may be lost, but the tap counts.
    await perform('roll-category', 'awaiting-category-roll');
    await perform('start-time', 'card-dealt');
    const shown = await nextWhere(sharedScreen, ({ moment }) => moment.phase === 'time-running');

    const back = await viewOf(t, code, tokens[performerId]);
    assert.equal(back.me.id, performerId);
    assert.match(back.turn.card, /^secret-/);
    // The time went on without the phone.
    assert.ok(back.turn.remaining > 0 && back.turn.remaining <= shown.turn.remaining);

    assert.equal((await perform('roll-category', 'awaiting-category-roll')).status, 409);
    for (const moment of [{ turn: 0 }, { allPlay: true }]) {
      const answer = await act(performerId, 'mark-correct', { ...back.moment, ...moment });
      assert.equal(answer.status, 409);
    }
    assert.equal((await act(performerId, 'join', back.moment, { name: 'Ana' })).status, 403);
    assert.deepEqual((await viewOf(t, code)).moment, back.moment);
  });

  test('Matches are played to the end, one after the other by the rematch, without joining again', async (t) => {
    const { code, tokens, sharedScreen, others, act, host } = await startMatch(t);
    let view = await viewOf(t, code);
    for (let match = 1; match <= 2; match++) {
      while (view.matchPhase === 'in-progress') {
        const { teamId, performerId } = view.turn;
        const { allPlay } = view.moment;
        for (const type of ['roll-category', 'start-time', 'mark-correct']) {
          // Outside "Todos jogam" the Team sent makes no difference.
          assert.equal((await act(performerId, type, view.moment, { teamId })).status, 200);
          view = await sharedScreen.next();
        }

        // Both of the Team tap at the same time; a single roll counts.
        const findTeam = () => view.teams.find(({ id }) => id === teamId);
        const { position, playerIds } = findTeam();
        const { moment } = view;
        const answers = await Promise.all(playerIds.map((id) => act(id, 'roll-movement', moment)));
        assert.deepEqual(answers.map(({ status }) => status).sort(), [200, 409]);
        view = await sharedScreen.next();
        const { movementRoll, effect } = view.lastResult;
        const landing = Math.min(position + movementRoll, view.boardSize);
        const special = view.specialSpaces.find(({ space }) => space === landing) ?? null;
        assert.deepEqual(effect, allPlay && special?.type === 'all-play' ? null : special);
        const moves = { 'advance-2': 2, 'go-back-2': -2, 'all-play': 0 };
        assert.equal(findTeam().position, landing + (effect ? moves[effect.type] : 0));
      }

      assert.equal(view.matchPhase, 'finished');
      assert.equal(view.teams.find(({ id }) => id === view.winnerId).position, view.boardSize);
      const onPhone = await nextWhere(others[0], ({ matchPhase }) => matchPhase === 'finished');
      assert.deepEqual({ ...onPhone, me: null }, view);

      assert.equal((await act('p1', 'start-rematch', view.moment)).status, 403);
      assert.equal((await host('start-rematch', view.moment)).status, 200);
      assert.equal((await host('start-rematch', view.moment)).status, 409);
      const prepared = await sharedScreen.next();
      assert.equal(prepared.matchPhase, 'preparation');
      assert.deepEqual(prepared.teams, view.teams.map((team) => ({ ...team, position: 0 })));
      assert.equal((await host('start-match', prepared.moment)).status, 200);
      view = await sharedScreen.next();
    }
    assert.equal(view.matchPhase, 'in-progress');
    assert.equal((await viewOf(t, code, tokens.p1)).me.name, 'Ana');
  });

  test('with the Dado físico, the phones tell the numbers, up to "Todos jogam" and its time', async (t) => {
    const match = await startMatch(t, { turnDuration: 1_000, physicalDice: true });
    const { code, tokens, first, sharedScreen, act } = match;
    assert.equal(first.physicalDice, true);
    let view = first;
    const firstPerformerId = view.turn.performerId;
    for (const side of [0, 7, 3.5, '2', undefined]) {
      const { status, body } = await act(firstPerformerId, 'roll-category', view.moment, { side });
      assert.equal(status, 422);
      assert.match(body.message, /de 1 a 6/);
    }

    // The 6 takes the first Team to the Space.
    for (const type of ['roll-category', 'start-time', 'mark-correct', 'roll-movement']) {
      assert.equal((await act(firstPerformerId, type, view.moment, { side: 6 })).status, 200);
      view = await sharedScreen.next();
    }
    assert.deepEqual(view.moment, { turn: 1, phase: 'awaiting-category-roll', allPlay: true });
    assert.deepEqual(view.lastResult.effect, { type: 'all-play', space: 6 });
    const { performerId, teamId } = view.turn;
    assert.notEqual(performerId, firstPerformerId);

    for (const type of ['roll-category', 'start-time']) {
      await act(performerId, type, view.moment, { side: 3 });
      view = await sharedScreen.next();
      assert.equal(view.turn.category.id, 'action');
      assert.equal(view.turn.card, null);
      for (const [id, token] of Object.entries(tokens)) {
        const { turn } = await viewOf(t, code, token);
        if (id === performerId) assert.match(turn.card, /^secret-/);
        else assert.equal(turn.card, null);
      }
    }

    // The time of the challenge ends by itself too.
    view = await sharedScreen.next();
    assert.deepEqual(view.moment, { turn: 1, phase: 'awaiting-result', allPlay: true });

    const other = view.teams.find(({ id }) => id !== teamId);
    assert.equal((await act(performerId, 'mark-correct', view.moment)).status, 422);
    await act(performerId, 'mark-correct', view.moment, { teamId: other.id });
    view = await sharedScreen.next();
    assert.equal(view.lastResult.teamId, other.id);
    // And the "avance 2" of Space 4 works here too.
    await act(other.playerIds[0], 'roll-movement', view.moment, { side: 4 });
    view = await sharedScreen.next();
    assert.deepEqual(view.lastResult.effect, { type: 'advance-2', space: 4 });
    assert.deepEqual(view.teams.map(({ position }) => position), [6, 6]);
    assert.equal(view.moment.phase, 'turn-done');
  });

  test('phones choose the Teams, and the Host includes who came late', async (t) => {
    const { code, act, host } = await gatherPlayers();
    const screen = connect(t, rooms, code);
    await screen.next();
    assert.equal((await act('p1', 'set-free-choice', PREPARATION, { enabled: true })).status, 403);
    assert.equal((await host('set-free-choice', PREPARATION, { enabled: true })).status, 200);
    const free = await screen.next();
    assert.equal(free.freeChoice, true);
    assert.deepEqual(free.teams.map(({ playerIds }) => playerIds), [[], []]);

    // The phone cannot choose for someone else: the server says who is acting.
    await act('p1', 'choose-team', PREPARATION, { teamId: 't2', playerId: 'p2' });
    assert.deepEqual((await screen.next()).teams[1].playerIds, ['p1']);
    for (const [playerId, teamId] of [['p2', 't2'], ['p3', 't1'], ['p4', 't1']]) {
      await act(playerId, 'choose-team', PREPARATION, { teamId });
      await screen.next();
    }

    await host('start-match', PREPARATION);
    const started = await screen.next();
    await rooms.act(code, { type: 'join', ...started.moment, name: 'Eva' });
    const late = { playerId: 'p5', teamId: 't1' };
    assert.equal((await host('move-player', started.moment, late)).status, 422);
    await host('skip-turn', started.moment);
    const { moment } = await nextWhere(screen, (view) => view.moment.phase === 'turn-done');
    assert.equal((await act('p1', 'move-player', moment, late)).status, 403);
    assert.equal((await host('move-player', moment, late)).status, 200);
    const { teams } = await screen.next();
    assert.equal(teams.find(({ id }) => id === 't1').playerIds.at(-1), 'p5');
  });

  test('the shared screen closed and opened again goes on with the Match and its controls', async (t) => {
    const { code, sharedScreen, perform, host } = await startMatch(t);
    await perform('roll-category', 'awaiting-category-roll');
    const before = await sharedScreen.next();
    sharedScreen.close();

    const reopened = connect(t, rooms, code);
    const { expiresIn, ...view } = await reopened.next();
    assert.ok(expiresIn <= before.expiresIn);
    assert.deepEqual({ ...view, expiresIn: before.expiresIn }, before);
    assert.equal((await host('skip-turn', before.moment)).status, 200);
    assert.equal((await reopened.next()).moment.phase, 'turn-done');
  });

  test('"Começar do zero" keeps the code and the control, and forgets the rest', async (t) => {
    const { code, tokens, sharedScreen, others, perform, act, host } = await startMatch(t, {
      turnDuration: 1_000,
      physicalDice: true,
    });
    await perform('roll-category', 'awaiting-category-roll', { side: 1 });
    await perform('start-time', 'card-dealt');
    const { moment } = await nextWhere(sharedScreen, (view) => view.moment.phase === 'time-running');
    assert.equal((await act('p1', 'start-over', moment)).status, 403);
    assert.equal((await host('start-over', moment)).status, 200);

    const fresh = await sharedScreen.next();
    assert.equal(fresh.matchPhase, 'preparation');
    assert.deepEqual([fresh.players, fresh.teams, fresh.turn], [[], [], null]);
    assert.equal(fresh.physicalDice, false);
    assert.equal((await nextWhere(others[0], ({ players }) => players.length === 0)).me, null);
    assert.equal((await viewOf(t, code, tokens.p1)).me, null);
    // The time of the Match that is gone does not ring.
    await sleep(1_500);
    assert.deepEqual((await viewOf(t, code)).moment, fresh.moment);

    // The same key controls the same Room, where the used Cards are back.
    const again = {};
    for (const name of ['Eva', 'Gil', 'Hugo', 'Iara']) {
      const { body } = await rooms.act(code, { type: 'join', ...fresh.moment, name });
      again[name] = body.token;
    }
    assert.equal((await host('set-physical-dice', fresh.moment, { enabled: true })).status, 200);
    await host('draw-teams', fresh.moment);
    assert.equal((await host('start-match', fresh.moment)).status, 200);
    const started = await viewOf(t, code);
    const performer = started.players.find(({ id }) => id === started.turn.performerId);
    const token = again[performer.name];
    await rooms.act(code, { type: 'roll-category', ...started.moment, side: 1 }, token);
    assert.match((await viewOf(t, code, token)).turn.card, /^secret-.*-1$/);
  });
});

test('a Room survives the notebook closing the game and opening it again', { timeout: 60_000 }, async (t) => {
  const storage = await mkdtemp(join(tmpdir(), 'imagem-e-acao-reaberto-'));
  const first = await startRooms({ storage });
  const { code, hostKey } = await first.createRoom();
  const { body } = await first.act(code, { type: 'join', ...PREPARATION, name: 'Ana' });
  const choice = { type: 'set-physical-dice', ...PREPARATION, enabled: true };
  await first.actAsHost(code, choice, hostKey);
  const before = await connect(t, first, code, body.token).next();
  await first.close();

  const again = await startRooms({ storage });
  t.after(async () => {
    await again.close();
    await rm(storage, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  });
  const back = await connect(t, again, code, body.token).next();
  assert.ok(back.expiresIn <= before.expiresIn);
  assert.deepEqual({ ...back, expiresIn: before.expiresIn }, before);
  assert.equal(back.physicalDice, true);
  const undo = { ...choice, enabled: false };
  assert.equal((await again.actAsHost(code, undo, hostKey)).status, 200);
});

test('the Worker that is published deals the Cards of cartas.md', { timeout: 60_000 }, async (t) => {
  const published = await startRooms({
    entrypoint: join(import.meta.dirname, '..', 'src', 'worker.js'),
  });
  t.after(() => published.close());
  const { code, hostKey } = await published.createRoom();
  const tokens = {};
  for (const [index, name] of ['Ana', 'Beto', 'Caio', 'Duda'].entries()) {
    const { body } = await published.act(code, { type: 'join', ...PREPARATION, name });
    tokens[`p${index + 1}`] = body.token;
  }
  for (const type of ['draw-teams', 'start-match']) {
    await published.actAsHost(code, { type, ...PREPARATION }, hostKey);
  }
  const { moment, turn } = await connect(t, published, code).next();
  const token = tokens[turn.performerId];
  const answer = await published.act(code, { type: 'roll-category', ...moment }, token);
  assert.equal(answer.status, 200);
  const { card } = (await connect(t, published, code, token).next()).turn;
  const file = readFileSync(new URL('../cartas.md', import.meta.url), 'utf8');
  assert.ok(file.split(/[,\r\n]+/).some((text) => text.trim() === card), card);
});
