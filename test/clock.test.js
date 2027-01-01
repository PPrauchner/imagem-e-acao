/** @file The countdown of the pages, with the browser simulated. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { drawClock } from '../public/common/clock.js';

/**
 * A page whose steady timer and whose date are moved separately.
 *
 * @param {import('node:test').TestContext} t
 */
function openPage(t) {
  let elapsed = 0;
  t.mock.method(performance, 'now', () => elapsed);
  t.mock.timers.enable({ apis: ['setInterval'] });
  const element = { hidden: true, textContent: '' };
  t.after(() => drawClock(element, { turn: null }));
  return {
    element,
    wait(milliseconds) {
      elapsed += milliseconds;
      t.mock.timers.tick(milliseconds);
    },
  };
}

const running = (remaining) => ({ turn: { remaining }, resumeChoice: false });

test('the clock counts down from the time received, whatever the date of the phone', (t) => {
  const { element, wait } = openPage(t);
  drawClock(element, running(30_000));
  assert.deepEqual([element.hidden, element.textContent], [false, 30]);

  t.mock.method(Date, 'now', () => Date.UTC(2040, 0));
  wait(1_200);
  assert.equal(element.textContent, 29);
  wait(60_000);
  assert.equal(element.textContent, 0);
});

test('after reconnecting, the clock goes on from what the server says is left', (t) => {
  const { element, wait } = openPage(t);
  drawClock(element, running(30_000));
  wait(2_000);
  drawClock(element, running(12_000));
  assert.equal(element.textContent, 12);
  wait(1_000);
  assert.equal(element.textContent, 11);
});

test('no time is shown while the Host has yet to choose "Continuar"', (t) => {
  const { element } = openPage(t);
  drawClock(element, { ...running(30_000), resumeChoice: true });
  assert.equal(element.hidden, true);
});

test('two clocks of the same page run together, and stopping one leaves the other', (t) => {
  const { element, wait } = openPage(t);
  const other = { hidden: true, textContent: '' };
  t.after(() => drawClock(other, { turn: null }));
  drawClock(element, running(30_000));
  drawClock(other, running(30_000));
  wait(2_000);
  assert.deepEqual([element.textContent, other.textContent], [28, 28]);

  drawClock(other, { turn: null });
  wait(1_000);
  assert.deepEqual([element.textContent, other.hidden], [27, true]);
});
