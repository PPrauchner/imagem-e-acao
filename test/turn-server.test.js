import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../src/server.js';
import { CATEGORIES } from '../src/deck.js';
import { connect, send, sendAsHost } from './helpers/client.js';
import { startedMatch, until } from './helpers/match.js';

const CARDS = Object.fromEntries(CATEGORIES.map((category) => [category, [`Segredo de ${category}`]]));

test('before the result, the Carta reaches nobody but the Atuante', async (t) => {
  const server = await startServer({ port: 0, random: () => 0, cards: CARDS });
  t.after(() => server.close());
  const { screen, ids, view } = await startedMatch(server.url);
  const performer = await connect(server.url, view.turn.performerId);
  const teammate = await connect(server.url, ids.find((id) => id !== view.turn.performerId));
  await performer.next();
  await teammate.next();

  await send(server.url, { type: 'rollCategory', playerId: view.turn.performerId, ...view.stamp });
  const dealt = await performer.next();
  assert.equal(dealt.turn.card, 'Segredo de Pessoa ou animal');
  assert.equal(dealt.turn.category, 'Pessoa ou animal');
  const seenByTeammate = await teammate.next();
  const seenByScreen = await screen.next();
  for (const other of [seenByTeammate, seenByScreen]) {
    assert.equal(other.turn.category, 'Pessoa ou animal', 'everybody sees the Categoria');
    assert.ok(!JSON.stringify(other).includes('Segredo'), 'the Carta is not sent, not just hidden');
  }

  await send(server.url, { type: 'rollCategory', playerId: 'not the Atuante', ...dealt.stamp });
  await send(server.url, { type: 'startTimer', playerId: view.turn.performerId, ...dealt.stamp });
  const runningForScreen = await screen.next();
  assert.ok(!JSON.stringify(runningForScreen).includes('Segredo'));
  await send(server.url, { type: 'markCorrect', playerId: view.turn.performerId, ...runningForScreen.stamp });
  const revealed = await screen.next();
  assert.deepEqual(
    [revealed.lastResult.card, revealed.lastResult.correct],
    ['Segredo de Pessoa ou animal', true],
    'once marked, the Carta goes to the shared screen',
  );
  for (const connection of [performer, teammate, screen]) connection.close();
});

test('the server decides the end of the time and the screens receive the time left', async (t) => {
  const server = await startServer({ port: 0, random: () => 0, cards: CARDS, durations: { standard: 300, hard: 300 } });
  t.after(() => server.close());
  const { screen, view } = await startedMatch(server.url);
  const performerId = view.turn.performerId;
  await send(server.url, { type: 'rollCategory', playerId: performerId, ...view.stamp });
  const dealt = await screen.next();
  assert.equal(dealt.turn.durationMs, 300, 'the full time shows before "Iniciar"');
  assert.equal(dealt.turn.remainingMs, null);

  await send(server.url, { type: 'startTimer', playerId: performerId, ...dealt.stamp });
  const running = await screen.next();
  assert.equal(running.stamp.phase, 'timerRunning');
  assert.ok(running.turn.remainingMs > 0 && running.turn.remainingMs <= 300);
  assert.equal((await send(server.url, { type: 'timeUp', ...running.stamp })).accepted, false, 'a page cannot end the time');
  assert.equal((await sendAsHost(server.url, { type: 'timeUp', ...running.stamp })).accepted, false);

  const up = await until(screen, (received) => received.stamp.phase === 'awaitingResult');
  assert.equal(up.turn.remainingMs, 0);
  screen.close();
});

