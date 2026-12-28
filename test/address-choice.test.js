import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chooseLink } from '../public/address-choice.js';

const WIFI = { name: 'Wi-Fi', url: 'http://192.168.0.10:3000/jogador' };
const CABLE = { name: 'Ethernet', url: 'http://10.0.0.5:3000/jogador' };

test('without a choice of the Anfitrião, the first link is shown, the Wi-Fi one', () => {
  assert.equal(chooseLink([WIFI, CABLE], null), WIFI);
});

test('the choice of the Anfitrião holds while its address exists', () => {
  assert.equal(chooseLink([WIFI, CABLE], CABLE.url), CABLE);
  assert.equal(chooseLink([WIFI], CABLE.url), WIFI, 'gone after a change of network');
});

test('with no network address there is no link to show', () => {
  assert.equal(chooseLink([], WIFI.url), null);
});
