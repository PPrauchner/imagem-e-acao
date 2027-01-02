/** @file What the pages do inside a Room, with the browser simulated. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { receiveViews, sendHostAction, sendPlayerAction } from '../public/common/connection.js';
import { keepHostKey, loadHostKey, sharedScreenLink } from '../public/common/host-key.js';
import { createKeyQr } from '../public/common/key-qr.js';
import { findOpenRooms } from '../public/home/open-rooms.js';
import { drawRoomExpiry } from '../public/shared/room-expiry.js';
import { loadToken, saveToken } from '../public/player/identity.js';

/**
 * Puts in place what the browser offers a page.
 *
 * @param {string} path - The address of the page, after the host.
 * @returns {{opened: object[], warning: {hidden: boolean}, elements: Record<string,
 *   {hidden: boolean}>, goTo: (path: string) => void, becomes: (visibility: 'visible' |
 *   'hidden') => void, unlock: () => void}} The connections opened so far, the warning and the
 *   other parts of the page by selector, how to open another address, how to lock and unlock the
 *   phone, and how to do both.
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
    '#room-over-title': {},
    '#room-over-reason': {},
    main: { hidden: false },
  };
  const warning = elements['#connection-warning'];
  globalThis.document = Object.assign(new EventTarget(), {
    visibilityState: 'visible',
    querySelector: (selector) => elements[selector],
  });
  // As in the browser, what is stored are its own properties, and the methods are not.
  globalThis.localStorage = Object.create({
    getItem(key) {
      return this[key] ?? null;
    },
    setItem(key, value) {
      this[key] = value;
    },
    removeItem(key) {
      delete this[key];
    },
  });
  const goTo = (address) => {
    globalThis.location = new URL(address, 'https://jogo.test');
    location.replace = goTo;
  };
  globalThis.history = { replaceState: (_state, _title, address) => goTo(address) };
  const becomes = (visibility) => {
    document.visibilityState = visibility;
    document.dispatchEvent(new Event('visibilitychange'));
  };
  goTo(path);
  const unlock = () => {
    becomes('hidden');
    becomes('visible');
  };
  return { opened, warning, elements, goTo, becomes, unlock };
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

/** Takes the network away from the device. */
const simulateOffline = (t) => {
  Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
  t.after(() => delete navigator.onLine);
};

/** Lets the page hear an answer that is ready. */
const settle = async () => {
  for (let turn = 0; turn < 10; turn++) await new Promise(setImmediate);
};

test('a page without connection says why, and comes back by itself when the reason passes', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  const limit = 'O limite gratuito de hoje acabou. O jogo volta às 21h.';
  for (const [answer, text, delay] of [
    [async () => new Response('Error 1027', { status: 429 }), limit, 30_000],
    [
      async () => Response.json({ accepted: false, reason: 'daily-limit' }, { status: 503 }),
      limit,
      30_000,
    ],
    [
      async () => {
        simulateOffline(t);
        throw new TypeError('Failed to fetch');
      },
      'Sem internet. Confira a conexão deste aparelho.',
      3_000,
    ],
    [
      async () => Response.json({ player: false, host: false }),
      'Sem conexão com o jogo. Tentando de novo...',
      3_000,
    ],
  ]) {
    const { opened, warning } = simulateBrowser('/tela/BCDF');
    t.mock.method(globalThis, 'fetch', answer);
    const disconnect = receiveViews(null, () => {});
    // It never opened: this is all the browser tells.
    opened[0].onclose({ code: 1006 });
    await settle();
    assert.deepEqual([warning.hidden, warning.textContent], [false, text]);

    t.mock.timers.tick(delay - 1);
    assert.equal(opened.length, 1, text);
    t.mock.timers.tick(1);
    assert.equal(opened.length, 2, text);
    // The warning stays as it is during the try.
    assert.deepEqual([warning.hidden, warning.textContent], [false, text]);
    opened[1].onopen();
    assert.equal(warning.hidden, true);
    disconnect();
  }
});

test('a page that finds out why too late keeps what it already knows', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  const { opened, warning } = simulateBrowser('/sala/BCDF');
  let answer;
  t.mock.method(globalThis, 'fetch', () => new Promise((resolve) => {
    answer = resolve;
  }));
  t.after(receiveViews(null, () => {}));
  opened[0].onclose({ code: 1006 });
  t.mock.timers.tick(3_000);
  opened[1].onopen();
  answer(new Response('', { status: 429 }));
  await settle();
  assert.equal(warning.hidden, true);
  t.mock.timers.tick(5_000);
  opened[1].onmessage({ data: 'pong' });
  t.mock.timers.tick(11_000);
  assert.equal(opened.length, 2);
});

