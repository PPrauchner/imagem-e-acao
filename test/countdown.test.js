import { test } from 'node:test';
import assert from 'node:assert/strict';
import { secondsLeft, timeRanOut } from '../public/countdown.js';

const running = (remainingMs, turn = 3) => ({ stamp: { turn, phase: 'timerRunning' }, turn: { remainingMs } });

test('the count goes down from the time left received, by the time elapsed on the page', () => {
  assert.equal(secondsLeft(running(30_000), 0), 30);
  assert.equal(secondsLeft(running(30_000), 1_200), 29);
  assert.equal(secondsLeft(running(30_000), 45_000), 0, 'never below zero');
});

test('the count stands still unless the time is running', () => {
  const dealt = { stamp: { turn: 3, phase: 'cardDealt' }, turn: { remainingMs: null, durationMs: 90_000 } };
  assert.equal(secondsLeft(dealt, 5_000), 90, 'the full time shows before "Iniciar"');
  const up = { stamp: { turn: 3, phase: 'awaitingResult' }, turn: { remainingMs: 0, durationMs: 90_000 } };
  assert.equal(secondsLeft(up, 5_000), 0);
  assert.equal(secondsLeft({ stamp: { turn: 3, phase: 'turnDone' }, turn: { remainingMs: null, durationMs: null } }, 0), null);
});

test('the time ran out only when a running time of the same Turno is up', () => {
  const up = { stamp: { turn: 3, phase: 'awaitingResult' }, turn: { remainingMs: 0 } };
  assert.equal(timeRanOut(running(10), up), true);
  assert.equal(timeRanOut(null, up), false, 'opening the page with the time already up rings nothing');
  assert.equal(timeRanOut(up, up), false);
  assert.equal(timeRanOut(running(10), { stamp: { turn: 3, phase: 'turnDone' }, turn: {} }), false, '"Acertaram!" rings nothing');
});
