import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FACE_NUMBERS, rollPose } from './die.js';
import { createTrack } from './track.js';
import { Euler, Vector3 } from './vendor/three/three.core.js';

test('a trilha tem a largada e 40 Casas, cada uma encostada na anterior', () => {
  const track = createTrack();
  assert.equal(track.length, 41);
  for (let position = 1; position < track.length; position += 1) {
    const [from, to] = [track[position - 1], track[position]];
    assert.equal(Math.abs(to.x - from.x) + Math.abs(to.z - from.z), 1, `Casa ${position}`);
  }
});

test('nenhuma Casa fica em cima de outra', () => {
  const places = new Set(createTrack().map(({ x, z }) => `${x},${z}`));
  assert.equal(places.size, 41);
});

/** The number on the face that points up, read from the same faces the page paints. */
function numberOnTop(rotation) {
  const turn = new Euler(...rotation);
  const normals = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const heights = normals.map((normal) => new Vector3(...normal).applyEuler(turn).y);
  const top = heights.findIndex((height) => height > 0.999);
  return FACE_NUMBERS[top];
}

test('o dado para apoiado na mesa com o número sorteado para cima', () => {
  for (const number of [1, 2, 3, 4, 5, 6]) {
    const { rotation, height } = rollPose(number, 1);
    assert.equal(numberOnTop(rotation), number);
    assert.equal(height, 0);
  }
});

test('as faces opostas do dado somam 7', () => {
  for (const face of [0, 2, 4]) assert.equal(FACE_NUMBERS[face] + FACE_NUMBERS[face + 1], 7);
});

test('durante a rolagem o dado gira e não atravessa a mesa', () => {
  for (let progress = 0; progress < 1; progress += 0.01) {
    assert.ok(rollPose(3, progress).height >= 0);
  }
  assert.notDeepEqual(rollPose(3, 0.2).rotation, rollPose(3, 0.3).rotation);
});
