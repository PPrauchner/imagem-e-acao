/** @file The controls of the Host on the Player's page, over its real HTML and the real game. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { applyAction } from '../src/game/game.js';
import { createInitialState, currentMoment } from '../src/game/state.js';
import { TURN_DURATIONS } from '../src/game/turn-actions.js';
import { buildView } from '../src/server/view.js';
import { keepHostKey } from '../public/common/host-key.js';
import { fakeDeck } from './support/fake-deck.js';
import { openFakePage } from './support/fake-page.js';

const CONTEXT = { random: () => 0, now: 0, deck: fakeDeck, turnDurations: TURN_DURATIONS };
const HOST = { kind: 'host' };

const page = openFakePage(new URL('../public/player/index.html', import.meta.url));
globalThis.document = page.document;
globalThis.localStorage = {
  getItem(key) {
    return this[key] ?? null;
  },
  setItem(key, value) {
    this[key] = value;
  },
};
globalThis.history = { replaceState() {} };
globalThis.location = new URL('https://jogo.test/sala/BCDF');
const { drawHostMenu, listenToHostMenu } = await import('../public/player/host-menu.js');
listenToHostMenu();

let state = createInitialState();
/** What the phone is showing. */
const draw = () => drawHostMenu(buildView(state, 'p1', 0, 0));
const listControls = () => page.listButtons('#host-menu');

test('the controls only show on the phone that has the key of the Room', () => {
  draw();
  const menu = page.document.querySelector('#host-menu');
  assert.equal(menu.hidden, true);
  location.hash = '#the-key';
  keepHostKey();
  draw();
  assert.equal(menu.hidden, false);
});

/** Plays what the phone does not control: who joins and what each Player does. */
function play(actor, type, fields) {
  const action = { ...currentMoment(state), type, ...fields, actor };
  const outcome = applyAction(state, action, CONTEXT);
  assert.equal(outcome.accepted, true, outcome.message ?? outcome.reason);
  state = outcome.state;
  draw();
}

const perform = (type, fields) =>
  play({ kind: 'player', playerId: state.turn.performerId }, type, fields);

const rollMovement = () => {
  const { playerIds } = state.teams.find(({ id }) => id === state.lastResult.teamId);
  play({ kind: 'player', playerId: playerIds[0] }, 'roll-movement', { side: 1 });
};

/** Takes the Turn to where there is a result to mark. */
function mime() {
  perform('roll-category', { side: 1 });
  perform('start-time');
}

/** Four Players in two Teams, as the shared screen leaves the game. */
function prepareMatch() {
  state = createInitialState();
  for (const [index, name] of ['Ana', 'Beto', 'Caio', 'Duda'].entries()) {
    play({ kind: 'guest' }, 'join', { name, token: `t${index + 1}` });
  }
  play(HOST, 'set-physical-dice', { enabled: true });
  play(HOST, 'draw-teams');
}

/**
 * Taps a control on the phone, which reaches the game with the key. The shared screen sends the
 * same right after, from the view it had, and that must change nothing.
 */
async function tap(t, label) {
  const requests = [];
  const { mock } = t.mock.method(globalThis, 'fetch', async (path, { headers, body }) => {
    assert.equal(path, '/api/rooms/BCDF/host/actions');
    assert.equal(headers['x-host-key'], 'the-key');
    requests.push(JSON.parse(body));
    const action = { ...requests.at(-1), actor: HOST };
    const { state: next, ...answer } = applyAction(state, action, CONTEXT);
    assert.equal(answer.accepted, true, answer.message ?? answer.reason);
    state = next;
    assert.deepEqual(applyAction(state, action, CONTEXT).state, state);
    return Response.json(answer);
  });
  page.tap('#host-menu', label);
  await new Promise(setImmediate);
  mock.restore();
  draw();
  return requests.map(({ type }) => type);
}

const ABSENCES = ['Ana saiu', 'Beto saiu', 'Caio saiu', 'Duda saiu'];
/** What can be done in any phase of a Turn. */
const ALWAYS = [...ABSENCES, 'Pular a vez', 'Encerrar a Partida'];
const ROLLS = ['1', '2', '3', '4', '5', '6'];
const without = (labels, label) => labels.filter((other) => other !== label);

