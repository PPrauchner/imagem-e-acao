/** @file The addresses of the notebook, served to the shared screen as links and QR codes. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { start } from './support/client.js';

const INTERFACES = {
  'Loopback Pseudo-Interface 1': [{ family: 'IPv4', address: '127.0.0.1', internal: true }],
  Ethernet: [{ family: 'IPv4', address: '10.0.0.5', internal: false }],
  'Wi-Fi': [
    { family: 'IPv6', address: 'fe80::1', internal: false },
    { family: 'IPv4', address: '192.168.0.10', internal: false },
  ],
};
const networkInterfaces = () => INTERFACES;

test('the shared screen gets a link for each network address, the Wi-Fi first', async (t) => {
  const { origin, port } = await start(t, { networkInterfaces });

  const { links } = await (await fetch(`${origin}/api/network`)).json();
  assert.deepEqual(links, [
    { network: 'Wi-Fi', url: `http://192.168.0.10:${port}/` },
    { network: 'Ethernet', url: `http://10.0.0.5:${port}/` },
  ]);
});

test('the QR code is drawn only for one of those links', async (t) => {
  const { origin, port } = await start(t, { networkInterfaces });
  const requestQr = (url) => fetch(`${origin}/api/qr.svg?url=${encodeURIComponent(url)}`);

  const drawn = await requestQr(`http://10.0.0.5:${port}/`);
  assert.equal(drawn.status, 200);
  assert.match(drawn.headers.get('content-type'), /^image\/svg\+xml/);
  assert.match(await drawn.text(), /^<svg[^>]*>.*<path d="M/);

  assert.equal((await requestQr('http://evil.example/')).status, 404);
  assert.equal((await fetch(`${origin}/api/qr.svg`)).status, 404);
});
