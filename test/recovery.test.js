import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startServer } from '../src/server.js';
import { createState } from '../src/game.js';
import { connect, send, sendAsHost } from './helpers/client.js';

function saveFileIn(t) {
  const dir = mkdtempSync(join(tmpdir(), 'imagem-e-acao-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return join(dir, 'partida.json');
}

/** Runs a server on the file, lets Ana join and stops it, as a crash would. */
async function playAndStop(saveFile, state) {
  const server = await startServer({ port: 0, saveFile, state });
  const screen = await connect(server.url);
  const { playerId } = await send(server.url, { type: 'join', name: 'Ana', ...(await screen.next()).stamp });
  screen.close();
  await server.close();
  return playerId;
}

test('without a saved Partida the game opens with nothing to choose', async (t) => {
  const server = await startServer({ port: 0, saveFile: saveFileIn(t) });
  t.after(() => server.close());
  const screen = await connect(server.url);
  const view = await screen.next();
  assert.equal(view.resumeChoice, false);
  assert.equal(view.notice, null);
  screen.close();
});

test('"Continuar" brings back the saved Partida and the phones to their places', async (t) => {
  const saveFile = saveFileIn(t);
  const inProgress = {
    ...createState(),
    match: { phase: 'playing' },
    turn: { number: 5, phase: 'awaitingCategoryRoll' },
    teams: [{ id: 't1', playerIds: [] }],
  };
  const playerId = await playAndStop(saveFile, inProgress);

  const server = await startServer({ port: 0, saveFile });
  t.after(() => server.close());
  const screen = await connect(server.url);
  const opened = await screen.next();
  assert.equal(opened.resumeChoice, true, 'the Anfitrião chooses before anything else');

  const phone = await connect(server.url, playerId);
  assert.equal((await phone.next()).me.name, 'Ana', 'the phone keeps its place while the Anfitrião chooses');
  assert.equal((await send(server.url, { type: 'join', name: 'Bia', ...opened.stamp })).accepted, false);

  assert.equal((await send(server.url, { type: 'resume' })).accepted, false, 'only the Anfitrião chooses');
  assert.equal((await sendAsHost(server.url, { type: 'resume', ...opened.stamp })).accepted, true);
  const resumed = await screen.next();
  assert.equal(resumed.resumeChoice, false);
  assert.deepEqual(resumed.players.map((player) => player.name), ['Ana']);
  assert.deepEqual(resumed.teams, inProgress.teams);
  assert.deepEqual(resumed.stamp, { turn: 5, phase: 'awaitingCategoryRoll' });
  assert.equal((await phone.next()).me.name, 'Ana');
  phone.close();
  screen.close();
});

test('"Começar do zero" on opening discards the saved Partida', async (t) => {
  const saveFile = saveFileIn(t);
  const playerId = await playAndStop(saveFile);

  const server = await startServer({ port: 0, saveFile });
  const screen = await connect(server.url);
  const { stamp } = await screen.next();
  assert.equal((await sendAsHost(server.url, { type: 'restart', ...stamp })).accepted, true);
  const fresh = await screen.next();
  assert.equal(fresh.resumeChoice, false);
  assert.deepEqual(fresh.players, []);
  screen.close();
  await server.close();

  // The fresh start was saved too: opening again does not bring Ana back.
  const again = await startServer({ port: 0, saveFile });
  t.after(() => again.close());
  const phone = await connect(again.url, playerId);
  const view = await phone.next();
  assert.equal(view.me, null);
  assert.deepEqual(view.players, []);
  phone.close();
});

test('an unreadable saved file starts the game from scratch, with a notice', async (t) => {
  const saveFile = saveFileIn(t);
  writeFileSync(saveFile, 'not a Partida');
  const server = await startServer({ port: 0, saveFile });
  t.after(() => server.close());
  const screen = await connect(server.url);
  const view = await screen.next();
  assert.equal(view.resumeChoice, false);
  assert.match(view.notice, /ilegível/);
  assert.deepEqual(view.players, []);
  screen.close();
});