test('a prepared Match goes from the start to the rematch by the controls of the phone', async (t) => {
  state = createInitialState();
  draw();
  assert.deepEqual(listControls(), []);
  assert.match(page.textOf('#host-start'), /pelo menos 4 Jogadores/);

  prepareMatch();
  assert.deepEqual(listControls(), ['Iniciar Partida']);
  assert.deepEqual(await tap(t, 'Iniciar Partida'), ['start-match']);
  assert.deepEqual(listControls(), ALWAYS);

  mime();
  assert.deepEqual(listControls(), ['Acertaram!', 'Encerrar como erro', ...ALWAYS]);
  // Not even on the phone of the Performer, where who is beside them may look at the controls.
  const ownView = buildView(state, state.turn.performerId, 0, 0);
  assert.match(ownView.turn.card, /^secret-/);
  drawHostMenu(ownView);
  assert.doesNotMatch(page.textOf('#host-menu'), /secret-/);
  play({ kind: 'clock' }, 'end-time');
  assert.deepEqual(listControls(), ['Acertou', 'Errou', ...ALWAYS]);
  assert.deepEqual(await tap(t, 'Errou'), ['host-mark-wrong']);

  assert.deepEqual(listControls(), ['Acertou', ...ALWAYS]);
  assert.deepEqual(await tap(t, 'Acertou'), ['correct-result']);
  assert.deepEqual(listControls(), ['Errou', ...ALWAYS]);
  rollMovement();
  assert.deepEqual(listControls(), ['Errou', ...without(ROLLS, '1'), ...ALWAYS]);
  assert.deepEqual(await tap(t, '2'), ['correct-result']);
  assert.equal(state.lastResult.movementRoll, 2);

  // The questions: nothing happens before the answer.
  assert.deepEqual(await tap(t, 'Encerrar a Partida'), []);
  assert.deepEqual(await tap(t, 'Sim, encerrar'), ['end-match']);
  assert.deepEqual(listControls(), ['Revanche']);
  const menu = page.document.querySelector('#host-menu');
  menu.open = true;
  assert.deepEqual(await tap(t, 'Revanche'), ['start-rematch']);
  // "Iniciar Partida" may take the place of "Revanche": a repeated tap must not reach it.
  assert.equal(menu.open, false);
  assert.deepEqual(listControls(), ['Iniciar Partida']);
});

test('the phone marks who left and skips their turn, after a confirmation', async (t) => {
  prepareMatch();
  await tap(t, 'Iniciar Partida');
  const { performerId } = state.turn;
  const { name } = state.players.find(({ id }) => id === performerId);
  perform('roll-category', { side: 1 });
  assert.deepEqual(await tap(t, `${name} saiu`), ['mark-absent']);
  assert.ok(listControls().includes(`${name} voltou`));

  assert.deepEqual(await tap(t, 'Pular a vez'), []);
  await tap(t, 'Cancelar');
  assert.equal(state.turn.performerId, performerId);
  await tap(t, 'Pular a vez');
  assert.match(page.textOf('#skip-question'), new RegExp(`de ${name}\\?`));
  assert.deepEqual(await tap(t, 'Sim, pular'), ['skip-turn']);
  assert.equal(state.turn.phase, 'turn-done');

  // The absence outlives the Match, and can still be undone.
  await tap(t, 'Encerrar a Partida');
  await tap(t, 'Sim, encerrar');
  assert.deepEqual(await tap(t, `${name} voltou`), ['mark-present']);
  assert.deepEqual(listControls(), ['Revanche']);
});

test('in "Todos jogam" the phone marks which Team got it right first', async (t) => {
  prepareMatch();
  await tap(t, 'Iniciar Partida');
  mime();
  await tap(t, 'Acertaram!');
  // The challenge is on Space 6.
  const { playerIds } = state.teams.find(({ id }) => id === state.lastResult.teamId);
  play({ kind: 'player', playerId: playerIds[0] }, 'roll-movement', { side: 6 });
  assert.equal(state.turn.allPlay, true);

  mime();
  const [first, second] = state.teams.map(({ icon, name }) => `${icon} ${name}`);
  assert.deepEqual(listControls().slice(0, 3), [first, second, 'Encerrar sem acerto']);
  assert.deepEqual(await tap(t, second), ['host-mark-correct']);
  assert.equal(state.lastResult.teamId, state.teams[1].id);
  assert.deepEqual(listControls().slice(0, 2), [first, 'Ninguém acertou']);
});
