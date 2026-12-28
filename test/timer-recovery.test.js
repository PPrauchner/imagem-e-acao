import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startServer } from '../src/server.js';
import { CATEGORIES } from '../src/deck.js';
import { connect, send, sendAsHost } from './helpers/client.js';
import { startedMatch, until } from './helpers/match.js';

const CARDS = Object.fromEntries(CATEGORIES.map((category) => [category, [`Segredo de ${category}`, `Outra de ${category}`]]));

function saveFileIn(t) {
  const dir = mkdtempSync(join(tmpdir(), 'imagem-e-acao-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return join(dir, 'partida.json');
}

/** Starts the time of the first Turno; resolves with the performer and the running view. */
async function runTime(url, screen, view) {
  const performerId = view.turn.performerId;
  await send(url, { type: 'rollCategory', playerId: performerId, ...view.stamp });
  const dealt = await screen.next();
  await send(url, { type: 'startTimer', playerId: performerId, ...dealt.stamp });
  return { performerId, running: await screen.next() };
}

test('the end of the time is saved to disk too', async (t) => {
  const saveFile = saveFileIn(t);
  const server = await startServer({ port: 0, saveFile, random: () => 0, cards: CARDS, durations: { standard: 200, hard: 200 } });
  t.after(() => server.close());
  const { screen, view } = await startedMatch(server.url);
  await runTime(server.url, screen, view);
  await until(screen, (received) => received.stamp.phase === 'awaitingResult');
  assert.equal(JSON.parse(readFileSync(saveFile, 'utf8')).turn.phase, 'awaitingResult');
  screen.close();
});

test('after a crash with the time running, "Continuar" goes back to the Carta dealt, same Carta, full time', async (t) => {
  const saveFile = saveFileIn(t);
  const options = { port: 0, saveFile, random: () => 0, cards: CARDS, durations: { standard: 60_000, hard: 90_000 } };
  const crashed = await startServer(options);
  const { screen, view } = await startedMatch(crashed.url);
  const { performerId } = await runTime(crashed.url, screen, view);
  screen.close();
  await crashed.close();

  const server = await startServer(options);
  t.after(() => server.close());
  const shared = await connect(server.url);
  const opened = await shared.next();
  assert.equal(opened.resumeChoice, true);
  await sendAsHost(server.url, { type: 'resume', ...opened.stamp });
  const resumed = await shared.next();
  assert.equal(resumed.stamp.phase, 'cardDealt');
  assert.equal(resumed.turn.remainingMs, null, 'the time waits for "Iniciar" again');
  assert.equal(resumed.turn.durationMs, 60_000, 'with the full time');

  const phone = await connect(server.url, performerId);
  const back = await phone.next();
  assert.equal(back.turn.card, 'Segredo de Pessoa ou animal', 'the same Carta');
  assert.equal((await send(server.url, { type: 'startTimer', playerId: performerId, ...back.stamp })).accepted, true);
  phone.close();
  shared.close();
});