test('a page of a blocked network shows until when, and goes on trying', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  const { opened, warning } = simulateBrowser('/sala/BCDF');
  t.after(receiveViews(null, () => {}));
  const reason = 'Muitos códigos errados nesta rede. Tente de novo em 7 minutos.';
  opened[0].onopen();
  opened[0].onclose({ code: 4429, reason });
  assert.deepEqual([warning.hidden, warning.textContent], [false, reason]);
  assert.equal(location.pathname, '/sala/BCDF');

  t.mock.timers.tick(30_000);
  assert.equal(opened.length, 2);
  opened[1].onopen();
  assert.equal(warning.hidden, true);
});

test('a page that knows why it is out keeps saying so, and asks only once for each drop', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  const { opened, warning } = simulateBrowser('/sala/BCDF');
  const { mock } = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ player: false, host: false }),
  );
  t.after(receiveViews(null, () => {}));
  const reason = 'Muitos códigos errados nesta rede. Tente de novo em 7 minutos.';
  opened[0].onopen();
  opened[0].onclose({ code: 4429, reason });
  t.mock.timers.tick(30_000);
  // The server answers this network, and the new connection is still on the way.
  await settle();
  assert.equal(opened.length, 2);
  assert.deepEqual([warning.hidden, warning.textContent], [false, reason]);
  assert.equal(mock.callCount(), 0);

  for (const drops of [1, 2, 3]) {
    opened.at(-1).onclose({ code: 1006 });
    t.mock.timers.tick(3_000);
    await settle();
    assert.equal(mock.callCount(), drops);
  }
});

test('the browser with the key tells the Room whose it is when it connects', (t) => {
  const { opened } = simulateBrowser('/tela/BCDF#the-key');
  keepHostKey();
  t.after(receiveViews(null, () => {}));
  assert.equal(opened[0].url, 'wss://jogo.test/api/rooms/BCDF/connection?hostKey=the-key');
});

test('an unlocked phone checks the connection, and keeps the one that answers', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  const { opened, warning, unlock } = simulateBrowser('/sala/BCDF');
  t.after(receiveViews(null, () => {}));
  opened[0].onopen();

  unlock();
  assert.deepEqual(opened[0].sent, ['ping']);
  opened[0].onmessage({ data: 'pong' });
  t.mock.timers.tick(4_000);
  assert.equal(opened.length, 1);

  // Dead, although it still looks open: nothing answers.
  unlock();
  t.mock.timers.tick(3_000);
  assert.equal(opened.length, 2);
  assert.equal(warning.hidden, false);
  opened[1].onopen();
  assert.equal(warning.hidden, true);
});

test('an unlocked phone whose connection closed meanwhile reconnects at once', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  const { opened, unlock } = simulateBrowser('/sala/BCDF');
  t.after(receiveViews(null, () => {}));
  opened[0].onopen();
  opened[0].close();

  unlock();
  assert.equal(opened.length, 2);
});

test('a phone that slept reconnects at once, because its countdown stopped', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  const { opened, unlock } = simulateBrowser('/sala/BCDF');
  t.after(receiveViews(null, () => {}));
  opened[0].onopen();

  // The date goes on during the sleep, and the steady timer of the page does not.
  const wokeAt = Date.now() + 8_000;
  t.mock.method(Date, 'now', () => wokeAt);
  unlock();
  assert.equal(opened.length, 2);

  // Without another sleep, the new connection only needs to answer.
  opened[1].onopen();
  unlock();
  assert.equal(opened.length, 2);
});

test('the page whose connection closed reconnects, as the same Player, only when it becomes visible again', (t) => {
  const { opened, becomes } = simulateBrowser('/sala/BCDF');
  const views = [];
  t.after(receiveViews('secret', (view) => views.push(view)));

  becomes('hidden');
  opened[0].close();
  assert.equal(opened.length, 1);
  becomes('visible');
  assert.deepEqual(opened.map(({ readyState }) => readyState), [3, 1]);
  assert.match(opened[1].url, /\?token=secret$/);

  opened[1].onmessage({ data: '{"players":[]}' });
  assert.deepEqual(views, [{ players: [] }]);
});

