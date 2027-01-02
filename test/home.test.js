/** @file The start page, over its real HTML, with the network simulated. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { openFakePage } from './support/fake-page.js';

const page = openFakePage(new URL('../public/home/index.html', import.meta.url));
const browser = new EventTarget();
globalThis.addEventListener = browser.addEventListener.bind(browser);
globalThis.document = page.document;
globalThis.localStorage = { 'player-token:BCDF': 'ana', getItem: () => 'ana' };
const visited = [];
globalThis.location = { search: '', assign: (address) => visited.push(address) };

/** Lets the page hear an answer that is ready. */
const settle = async () => {
  for (let turn = 0; turn < 10; turn++) await new Promise(setImmediate);
};

const IDENTITY = { player: true, host: false };

test('entering a Room shows that it is waiting, and asks only once', async (t) => {
  const { mock } = t.mock.method(globalThis, 'fetch', async () => Response.json(IDENTITY));
  await import('../public/home/main.js');
  browser.dispatchEvent(new Event('pageshow'));
  await settle();
  const links = page.document.querySelector('#return-links');
  const form = page.document.querySelector('#enter-form');
  page.document.querySelector('#room-code').value = 'bcdf';
  const isWaiting = () => {
    const isButtonOff = !page.listButtons('#enter-form').includes('Entrar na Sala');
    assert.equal(Boolean(links.inert), isButtonOff);
    return isButtonOff;
  };

  const taps = [
    ['/sala/BCDF', () => form.dispatchEvent(new Event('submit', { cancelable: true }))],
    ['/sala/BCDF', () => links.children[0].dispatchEvent(new Event('click', { cancelable: true }))],
  ];
  for (const [address, tap] of taps) {
    let answer;
    mock.resetCalls();
    mock.mockImplementation(() => new Promise((resolve) => {
      answer = resolve;
    }));
    assert.equal(isWaiting(), false);
    tap();
    tap();
    assert.equal(isWaiting(), true);
    assert.equal(mock.callCount(), 1);

    // A failure gives the tap back.
    answer(new Response('', { status: 500 }));
    await settle();
    assert.equal(isWaiting(), false);
    assert.deepEqual(visited, []);

    tap();
    answer(Response.json(IDENTITY));
    await settle();
    assert.deepEqual(visited.splice(0), [address]);
    assert.equal(isWaiting(), true);

    // The browser may bring the page back as it was left.
    mock.mockImplementation(async () => Response.json(IDENTITY));
    browser.dispatchEvent(new Event('pageshow'));
    await settle();
  }
});
