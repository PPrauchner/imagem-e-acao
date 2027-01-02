/** @file The addresses of the notebook that the phones may reach. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { listPlayerLinks } from '../src/network.js';

test('there is a link for each network address, the Wi-Fi first', () => {
  const interfaces = {
    'Loopback Pseudo-Interface 1': [{ family: 'IPv4', address: '127.0.0.1', internal: true }],
    Ethernet: [{ family: 'IPv4', address: '10.0.0.5', internal: false }],
    'Wi-Fi': [
      { family: 'IPv6', address: 'fe80::1', internal: false },
      { family: 'IPv4', address: '192.168.0.10', internal: false },
    ],
  };
  assert.deepEqual(listPlayerLinks(interfaces, 4747), [
    { network: 'Wi-Fi', url: 'http://192.168.0.10:4747/' },
    { network: 'Ethernet', url: 'http://10.0.0.5:4747/' },
  ]);
});