test('a connection the page closed does not come back when it becomes visible', (t) => {
  const { opened, becomes } = simulateBrowser('/sala/BCDF');
  // What happens on joining: the connection of the guest gives way to the Player's.
  receiveViews(null, () => {})();
  t.after(receiveViews('secret', () => {}));

  becomes('hidden');
  becomes('visible');
  const open = opened.filter(({ readyState }) => readyState === 1);
  assert.equal(open.length, 1);
  assert.match(open[0].url, /\?token=secret$/);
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

test('an open page whose Room was ended by a publication says so and stops connecting', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  // The second one was opened after the end.
  for (const wasInRoom of [true, false]) {
    const { opened, elements } = simulateBrowser('/sala/BCDF');
    t.after(receiveViews('secret', () => {}));
    if (wasInRoom) opened[0].onmessage({ data: '{"players":[]}' });
    opened[0].onclose({ code: 4410 });
    assert.equal(location.pathname, '/sala/BCDF');
    assert.equal(elements['#room-over'].hidden, false);
    assert.equal(elements['#room-over-title'].textContent, 'O jogo foi atualizado');
    assert.equal(elements['#room-over-reason'].textContent, 'Crie uma nova Sala.');
    assert.equal(elements.main.hidden, true);

    t.mock.timers.tick(60_000);
    assert.equal(opened.length, 1);
  }
});

test('a page of the version before reloads itself, once, and keeps the identity', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  const { opened } = simulateBrowser('/sala/BCDF');
  saveToken('secret');
  const reload = t.mock.fn();
  location.reload = reload;
  const drawn = [];
  const receive = (version) =>
    opened.at(-1).onmessage({ data: JSON.stringify({ version, players: [] }) });
  t.after(receiveViews(loadToken(), ({ version }) => drawn.push(version)));
  receive('before');
  receive('before');
  assert.equal(reload.mock.callCount(), 0);

  opened[0].onclose({ code: 1006 });
  t.mock.timers.tick(3_000);
  receive('after');
  // The page is still there until the browser leaves it.
  t.mock.timers.tick(60_000);
  assert.equal(reload.mock.callCount(), 1);
  assert.deepEqual(drawn, ['before', 'before']);
  assert.equal(opened.length, 2);

  // What the browser does on reloading.
  t.after(receiveViews(loadToken(), ({ version }) => drawn.push(version)));
  assert.match(opened[2].url, /\?token=secret$/);
  receive('after');
  assert.equal(reload.mock.callCount(), 1);
  assert.equal(drawn.at(-1), 'after');
});

test('the shared screen tells the Host when the Room is erased, by the clock of the device', (t) => {
  t.mock.method(Date, 'now', () => new Date(2027, 0, 1, 20, 5).getTime());
  const element = { textContent: '' };
  drawRoomExpiry(element, { expiresIn: 6 * 60 * 60 * 1000 });
  assert.equal(element.textContent, 'Sem uso, a Sala será apagada às 02:05.');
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
  simulateOffline(t);
  mock.mockImplementation(async () => {
    throw new TypeError('offline');
  });
  assert.equal(await keyQr.show(), 'Sem internet. Confira a conexão deste aparelho.');
  assert.equal(dialog.open, false);
});

/**
 * Leaves in the browser a place as a Player in BCDF and in GHJK, and the key of GHJK and KMNP.
 */
function simulateSavedRooms() {
  const { goTo } = simulateBrowser('/sala/BCDF');
  saveToken('ana');
  goTo('/sala/GHJK');
  saveToken('bia');
  goTo('/tela/GHJK#key-of-ghjk');
  keepHostKey();
  goTo('/tela/KMNP#key-of-kmnp');
  keepHostKey();
  localStorage.setItem('something-else', 'x');
  goTo('/');
}

test('the start offers the open Rooms of this browser and forgets the others', async (t) => {
  simulateSavedRooms();
  let sent = {};
  t.mock.method(globalThis, 'fetch', async (path, { headers }) => {
    sent[path] = headers;
    // The place in GHJK went to another phone, and KMNP is over.
    return Response.json({ player: path.includes('BCDF'), host: path.includes('GHJK') });
  });

  const open = [
    { code: 'BCDF', player: true, host: false },
    { code: 'GHJK', player: false, host: true },
  ];
  assert.deepEqual(await findOpenRooms(), open);
  // Each Room only hears about its own identity.
  assert.deepEqual(sent, {
    '/api/rooms/BCDF/identity': { 'x-player-token': 'ana' },
    '/api/rooms/GHJK/identity': { 'x-player-token': 'bia', 'x-host-key': 'key-of-ghjk' },
    '/api/rooms/KMNP/identity': { 'x-host-key': 'key-of-kmnp' },
  });

  sent = {};
  assert.deepEqual(await findOpenRooms(), open);
  assert.deepEqual(Object.keys(sent), ['/api/rooms/BCDF/identity', '/api/rooms/GHJK/identity']);
});

test('when the server does not answer, the start offers what this browser has and forgets nothing', async (t) => {
  simulateSavedRooms();
  const answers = [
    async () => Promise.reject(new TypeError('no network')),
    async () => new Response('<p>limit</p>', { status: 429 }),
  ];
  for (const answer of answers) {
    t.mock.method(globalThis, 'fetch', answer);
    assert.deepEqual(await findOpenRooms(), [
      { code: 'BCDF', player: true, host: false },
      { code: 'GHJK', player: true, host: true },
      { code: 'KMNP', player: false, host: true },
    ]);
  }
});
