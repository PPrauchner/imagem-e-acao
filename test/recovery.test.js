/** @file The running server closed and opened again, with the game saved in between. */
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { connect, start } from './support/client.js';
import { tempSaveFile } from './support/save-file.js';

const PREPARATION = { turn: 0, phase: 'preparation', allPlay: false };

/**
 * Four Players in a Match whose Performer has just started the time, on a server that saves.
 *
 * @param {import('node:test').TestContext} t
 * @param {object} options - Passed on to `startServer`.
 */
async function playUntilTimeRuns(t, options) {
  const server = await start(t, options);
  const tokens = {};
  for (const [index, name] of ['Ana', 'Beto', 'Caio', 'Duda'].entries()) {
    const { body } = await server.act({ type: 'join', ...PREPARATION, name });
    tokens[`p${index + 1}`] = body.token;
  }
  await server.actAsHost({ type: 'choose-board-size', ...PREPARATION, size: 30 });
  await server.actAsHost({ type: 'draw-teams', ...PREPARATION });
  await server.actAsHost({ type: 'start-match', ...PREPARATION });
  const { performerId } = (await viewOf(t, server)).turn;
  const performer = { 'x-player-token': tokens[performerId] };
  for (const phase of ['awaiting-category-roll', 'card-dealt']) {
    const type = phase === 'card-dealt' ? 'start-time' : 'roll-category';
    await server.act({ type, turn: 1, phase, allPlay: false }, { headers: performer });
  }
  return { server, tokens, performerId, headers: performer };
}

/** What a page opened now receives first. */
async function viewOf(t, server, token) {
  const page = await connect(t, server, token);
  const view = await page.next();
  page.close();
  return view;
}

const saved = (file) => JSON.parse(readFileSync(file, 'utf8'));

test('"Continuar" brings back the whole game, and the phones to their places', async (t) => {
  const saveFile = tempSaveFile(t);
  const { server, tokens, performerId, headers } = await playUntilTimeRuns(t, { saveFile });
  const moment = { turn: 1, phase: 'time-running', allPlay: false };
  await server.act({ type: 'mark-correct', ...moment }, { headers });
  const before = await viewOf(t, server);
  const phoneBefore = await viewOf(t, server, tokens[performerId]);
  assert.notEqual(before.correction, null);
  const { usedCards } = saved(saveFile);
  await server.close();

  const again = await start(t, { saveFile });
  const sharedScreen = await connect(t, again);
  assert.deepEqual(await sharedScreen.next(), { ...before, resumeChoice: true });
  const phone = await connect(t, again, tokens[performerId]);
  assert.deepEqual(await phone.next(), { ...phoneBefore, resumeChoice: true });

  // Until the Host chooses, nothing else happens.
  const resume = { type: 'resume-match', ...before.moment };
  const early = await again.act({ type: 'roll-movement', ...before.moment }, { headers });
  assert.equal(early.status, 422);
  assert.match(early.body.message, /Anfitrião/);
  assert.equal((await again.act(resume, { headers })).status, 403);

  assert.equal((await again.actAsHost(resume)).status, 200);
  assert.deepEqual(await sharedScreen.next(), before);
  assert.deepEqual(await phone.next(), phoneBefore);
  assert.equal((await again.actAsHost(resume)).status, 409);

  // The correction and the used Cards came back too, and the game goes on.
  const correction = { type: 'correct-result', ...before.moment, correct: false };
  assert.equal((await again.actAsHost(correction)).status, 200);
  assert.deepEqual(saved(saveFile).usedCards, usedCards);
});

test('"Começar do zero" on opening discards the saved game', async (t) => {
  const saveFile = tempSaveFile(t);
  const { server, tokens } = await playUntilTimeRuns(t, { saveFile });
  await server.close();

  const again = await start(t, { saveFile });
  const phone = await connect(t, again, tokens.p1);
  const { moment } = await phone.next();
  assert.equal((await again.actAsHost({ type: 'start-over', ...moment })).status, 200);
  const fresh = await phone.next();
  assert.deepEqual([fresh.resumeChoice, fresh.me, fresh.players], [false, null, []]);
  await again.close();

  // It was saved too, and there is nobody to continue with.
  const { resumeChoice, players } = await viewOf(t, await start(t, { saveFile }));
  assert.deepEqual([resumeChoice, players], [false, []]);
});

test('the end of the time is saved', async (t) => {
  const saveFile = tempSaveFile(t);
  const turnDurations = { standard: 30, hard: 30 };
  const { server } = await playUntilTimeRuns(t, { saveFile, turnDurations });
  const sharedScreen = await connect(t, server);
  while ((await sharedScreen.next()).moment.phase !== 'awaiting-result');
  assert.equal(saved(saveFile).turn.phase, 'awaiting-result');
});

for (const [when, endsIn] of [['running', 30_000], ['already up', -1]]) {
  test(`after a fall with the time ${when}, "Continuar" deals the same Card again`, async (t) => {
    const saveFile = tempSaveFile(t);
    const { server, tokens, performerId, headers } = await playUntilTimeRuns(t, { saveFile });
    const { card } = (await viewOf(t, server, tokens[performerId])).turn;
    await server.close();
    const state = saved(saveFile);
    state.turn.endsAt = Date.now() + endsIn;
    writeFileSync(saveFile, JSON.stringify(state));

    const again = await start(t, { saveFile });
    const phone = await connect(t, again, tokens[performerId]);
    const { moment } = await phone.next();
    assert.equal((await again.actAsHost({ type: 'resume-match', ...moment })).status, 200);
    const resumed = await phone.next();
    assert.deepEqual(resumed.moment, { turn: 1, phase: 'card-dealt', allPlay: false });
    assert.deepEqual([resumed.turn.card, resumed.turn.remaining], [card, null]);
    assert.equal(saved(saveFile).turn.phase, 'card-dealt');

    // "Iniciar" gives the full time again, and not what was left.
    await again.act({ type: 'start-time', ...resumed.moment }, { headers });
    const { remaining } = (await phone.next()).turn;
    assert.ok(remaining > 55_000, `${remaining} ms left`);
  });
}

test('an unreadable file starts the game from scratch, with a notice until the Match', async (t) => {
  const saveFile = tempSaveFile(t);
  writeFileSync(saveFile, 'not a game');
  const opened = await start(t, { saveFile });
  const { resumeChoice, players, notice } = await viewOf(t, opened);
  assert.deepEqual([resumeChoice, players], [false, []]);
  assert.match(notice, /ilegível/);

  writeFileSync(saveFile, 'not a game');
  const { server } = await playUntilTimeRuns(t, { saveFile });
  assert.equal((await viewOf(t, server)).notice, null);
});

test('when the disk refuses the file, the game goes on', async (t) => {
  const logged = t.mock.method(console, 'error', () => {});
  const server = await start(t, { saveFile: join(tempSaveFile(t), 'missing', 'partida.json') });
  assert.equal((await server.act({ type: 'join', ...PREPARATION, name: 'Ana' })).status, 200);
  assert.equal((await viewOf(t, server)).players.length, 1);
  assert.equal(logged.mock.callCount(), 1);
});
