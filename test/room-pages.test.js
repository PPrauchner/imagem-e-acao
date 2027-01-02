/** @file What the pages do inside a Room, with the browser simulated. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { receiveViews, sendHostAction, sendPlayerAction } from '../public/common/connection.js';
import { keepHostKey, loadHostKey, sharedScreenLink } from '../public/common/host-key.js';
import { createKeyQr } from '../public/common/key-qr.js';
import { drawRoomExpiry } from '../public/shared/room-expiry.js';
import { loadToken, saveToken } from '../public/player/identity.js';

/**
 * Puts in place what the browser offers a page.
 *
 * @param {string} path - The address of the page, after the host.
 * @returns {{opened: object[], warning: {hidden: boolean}, elements: Record<string,
 *   {hidden: boolean}>, goTo: (path: string) => void}} The connections opened so far, the warning
 *   and the other parts of the page by selector, and how to open another address.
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
  const elements = {
    '#connection-warning': { hidden: true },
    '#room-over': { hidden: true },
    main: { hidden: false },
  };
  const warning = elements['#connection-warning'];
  globalThis.document = Object.assign(new EventTarget(), {
    visibilityState: 'visible',
    querySelector: (selector) => elements[selector],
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
  return { opened, warning, elements, goTo };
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

test('an open page whose Room is over says so and stops connecting', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  // The second one was locked at the end, and only hears about it when it connects again.
  for (const isLocked of [false, true]) {
    const { opened, warning, elements } = simulateBrowser('/sala/BCDF');
    t.after(receiveViews('secret', () => {}));
    opened[0].onopen();
    opened[0].onmessage({ data: '{"players":[]}' });
    if (isLocked) {
      opened[0].onclose({ code: 1006 });
      t.mock.timers.tick(3_000);
    }
    opened.at(-1).onclose({ code: 4404 });
    assert.equal(location.pathname, '/sala/BCDF');
    assert.equal(elements['#room-over'].hidden, false);
    assert.equal(elements.main.hidden, true);
    assert.equal(warning.hidden, true);

    const attempts = opened.length;
    t.mock.timers.tick(60_000);
    document.dispatchEvent(new Event('visibilitychange'));
    assert.equal(opened.length, attempts);
  }
});

test('the shared screen tells the Host when the Room is erased, by the clock of the device', (t) => {
  t.mock.method(Date, 'now', () => new Date(2027, 0, 1, 20, 5).getTime());
  const element = { hidden: true, textContent: '' };
  drawRoomExpiry(element, { expiresIn: 6 * 60 * 60 * 1000 });
  assert.equal(element.hidden, false);
  assert.equal(element.textContent, 'Sem uso, a Sala será apagada às 02:05.');

  // The server of the local network erases nothing.
  drawRoomExpiry(element, { expiresIn: null });
  assert.equal(element.hidden, true);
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

test('the phone that reads the QR code keeps the key and the place of its Player', () => {
  const { goTo } = simulateBrowser('/sala/BCDF');
  saveToken('a-token');
  goTo('/sala/BCDF#the-key');
  keepHostKey();
  assert.equal(location.href, 'https://jogo.test/sala/BCDF');
  assert.equal(loadHostKey(), 'the-key');
  assert.equal(loadToken(), 'a-token');

  // And from it the Host opens the shared screen in another device.
  const link = sharedScreenLink();
  const { goTo: goToOnNotebook } = simulateBrowser('/');
  goToOnNotebook(link);
  assert.equal(location.pathname, '/tela/BCDF');
  keepHostKey();
  assert.equal(loadHostKey(), 'the-key');
});

/** The dialog of a page, with the QR code of the phone in it. */
function openKeyQr() {
  const picture = { innerHTML: '' };
  const dialog = Object.assign(new EventTarget(), {
    open: false,
    showModal() {
      this.open = true;
    },
    close() {
      this.open = false;
      this.dispatchEvent(new Event('close'));
    },
  });
  return { dialog, picture, keyQr: createKeyQr(dialog, picture, 'phone-qr.svg') };
}

test('the QR code with the key shows only when asked and goes away by itself', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  simulateBrowser('/tela/BCDF#the-key');
  keepHostKey();
  const asked = [];
  t.mock.method(globalThis, 'fetch', async (path, { headers }) => {
    asked.push([path, headers['x-host-key']]);
    return new Response('<svg/>');
  });
  const { dialog, picture, keyQr } = openKeyQr();
  assert.deepEqual([dialog.open, asked.length], [false, 0]);

  assert.equal(await keyQr.show(), null);
  assert.deepEqual(asked, [['/api/rooms/BCDF/host/phone-qr.svg', 'the-key']]);
  assert.deepEqual([dialog.open, picture.innerHTML], [true, '<svg/>']);
  t.mock.timers.tick(15_000);
  assert.deepEqual([dialog.open, picture.innerHTML], [false, '']);

  // Closed by hand and asked again, it stays for the whole time again.
  await keyQr.show();
  t.mock.timers.tick(10_000);
  dialog.close();
  assert.equal(picture.innerHTML, '');
  await keyQr.show();
  t.mock.timers.tick(10_000);
  assert.equal(dialog.open, true);
});

test('when the QR code with the key cannot be shown, the page says why', async (t) => {
  simulateBrowser('/tela/BCDF');
  const { dialog, keyQr } = openKeyQr();
  const message = 'Só quem criou a Sala controla o jogo.';
  const { mock } = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ accepted: false, message }, { status: 403 }),
  );
  assert.equal(await keyQr.show(), message);
  mock.mockImplementation(async () => {
    throw new TypeError('offline');
  });
  assert.equal(await keyQr.show(), 'Sem conexão com o jogo. Confira a rede.');
  assert.equal(dialog.open, false);
});
