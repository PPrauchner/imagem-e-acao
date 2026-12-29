/** @file The state on disk: what is saved comes back, and what cannot be read is kept. */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { test } from 'node:test';

import { createIdleTurn, createInitialState } from '../src/game/state.js';
import { loadSaved, saveState } from '../src/server/storage.js';
import { tempSaveFile } from './support/save-file.js';

const joined = {
  ...createInitialState(),
  players: [{ id: 'p1', name: 'Ana', token: 'key-a' }],
  usedCards: { object: ['Cadeira'] },
};

test('the saved state comes back whole, and no temporary file is left behind', (t) => {
  const file = tempSaveFile(t);
  const correction = { match: joined.match, turn: joined.turn, teams: [] };
  const later = { ...joined, boardSize: 40, turn: createIdleTurn(6), correction };
  saveState(file, joined);
  saveState(file, later);

  assert.deepEqual(loadSaved(file), { state: later, notice: null });
  assert.deepEqual(readdirSync(dirname(file)), ['partida.json']);
});

test('without a saved file there is nothing to continue', (t) => {
  assert.deepEqual(loadSaved(tempSaveFile(t)), { state: null, notice: null });
});

test('an unreadable file is kept under another name, with a notice', (t) => {
  // Cut short, not a state, and saved by a version whose state had other fields.
  const { boardSize, ...outdated } = joined;
  const contents = ['{"match": {"pha', '', 'null', '[1, 2]', JSON.stringify(outdated)];
  for (const content of contents) {
    const file = tempSaveFile(t);
    writeFileSync(file, content);
    const { state, notice } = loadSaved(file);

    assert.equal(state, null);
    assert.match(notice, /ilegível/);
    const kept = readdirSync(dirname(file));
    assert.equal(kept.length, 1);
    assert.notEqual(kept[0], 'partida.json');
    assert.ok(notice.includes(kept[0]), 'the notice names where it was kept');
    assert.equal(readFileSync(`${dirname(file)}/${kept[0]}`, 'utf8'), content);
  }
});
