/** @file Keeping the phone's screen on, with the browser simulated. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setImmediate as settle } from 'node:timers/promises';

import { createScreenKeeper } from '../public/player/screen-keeper.js';

/** Stands for the browser: it lets the screen go when the page is hidden. */
function simulatePhone() {
  const locks = [];
  const phone = {
    isRefusing: false,
    page: Object.assign(new EventTarget(), { visibilityState: 'visible' }),
    wakeLock: {
      async request(type) {
        assert.equal(type, 'screen');
        if (phone.isRefusing) throw new DOMException('Refused', 'NotAllowedError');
        const lock = {
          released: false,
          async release() {
            lock.released = true;
          },
        };
        locks.push(lock);
        return lock;
      },
    },
    locksHeld: () => locks.filter(({ released }) => !released).length,
    show(visibilityState) {
      phone.page.visibilityState = visibilityState;
      if (visibilityState === 'hidden') for (const lock of locks) lock.released = true;
      phone.page.dispatchEvent(new Event('visibilitychange'));
    },
  };
  return phone;
}

test('the screen stays on from joining the Room until the place is lost', async () => {
  const phone = simulatePhone();
  const keeper = createScreenKeeper(phone.wakeLock, phone.page, () => {});
  keeper.update(false);
  await settle();
  assert.equal(phone.locksHeld(), 0);

  // Views keep arriving, and one request is enough.
  keeper.update(true);
  keeper.update(true);
  await settle();
  keeper.update(true);
  await settle();
  assert.equal(phone.locksHeld(), 1);

  keeper.update(false);
  await settle();
  assert.equal(phone.locksHeld(), 0);
});

test('the screen is kept on again when the page comes back', async () => {
  const phone = simulatePhone();
  const keeper = createScreenKeeper(phone.wakeLock, phone.page, () => {});
  keeper.update(true);
  await settle();
  phone.show('hidden');
  // A view that arrives meanwhile asks for nothing: the browser would refuse.
  keeper.update(true);
  await settle();
  assert.equal(phone.locksHeld(), 0);

  phone.show('visible');
  await settle();
  assert.equal(phone.locksHeld(), 1);
});

test('a refusal shows the tip until a tap or a return gets the screen kept on', async () => {
  const phone = simulatePhone();
  let isTipShown = null;
  const keeper = createScreenKeeper(phone.wakeLock, phone.page, (isNeeded) => {
    isTipShown = isNeeded;
  });
  keeper.update(false);
  assert.equal(isTipShown, false);
  phone.isRefusing = true;
  keeper.update(true);
  await settle();
  assert.equal(isTipShown, true);

  phone.isRefusing = false;
  phone.page.dispatchEvent(new Event('click'));
  await settle();
  assert.deepEqual([isTipShown, phone.locksHeld()], [false, 1]);

  phone.isRefusing = true;
  phone.show('hidden');
  phone.show('visible');
  await settle();
  assert.equal(isTipShown, true);
  keeper.update(false);
  assert.equal(isTipShown, false);
});

test('without support, the tip is shown to who is about to join, and nothing else changes', () => {
  const { page } = simulatePhone();
  const tips = [];
  const keeper = createScreenKeeper(undefined, page, (isNeeded) => tips.push(isNeeded));
  keeper.update(false);
  keeper.update(true);
  page.dispatchEvent(new Event('visibilitychange'));
  page.dispatchEvent(new Event('click'));
  assert.deepEqual(tips, [true, false]);
});
