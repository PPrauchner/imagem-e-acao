/**
 * @file Test point 2, the running Worker, with simulated clients really connected. Each
 * test uses Rooms of its own.
 */
import assert from 'node:assert/strict';
import { get } from 'node:http';
import { after, before, describe, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';

import { qrSvg } from '../src/qrcode.js';
import { connect, startRooms } from './support/rooms.js';

const PREPARATION = { turn: 0, phase: 'preparation', allPlay: false };

/** The one of the notebook, as `npm start` would tell it. */
const LAN_ADDRESS = '192.168.0.10';

/** Above the time the local runtime waits before hibernating an idle Room. */
const IDLE_TIME = 15_000;

/** @param {string} name @returns {object} What a phone sends to join. */
const joinAs = (name) => ({ type: 'join', ...PREPARATION, name });

let rooms;

before(async () => {
  rooms = await startRooms({ lanAddress: LAN_ADDRESS });
});

after(() => rooms?.close());

/** Requests a path by another address of the same computer, which `fetch` does not let us set. */
function getAs(host, path) {
  return new Promise((resolve, reject) => {
    get(rooms.origin + path, { headers: { host } }, async (response) => {
      const text = (await response.toArray()).join('');
      resolve({ type: response.headers['content-type'], text });
    }).on('error', reject);
  });
}

describe('the Rooms', { concurrency: true, timeout: 60_000 }, () => {
  test('whoever joins a Room appears on the shared screen and on the other phones', async (t) => {
    const { code } = await rooms.createRoom();
    const sharedScreen = connect(t, rooms, code);
    const otherPhone = connect(t, rooms, code);
    assert.deepEqual((await sharedScreen.next()).players, []);
    await otherPhone.next();

    const { status, body } = await rooms.act(code, joinAs('Ana'));
    assert.equal(status, 200);

    const players = [{ id: 'p1', name: 'Ana' }];
    assert.deepEqual((await sharedScreen.next()).players, players);
    assert.deepEqual((await otherPhone.next()).players, players);
    const ownPhone = await connect(t, rooms, code, body.token).next();
    assert.deepEqual(ownPhone.me, players[0]);
  });

  test('each connection first receives the complete state', async (t) => {
    const { code } = await rooms.createRoom();
    for (const name of ['Ana', 'Beto']) await rooms.act(code, joinAs(name));
    const { expiresIn, version, ...view } = await connect(t, rooms, code).next();
    assert.ok(expiresIn > 0);
    assert.ok(version);
    assert.deepEqual(view, {
      moment: PREPARATION,
      matchPhase: 'preparation',
      winnerId: null,
      boardSize: 20,
      freeChoice: false,
      physicalDice: false,
      specialSpaces: [
        { type: 'advance-2', space: 4 },
        { type: 'all-play', space: 6 },
        { type: 'go-back-2', space: 8 },
        { type: 'advance-2', space: 12 },
        { type: 'all-play', space: 14 },
        { type: 'go-back-2', space: 17 },
      ],
      players: [{ id: 'p1', name: 'Ana' }, { id: 'p2', name: 'Beto' }],
      lastClaim: null,
      teams: [],
      absentPlayerIds: [],
      startObstacle: 'Para iniciar, é preciso ter pelo menos 4 Jogadores.',
      turn: null,
      lastResult: null,
      correction: null,
      me: null,
    });
  });

  test('the Host, who also plays, draws and starts, and every screen shows whose turn it is', async (t) => {
    const { code, hostKey } = await rooms.createRoom();
    const tokens = [];
    for (const name of ['Anfitriã', 'Beto', 'Caio', 'Duda']) {
      tokens.push((await rooms.act(code, joinAs(name))).body.token);
    }
    const sharedScreen = connect(t, rooms, code);
    const hostPhone = connect(t, rooms, code, tokens[0]);
    assert.match((await sharedScreen.next()).startObstacle, /Sorteie/);
    await hostPhone.next();

    const draw = { type: 'draw-teams', ...PREPARATION };
    assert.equal((await rooms.actAsHost(code, draw, hostKey)).status, 200);
    const drawn = await sharedScreen.next();
    assert.equal(drawn.startObstacle, null);
    assert.equal(drawn.turn, null);
    for (const team of drawn.teams) {
      assert.deepEqual(Object.keys(team), ['id', 'name', 'color', 'icon', 'playerIds', 'position']);
    }
    await hostPhone.next();

    const start = { type: 'start-match', ...PREPARATION };
    assert.equal((await rooms.actAsHost(code, start, hostKey)).status, 200);
    const started = await sharedScreen.next();
    assert.equal(started.matchPhase, 'in-progress');
    assert.equal(started.startObstacle, null);
    assert.deepEqual(started.turn, {
      teamId: started.teams[0].id,
      performerId: started.teams[0].playerIds[0],
      category: null,
      card: null,
      cardSwapped: false,
      remaining: null,
    });
    // Each view is sent at its own instant, so the time left may differ.
    const { expiresIn: _onPhone, ...onPhone } = await hostPhone.next();
    const { expiresIn: _onScreen, ...onScreen } = started;
    assert.deepEqual(onPhone, { ...onScreen, me: { id: 'p1', name: 'Anfitriã' } });
  });

  test('a late action is ignored, and a nameless or forged registration is refused', async (t) => {
    const { code } = await rooms.createRoom();
    const late = await rooms.act(code, { ...joinAs('Ana'), turn: 3, phase: 'time-running' });
    assert.deepEqual([late.status, late.body.reason], [409, 'stale']);
    const unnamed = await rooms.act(code, joinAs(' '));
    assert.equal(unnamed.status, 422);
    assert.ok(unnamed.body.message);

    // The server says who is acting, and with which token.
    const { token } = (await rooms.act(code, joinAs('Ana'))).body;
    const forged = { ...joinAs('Eva'), actor: { kind: 'guest' }, token: 'chosen' };
    assert.equal((await rooms.act(code, forged, token)).status, 403);
    const { body } = await rooms.act(code, forged);
    assert.ok(body.token !== 'chosen');
    assert.equal((await connect(t, rooms, code, 'chosen').next()).me, null);
  });

  test('a code without a Room is refused with a clear answer, whatever it looks like', async (t) => {
    // The last one could be a Room, but nobody created it.
    for (const code of ['AAAA', 'bcdf', 'BCD', '%20', 'BBBB']) {
      assert.equal(await connect(t, rooms, code).closed, 4404, code);
      for (const act of [rooms.act, rooms.actAsHost]) {
        const { status, body } = await act(code, joinAs('Ana'));
        assert.equal(status, 404, code);
        assert.deepEqual(body, {
          accepted: false,
          reason: 'no-room',
          message: 'Esta Sala não existe ou já acabou. Confira o código.',
        });
      }
    }
  });

  test('only who has the key of the Room controls it', async (t) => {
    const { code, hostKey } = await rooms.createRoom();
    const sharedScreen = connect(t, rooms, code);
    await sharedScreen.next();
    const action = { type: 'choose-board-size', ...PREPARATION, size: 40 };

    for (const key of [undefined, 'made-up', code]) {
      const { status, body } = await rooms.actAsHost(code, action, key);
      assert.equal(status, 403);
      assert.equal(body.message, 'Só quem criou a Sala controla o jogo.');
    }
    // Nor does the page of a Player, even with the key.
    assert.equal((await rooms.act(code, action, hostKey)).status, 403);

    assert.equal((await rooms.actAsHost(code, action, hostKey)).status, 200);
    const { boardSize, specialSpaces } = await sharedScreen.next();
    assert.equal(boardSize, 40);
    assert.equal(specialSpaces.length, 12);
    assert.deepEqual(specialSpaces.at(-1), { type: 'go-back-2', space: 37 });

    const dice = { type: 'set-physical-dice', ...PREPARATION, enabled: true };
    const { token } = (await rooms.act(code, joinAs('Ana'))).body;
    assert.equal((await rooms.act(code, dice, token)).status, 403);
  });

  test('two Rooms at the same time neither see nor change each other', async (t) => {
    const [one, other] = await Promise.all([rooms.createRoom(), rooms.createRoom()]);
    assert.notEqual(one.code, other.code);
    assert.notEqual(one.hostKey, other.hostKey);
    const otherScreen = connect(t, rooms, other.code);
    await otherScreen.next();

    const ana = (await rooms.act(one.code, joinAs('Ana'))).body.token;
    const bia = (await rooms.act(other.code, joinAs('Bia'))).body.token;
    // The first thing the other Room hears about is its own Player.
    assert.deepEqual((await otherScreen.next()).players, [{ id: 'p1', name: 'Bia' }]);

    // Neither the token nor the key of a Room is worth anything in the other.
    const rename = { type: 'rename', ...PREPARATION, name: 'Caio' };
    assert.equal((await rooms.act(other.code, rename, ana)).status, 403);
    assert.equal((await connect(t, rooms, other.code, ana).next()).me, null);
    const removal = { type: 'remove-player', ...PREPARATION, playerId: 'p1' };
    assert.equal((await rooms.actAsHost(other.code, removal, one.hostKey)).status, 403);

    assert.equal((await rooms.actAsHost(one.code, removal, one.hostKey)).status, 200);
    assert.deepEqual((await connect(t, rooms, one.code, ana).next()).players, []);
    assert.equal((await connect(t, rooms, other.code, bia).next()).me.name, 'Bia');
  });

  test('"Sou eu" moves the place to another phone and everyone is told', async (t) => {
    const { code } = await rooms.createRoom();
    const first = (await rooms.act(code, joinAs('Ana'))).body.token;
    const phone = connect(t, rooms, code, first);
    const sharedScreen = connect(t, rooms, code);
    assert.equal((await phone.next()).me.name, 'Ana');
    await sharedScreen.next();

    assert.equal((await rooms.act(code, joinAs('ana'))).body.reason, 'name-in-use');
    const claim = { type: 'claim', ...PREPARATION, name: 'Ana' };
    const second = (await rooms.act(code, claim)).body.token;
    assert.notEqual(second, first);

    assert.equal((await phone.next()).me, null);
    assert.deepEqual((await sharedScreen.next()).lastClaim, { number: 1, name: 'Ana' });
    assert.equal((await connect(t, rooms, code, second).next()).me.name, 'Ana');
  });

  test('a browser is told what it still is in a Room', async () => {
    const { code, hostKey } = await rooms.createRoom();
    const { token } = (await rooms.act(code, joinAs('Ana'))).body;
    const other = await rooms.createRoom();

    for (const [sent, player, host] of [
      [{ token, hostKey }, true, true],
      [{ token }, true, false],
      [{ hostKey }, false, true],
      [{ token: hostKey, hostKey: other.hostKey }, false, false],
      [{}, false, false],
    ]) {
      assert.deepEqual(await rooms.identify(code, sent), { status: 200, body: { player, host } });
    }

    // After "Sou eu" in another phone, this one is nobody.
    await rooms.act(code, { type: 'claim', ...PREPARATION, name: 'Ana' });
    assert.equal((await rooms.identify(code, { token })).body.player, false);

    // The same as in a Room where it is nobody, so that the answer does not tell which codes exist.
    for (const missing of ['BBBB', 'AAAA', '%20']) {
      assert.deepEqual(
        await rooms.identify(missing, { token, hostKey }),
        { status: 200, body: { player: false, host: false } },
        missing,
      );
    }
  });

  test('neither the key nor a token is in any view', async (t) => {
    const { code, hostKey } = await rooms.createRoom();
    assert.ok(hostKey.length >= 32);
    const { token } = (await rooms.act(code, joinAs('Ana'))).body;
    for (const sent of [undefined, token, hostKey]) {
      const view = JSON.stringify(await connect(t, rooms, code, sent).next());
      assert.equal(view.includes(hostKey), false);
      assert.equal(view.includes(token), false);
    }
  });

  test('with the daily limit of the Rooms over, every answer says so', async () => {
    const { code } = await rooms.createRoom();
    const overQuota = { 'x-test-over-quota': 'yes' };
    for (const [path, method] of [
      ['', 'POST'],
      [`/${code}/actions`, 'POST'],
      [`/${code}/host/actions`, 'POST'],
      [`/${code}/identity`, 'GET'],
      [`/${code}/host/phone-qr.svg`, 'GET'],
    ]) {
      const response = await fetch(`${rooms.origin}/api/rooms${path}`, {
        method,
        headers: overQuota,
        ...(method === 'POST' && { body: '{}' }),
      });
      assert.equal(response.status, 503, path);
      assert.deepEqual(await response.json(), { accepted: false, reason: 'daily-limit' }, path);
    }
  });

  test('what is not an action is refused', async () => {
    const { code, hostKey } = await rooms.createRoom();
    const tooLong = { ...joinAs('Ana'), filler: 'x'.repeat(10_000) };
    for (const body of ['', 'not json', '[]', 'null', '"join"', tooLong]) {
      assert.equal((await rooms.act(code, body)).status, 400);
      assert.equal((await rooms.actAsHost(code, body, hostKey)).status, 400);
    }
    for (const path of ['/api/rooms', `/api/rooms/${code}/connection`, '/api/other', '/other', '/package.json', '/src/worker.js']) {
      assert.ok([404, 426].includes((await fetch(rooms.origin + path)).status), path);
    }
  });

  test('the state and the connections survive the hibernation of the Room', async (t) => {
    const { code, hostKey } = await rooms.createRoom();
    const { token } = (await rooms.act(code, joinAs('Ana'))).body;
    const phone = connect(t, rooms, code, token);
    const sharedScreen = connect(t, rooms, code);
    await phone.next();
    await sharedScreen.next();
    const starts = await rooms.countStarts(code);

    // The signs of life of the pages are answered without waking the Room.
    for (const end = Date.now() + IDLE_TIME; Date.now() < end; await sleep(3_000)) {
      phone.send('ping');
      assert.equal(await phone.next(), 'pong');
    }

    const action = { type: 'choose-board-size', ...PREPARATION, size: 30 };
    assert.equal((await rooms.actAsHost(code, action, hostKey)).status, 200);
    assert.equal(await rooms.countStarts(code), starts + 1);
    const view = await phone.next();
    assert.deepEqual(view.me, { id: 'p1', name: 'Ana' });
    assert.equal(view.boardSize, 30);
    assert.equal((await sharedScreen.next()).me, null);
  });

  test('link and QR code lead to this Room, by the network address when opened on the notebook', async () => {
    const { code } = await rooms.createRoom();
    const { port } = new URL(rooms.origin);
    for (const [openedAt, reachedAt] of [
      ['localhost', LAN_ADDRESS],
      ['127.0.0.1', LAN_ADDRESS],
      // Already an address the phones may reach.
      ['10.0.0.5', '10.0.0.5'],
    ]) {
      const host = `${openedAt}:${port}`;
      const link = `http://${reachedAt}:${port}/sala/${code}`;
      const answer = await getAs(host, `/api/rooms/${code}/link`);
      assert.deepEqual(JSON.parse(answer.text), { link });
      const qrCode = await getAs(host, `/api/rooms/${code}/qr.svg`);
      assert.equal(qrCode.type, 'image/svg+xml');
      assert.equal(qrCode.text, qrSvg(link));
    }
  });

  test('the QR codes with the key are only given to who already has it', async () => {
    const { code, hostKey } = await rooms.createRoom();
    const other = await rooms.createRoom();
    const pages = { 'phone-qr.svg': 'sala', 'screen-qr.svg': 'tela' };
    for (const [resource, page] of Object.entries(pages)) {
      const ask = (roomCode, key) =>
        fetch(`${rooms.origin}/api/rooms/${roomCode}/host/${resource}`, {
          headers: key && { 'x-host-key': key },
        });
      for (const key of [undefined, 'made-up', other.hostKey]) {
        const response = await ask(code, key);
        assert.equal(response.status, 403);
        assert.equal((await response.json()).message, 'Só quem criou a Sala controla o jogo.');
      }
      assert.equal((await ask('AAAA', hostKey)).status, 404);

      const response = await ask(code, hostKey);
      assert.equal(response.headers.get('content-type'), 'image/svg+xml');
      assert.equal(response.headers.get('cache-control'), 'no-store');
      // The test asks at 127.0.0.1, which would lead the other device to itself.
      const origin = rooms.origin.replace('127.0.0.1', LAN_ADDRESS);
      assert.equal(await response.text(), qrSvg(`${origin}/${page}/${code}#${hostKey}`));
    }
  });

  test('the link with the key fits a QR code at the longest address expected', async () => {
    const { code, hostKey } = await rooms.createRoom();
    const host = `${'x'.repeat(40)}.workers.dev`;
    assert.doesNotThrow(() => qrSvg(`https://${host}/sala/${code}#${hostKey}`));
  });

  test('home, Player and shared screen have their own addresses and load nothing from outside', async () => {
    const titles = new Set();
    for (const path of ['/', '/sala/BCDF', '/tela/BCDF']) {
      const response = await fetch(rooms.origin + path, { redirect: 'manual' });
      assert.equal(response.status, 200, path);
      assert.equal(response.headers.get('content-security-policy'), "default-src 'self'", path);
      const page = await response.text();
      titles.add(/<title>(.+)<\/title>/.exec(page)[1]);
      for (const [, file] of page.matchAll(/(?:src|href)="(\/[^"]+\.(?:js|css|svg))"/g)) {
        assert.equal((await fetch(rooms.origin + file)).status, 200, file);
      }
    }
    assert.equal(titles.size, 3);
  });
});
