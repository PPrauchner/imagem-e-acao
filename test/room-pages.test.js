/** @file What the pages do inside a Room, with the browser simulated. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { receiveViews, sendHostAction, sendPlayerAction } from '../public/common/connection.js';
import { keepHostKey, loadHostKey } from '../public/shared/host-key.js';
import { loadToken, saveToken } from '../public/player/identity.js';

/**
 * Puts in place what the browser offers a page.
 *
 * @param {string} path - The address of the page, after the host.
 * @returns {{opened: object[], warning: {hidden: boolean}, goTo: (path: string) => void}} The
 *   connections opened so far, the warning of the page and how to open another address.
 */
function simulateBrowser(path) {
  const opened = [];
  globalThis.WebSocket = class {
    static OPEN = 1;
    readyState = 1;
    sent = [];

    constructor(url) {
      this.url = String(url);
      opened.push(this);
    }

    send(text) {
      this.sent.push(text);
    }

    close() {
      this.readyState = 3;
    }
  };
  const warning = { hidden: true };
  globalThis.document = Object.assign(new EventTarget(), {
    visibilityState: 'visible',
    querySelector: () => warning,
  });
  const stored = new Map();
  globalThis.localStorage = {
    getItem: (key) => stored.get(key) ?? null,
    setItem: (key, value) => stored.set(key, value),
  };
  const goTo = (address) => {
    globalThis.location = new URL(address, 'https://jogo.test');
    location.replace = goTo;
  };
  globalThis.history = { replaceState: (_state, _title, address) => goTo(address) };
  goTo(path);
  return { opened, warning, goTo };
}

test('a page in a Room receives its views and gives signs of life', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  const { opened } = simulateBrowser('/sala/bcdf');
  const views = [];
  t.after(receiveViews('secret', (view) => views.push(view)));
  const [socket] = opened;
  assert.equal(socket.url, 'wss://jogo.test/api/rooms/BCDF/connection?token=secret');

  socket.onopen();
  socket.onmessage({ data: '{"players":[]}' });
  for (let beat = 0; beat < 4; beat++) {
    t.mock.timers.tick(5_000);
    socket.onmessage({ data: 'pong' });
  }
  assert.deepEqual(views, [{ players: [] }]);
  assert.deepEqual(socket.sent, Array(4).fill('ping'));
  assert.equal(opened.length, 1);
});

test('a page whose connection drops warns and connects again', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  const { opened, warning } = simulateBrowser('/sala/BCDF');
  t.after(receiveViews(null, () => {}));
  opened[0].onopen();
  opened[0].onclose({ code: 1006 });
  assert.equal(warning.hidden, false);

  t.mock.timers.tick(3_000);
  assert.equal(opened.length, 2);
  opened[1].onopen();
  assert.equal(warning.hidden, true);

  // And when nothing says that it dropped, the silence does.
  t.mock.timers.tick(12_000);
  assert.equal(opened.length, 3);
});

test('a page of a Room that does not exist goes back to the start, which says so', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  const { opened } = simulateBrowser('/sala/AAAA');
  t.after(receiveViews(null, () => {}));
  opened[0].onclose({ code: 4404 });
  assert.equal(location.pathname + location.search, '/?inexistente=AAAA');
  t.mock.timers.tick(60_000);
  assert.equal(opened.length, 1);
});

test('the key leaves the address bar as soon as it is kept, and goes with the actions', async (t) => {
  const { goTo } = simulateBrowser('/tela/BCDF#the-key');
  keepHostKey();
  assert.equal(location.href, 'https://jogo.test/tela/BCDF');
  // Opening it again without the key does not lose it.
  keepHostKey();
  assert.equal(loadHostKey(), 'the-key');

  const sent = [];
  t.mock.method(globalThis, 'fetch', async (path, { headers }) => {
    sent.push([path, headers['x-host-key'] ?? headers['x-player-token']]);
    return Response.json({ accepted: true });
  });
  await sendHostAction({}, { type: 'start-match' }, loadHostKey());
  await sendPlayerAction({}, { type: 'rename' }, 'a-token');
  assert.deepEqual(sent, [
    ['/api/rooms/BCDF/host/actions', 'the-key'],
    ['/api/rooms/BCDF/actions', 'a-token'],
  ]);

  goTo('/tela/GHJK');
  assert.equal(loadHostKey(), null);
});

test('the phone keeps one identity for each Room', () => {
  const { goTo } = simulateBrowser('/sala/BCDF');
  saveToken('first');
  goTo('/sala/GHJK');
  assert.equal(loadToken(), null);
  saveToken('second');
  goTo('/sala/bcdf/');
  assert.equal(loadToken(), 'first');
});
