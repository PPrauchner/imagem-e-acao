import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { saveState, loadSaved } from '../src/storage.js';

function tempDir(t) {
  const dir = mkdtempSync(join(tmpdir(), 'imagem-e-acao-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

const fullState = {
  match: { phase: 'playing' },
  turn: { number: 5, phase: 'awaitingMovementRoll' },
  players: [{ id: 'p1', name: 'Ana', teamId: 't1' }, { id: 'p2', name: 'Bia', teamId: 't1' }],
  teams: [{ id: 't1', playerIds: ['p1', 'p2'] }],
  usedCards: { Objeto: ['Cadeira'] },
};

test('the saved state comes back whole, and no temporary file is left behind', (t) => {
  const dir = tempDir(t);
  const file = join(dir, 'partida.json');
  saveState(file, fullState);
  saveState(file, { ...fullState, turn: { number: 6, phase: 'awaitingCategoryRoll' } });
  assert.deepEqual(loadSaved(file), { state: { ...fullState, turn: { number: 6, phase: 'awaitingCategoryRoll' } }, notice: null });
  assert.deepEqual(readdirSync(dir), ['partida.json']);
});

test('without a saved file there is nothing to continue', (t) => {
  assert.deepEqual(loadSaved(join(tempDir(t), 'partida.json')), { state: null, notice: null });
});

test('an unreadable file is kept under another name, with a notice', (t) => {
  const dir = tempDir(t);
  const file = join(dir, 'partida.json');
  writeFileSync(file, '{"match": {"pha');
  const { state, notice } = loadSaved(file);
  assert.equal(state, null);
  assert.match(notice, /ilegível/);
  const kept = readdirSync(dir);
  assert.equal(kept.length, 1);
  assert.notEqual(kept[0], 'partida.json');
  assert.ok(notice.includes(kept[0]), 'the notice names where it was kept');
  assert.equal(readFileSync(join(dir, kept[0]), 'utf8'), '{"match": {"pha');
});

test('a file that is JSON but not a Partida is unreadable too', (t) => {
  const file = join(tempDir(t), 'partida.json');
  writeFileSync(file, '[1, 2]');
  const { state, notice } = loadSaved(file);
  assert.equal(state, null);
  assert.match(notice, /ilegível/);
});
