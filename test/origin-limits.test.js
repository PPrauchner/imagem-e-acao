/** @file How much one origin may try and create, in the running Worker. */
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';

import { connect, drawAddress, startRooms } from './support/rooms.js';

const PREPARATION = { turn: 0, phase: 'preparation', allPlay: false };

/** None is the code of a Room, because of the vowels. */
const WRONG_CODES = Array.from('ABCDEFGHIJ', (letter) => `AAA${letter}`);

/** For the limits that the tests wait to pass. */
const SHORT_WINDOW = 5_000;

/** @param {string} name @returns {object} What a phone sends to join. */
const joinAs = (name) => ({ type: 'join', ...PREPARATION, name });

let rooms;
let quickRooms;

before(async () => {
  [rooms, quickRooms] = await Promise.all([
    startRooms(),
    startRooms({ limitWindow: SHORT_WINDOW }),
  ]);
});

after(() => Promise.all([rooms?.close(), quickRooms?.close()]));

/** Tries wrong codes until the network is blocked. */
async function tryWrongCodes(network) {
  for (const code of WRONG_CODES) {
    assert.equal((await network.act(code, joinAs('Ana'))).status, 404, code);
  }
}

describe('the limits of an origin', { concurrency: true, timeout: 60_000 }, () => {
  test('after 10 wrong codes, not even a right one is taken, and the answer says when to try again', async (t) => {
    const { code } = await rooms.createRoom();
    const network = rooms.from(drawAddress());
    await tryWrongCodes(network);

    const message = 'Muitos códigos errados nesta rede. Tente de novo em 10 minutos.';
    const refused = { status: 429, body: { accepted: false, reason: 'limited', message } };
    for (const tried of ['AAAZ', 'BBBB', code]) {
      assert.deepEqual(await network.act(tried, joinAs('Ana')), refused, tried);
      assert.deepEqual(await network.act(tried, joinAs('Ana'), 'made-up'), refused, tried);
      assert.deepEqual(await network.actAsHost(tried, joinAs('Ana'), 'made-up'), refused, tried);
      const page = connect(t, network, tried, 'made-up');
      assert.deepEqual([await page.closed, await page.reason], [4429, message], tried);
    }
    // Nobody got in, and who is in another network still does.
    const other = rooms.from(drawAddress());
    assert.deepEqual((await connect(t, other, code).next()).players, []);
    assert.equal((await other.act(code, joinAs('Ana'))).status, 200);
  });

  test('a group of 16 enters by the same network, and who reopens a Room that is over counts as one', async (t) => {
    const { code } = await rooms.createRoom();
    const network = rooms.from(drawAddress());
    for (let number = 1; number <= 16; number++) {
      await connect(t, network, code).next();
      // No Room was created with this code, which could be of one.
      assert.equal(await connect(t, network, 'BBBB').closed, 4404);
      assert.equal((await network.act(code, joinAs(`Jogador ${number}`))).status, 200);
    }
  });

  test('who is already in a Room goes on playing in a blocked network', async (t) => {
    const { code, hostKey } = await rooms.createRoom();
    const network = rooms.from(drawAddress());
    const { token } = (await network.act(code, joinAs('Ana'))).body;
    const guest = connect(t, network, code);
    await guest.next();
    await tryWrongCodes(network);

    const rename = { type: 'rename', ...PREPARATION, name: 'Bia' };
    assert.equal((await network.act(code, rename, token)).status, 200);
    const resize = { type: 'choose-board-size', ...PREPARATION, size: 40 };
    assert.equal((await network.actAsHost(code, resize, hostKey)).status, 200);
    assert.equal((await connect(t, network, code, token).next()).me.name, 'Bia');
    assert.equal((await connect(t, network, code, undefined, hostKey).next()).boardSize, 40);
    // Connected before the limit, it still follows the game.
    assert.equal((await guest.next()).players[0].name, 'Bia');
  });

  test('the networks of the same home are one origin', async () => {
    const block = `2001:db8:${Date.now().toString(16).slice(-4)}`;
    await tryWrongCodes(rooms.from(`${block}::1`));
    assert.equal((await rooms.from(`${block}:0:a:b:c:d`).act('AAAZ', joinAs('Ana'))).status, 429);
    assert.equal((await rooms.from(`${block}:1:a:b:c:d`).act('AAAZ', joinAs('Ana'))).status, 404);
  });

  test('the 11th Room of an hour is refused, and who has one still enters it', async (t) => {
    const network = rooms.from(drawAddress());
    const created = [];
    for (let number = 1; number <= 10; number++) created.push(await network.askForRoom());
    assert.deepEqual(new Set(created.map(({ status }) => status)), new Set([201]));
    assert.deepEqual(await network.askForRoom(), {
      status: 429,
      body: {
        accepted: false,
        reason: 'limited',
        message: 'Muitas Salas criadas nesta rede. Tente de novo em 60 minutos.',
      },
    });
    assert.deepEqual((await connect(t, network, created[0].body.code).next()).players, []);
    assert.equal((await rooms.from(drawAddress()).askForRoom()).status, 201);
  });

  test('both limits pass by themselves', async () => {
    const network = quickRooms.from(drawAddress());
    const { code } = (await network.askForRoom()).body;
    for (let number = 2; number <= 10; number++) await network.askForRoom();
    await tryWrongCodes(network);
    assert.equal((await network.askForRoom()).status, 429);
    assert.equal((await network.act(code, joinAs('Ana'))).status, 429);

    await sleep(SHORT_WINDOW);
    assert.equal((await network.askForRoom()).status, 201);
    assert.equal((await network.act(code, joinAs('Ana'))).status, 200);
  });
});
