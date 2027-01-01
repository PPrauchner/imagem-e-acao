/** @file The part of the pages that keeps them connected, with the browser simulated. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { receiveViews } from '../public/common/connection.js';

/**
 * Puts in place what the browser offers the page.
 *
 * @returns {{opened: object[], becomes: (visibility: 'visible' | 'hidden') => void}} The
 *   event streams opened so far, and how to lock and unlock the phone.
 */
function simulateBrowser() {
  const opened = [];
  class FakeEventSource extends EventTarget {
    closed = false;

    constructor(url) {
      super();
      this.url = url;
      opened.push(this);
    }

    close() {
      this.closed = true;
    }
  }
  const page = new EventTarget();
  const warning = { hidden: true };
  page.visibilityState = 'visible';
  page.querySelector = () => warning;

  globalThis.location = new URL('http://localhost:4747/');
  globalThis.document = page;
  globalThis.EventSource = FakeEventSource;
  return {
    opened,
    becomes(visibility) {
      page.visibilityState = visibility;
      page.dispatchEvent(new Event('visibilitychange'));
    },
  };
}

test('the page reconnects, as the same Player, when it becomes visible again', (t) => {
  const { opened, becomes } = simulateBrowser();
  const views = [];
  t.after(receiveViews('secret', (view) => views.push(view)));

  becomes('hidden');
  assert.equal(opened.length, 1);
  becomes('visible');
  assert.deepEqual(opened.map(({ url }) => url), Array(2).fill('/api/events?token=secret'));
  assert.deepEqual(opened.map(({ closed }) => closed), [true, false]);

  opened[1].onmessage({ data: '{"players":[]}' });
  assert.deepEqual(views, [{ players: [] }]);
});

test('a connection the page closed does not come back when it becomes visible', (t) => {
  const { opened, becomes } = simulateBrowser();
  // What happens on joining: the connection of the guest gives way to the Player's.
  receiveViews(null, () => {})();
  t.after(receiveViews('secret', () => {}));

  becomes('hidden');
  becomes('visible');
  assert.deepEqual(
    opened.filter(({ closed }) => !closed).map(({ url }) => url),
    ['/api/events?token=secret'],
  );
});