test('the Atuante reconnecting gets back the Carta and the right time left', async (t) => {
  const server = await startServer({ port: 0, random: () => 0, cards: CARDS, durations: { standard: 5_000, hard: 5_000 } });
  t.after(() => server.close());
  const { screen, view } = await startedMatch(server.url);
  const performerId = view.turn.performerId;
  await send(server.url, { type: 'rollCategory', playerId: performerId, ...view.stamp });
  const dealt = await screen.next();
  await send(server.url, { type: 'startTimer', playerId: performerId, ...dealt.stamp });
  await screen.next();

  await new Promise((resolve) => setTimeout(resolve, 300));
  const phone = await connect(server.url, performerId);
  const back = await phone.next();
  assert.equal(back.stamp.phase, 'timerRunning');
  assert.equal(back.turn.card, 'Segredo de Pessoa ou animal');
  assert.ok(back.turn.remainingMs <= 4_700 && back.turn.remainingMs > 4_000, `time left ${back.turn.remainingMs}`);
  phone.close();
  screen.close();
});

test('only the notebook marks for the Anfitrião, and ends as wrong with the time running', async (t) => {
  const server = await startServer({ port: 0, random: () => 0, cards: CARDS });
  t.after(() => server.close());
  const { screen, view } = await startedMatch(server.url);
  await send(server.url, { type: 'rollCategory', playerId: view.turn.performerId, ...view.stamp });
  const dealt = await screen.next();
  await send(server.url, { type: 'startTimer', playerId: view.turn.performerId, ...dealt.stamp });
  const running = await screen.next();

  for (const type of ['hostMarkCorrect', 'hostMarkWrong']) {
    assert.equal((await send(server.url, { type, ...running.stamp })).accepted, false, `${type} from a phone`);
  }
  assert.equal((await sendAsHost(server.url, { type: 'hostMarkWrong', ...running.stamp })).accepted, true);
  const marked = await screen.next();
  assert.deepEqual([marked.stamp.phase, marked.lastResult.correct], ['turnDone', false]);
  const late = await send(server.url, { type: 'markCorrect', playerId: view.turn.performerId, ...running.stamp });
  assert.equal(late.accepted, false, 'the first mark counts');
  screen.close();
});

test('after the swap, only the new Atuante gets the new Carta; the Anfitrião controls come only from the notebook', async (t) => {
  const cards = Object.fromEntries(CATEGORIES.map((category) => [category, [`Segredo de ${category}`, `Outro de ${category}`]]));
  const server = await startServer({ port: 0, random: () => 0, cards });
  t.after(() => server.close());
  const { screen, ids, view } = await startedMatch(server.url);
  const first = view.turn.performerId;
  const team = view.teams.find(({ id }) => id === view.turn.teamId);
  const substitute = team.playerIds.find((id) => id !== first);
  const replaced = await connect(server.url, first);
  const newPerformer = await connect(server.url, substitute);
  await replaced.next();
  await newPerformer.next();
  await send(server.url, { type: 'rollCategory', playerId: first, ...view.stamp });
  const dealt = await screen.next();

  for (const type of ['swapPerformer', 'skipTurn', 'markAbsent', 'markPresent']) {
    const answer = await send(server.url, { type, playerId: substitute, ...dealt.stamp });
    assert.equal(answer.accepted, false, `${type} from a phone`);
  }
  assert.equal((await sendAsHost(server.url, { type: 'swapPerformer', playerId: substitute, ...dealt.stamp })).accepted, true);
  const forNew = await until(newPerformer, (seen) => seen.turn.performerId === substitute);
  const forReplaced = await until(replaced, (seen) => seen.turn.performerId === substitute);
  assert.equal(forNew.turn.card, 'Outro de Pessoa ou animal');
  assert.ok(!JSON.stringify(forReplaced).includes('Outro'), 'the replaced Atuante no longer gets the Carta');

  const swapped = await screen.next();
  assert.equal((await sendAsHost(server.url, { type: 'markAbsent', playerId: ids.at(-1), ...swapped.stamp })).accepted, true);
  const marked = await screen.next();
  assert.equal(marked.players.find(({ id }) => id === ids.at(-1)).absent, true, 'the absence goes to the pages');
  assert.equal((await sendAsHost(server.url, { type: 'skipTurn', ...marked.stamp })).accepted, true);
  assert.equal((await screen.next()).stamp.phase, 'turnDone');
  replaced.close();
  newPerformer.close();
  screen.close();
});
