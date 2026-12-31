/** @file Which address of the notebook the shared screen shows. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { chooseLink } from '../public/shared/address-choice.js';

const WIFI = { network: 'Wi-Fi', url: 'http://192.168.0.10:4747/' };
const CABLE = { network: 'Ethernet', url: 'http://10.0.0.5:4747/' };

test('until the Host chooses, the first link is shown, the Wi-Fi one', () => {
  assert.equal(chooseLink([WIFI, CABLE], null), WIFI);
});

test("the Host's choice holds while its address exists", () => {
  assert.equal(chooseLink([WIFI, CABLE], CABLE.url), CABLE);
  assert.equal(chooseLink([WIFI], CABLE.url), WIFI, 'gone after a change of network');
});

test('without a network address there is no link to show', () => {
  assert.equal(chooseLink([], WIFI.url), null);
});
