import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../src/server.js';

const INTERFACES = {
  'Loopback Pseudo-Interface 1': [{ family: 'IPv4', address: '127.0.0.1', internal: true }],
  Ethernet: [{ family: 'IPv4', address: '10.0.0.5', internal: false }],
  'Wi-Fi': [
    { family: 'IPv6', address: 'fe80::1', internal: false },
    { family: 'IPv4', address: '192.168.0.10', internal: false },
  ],
};

test('the shared screen gets a link of the Jogador for each network address, the Wi-Fi first', async (t) => {
  const server = await startServer({ port: 0, networkInterfaces: () => INTERFACES });
  t.after(() => server.close());
  const { port } = new URL(server.url);

  const { links } = await (await fetch(`${server.url}/network`)).json();
  assert.deepEqual(links, [
    { name: 'Wi-Fi', url: `http://192.168.0.10:${port}/jogador` },
    { name: 'Ethernet', url: `http://10.0.0.5:${port}/jogador` },
  ]);
});

test('the QR code is drawn only for one of those links', async (t) => {
  const server = await startServer({ port: 0, networkInterfaces: () => INTERFACES });
  t.after(() => server.close());
  const { port } = new URL(server.url);

  const link = encodeURIComponent(`http://10.0.0.5:${port}/jogador`);
  const response = await fetch(`${server.url}/qr.svg?url=${link}`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /^image\/svg\+xml/);
  assert.match(await response.text(), /^<svg[^>]*>.*<path d="M/);

  const foreign = encodeURIComponent('http://evil.example/');
  assert.equal((await fetch(`${server.url}/qr.svg?url=${foreign}`)).status, 404);
});
