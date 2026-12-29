/** @file The alarm of the shared screen, with the sound of the browser simulated. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createAlarm, hasTimeRunOut } from '../public/shared/alarm.js';

/** @param {string} phase @param {object} [others] */
const at = (phase, others) => ({ moment: { turn: 3, phase, allPlay: false, ...others } });

test('the alarm is due when the time that was running is up', () => {
  assert.equal(hasTimeRunOut(at('time-running'), at('awaiting-result')), true);
  const challenge = { allPlay: true };
  assert.equal(
    hasTimeRunOut(at('time-running', challenge), at('awaiting-result', challenge)),
    true,
  );
});

test('the alarm is not due otherwise', () => {
  const timeUp = at('awaiting-result');
  // The page was opened, or received the same view again, with the time already up.
  assert.equal(hasTimeRunOut(null, timeUp), false);
  assert.equal(hasTimeRunOut(timeUp, timeUp), false);
  // "Acertaram!" stopped the time.
  assert.equal(hasTimeRunOut(at('time-running'), at('awaiting-movement-roll')), false);
  // The page was away and came back in another Turn or challenge.
  assert.equal(hasTimeRunOut(at('time-running', { turn: 2 }), timeUp), false);
  assert.equal(hasTimeRunOut(at('time-running'), at('awaiting-result', { allPlay: true })), false);
});

/** Stands for the browser's sound: blocked until it is resumed. */
function simulateSound() {
  const beeps = [];
  const node = { connect: (next) => next };
  const contexts = [];
  class FakeAudioContext extends EventTarget {
    state = 'suspended';
    currentTime = 10;
    destination = node;

    constructor() {
      super();
      contexts.push(this);
    }

    async resume() {
      this.change('running');
    }

    change(state) {
      this.state = state;
      this.dispatchEvent(new Event('statechange'));
    }

    createGain() {
      const gain = { setValueAtTime() {}, exponentialRampToValueAtTime() {} };
      return { ...node, gain };
    }

    createOscillator() {
      return { ...node, frequency: {}, start: (time) => beeps.push(time), stop() {} };
    }
  }
  return { beeps, contexts, FakeAudioContext };
}

test('the alarm is silent until the sound is turned on, and then rings', async () => {
  const { beeps, FakeAudioContext } = simulateSound();
  const alarm = createAlarm(FakeAudioContext, () => {});
  alarm.ring();
  assert.deepEqual([alarm.isOn(), beeps.length], [false, 0]);

  await alarm.turnOn();
  assert.equal(alarm.isOn(), true);
  alarm.ring();
  assert.ok(beeps.length > 0);
});

test('the page is told when the browser takes the sound away, and can turn it on again', async () => {
  const { contexts, FakeAudioContext } = simulateSound();
  const states = [];
  const alarm = createAlarm(FakeAudioContext, () => states.push(alarm.isOn()));
  await alarm.turnOn();
  contexts[0].change('suspended');
  await alarm.turnOn();
  assert.deepEqual(states, [true, false, true]);
  assert.equal(contexts.length, 1);
});
