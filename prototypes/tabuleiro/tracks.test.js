import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRows, createTrack, LAYOUTS, ROW_HEIGHT, SIZES } from './tracks.js';

const distance = (one, other) => Math.hypot(one.x - other.x, one.z - other.z);

for (const layout of LAYOUTS) {
  for (const size of SIZES) {
    test(`${layout}, ${size} Casas: uma posição por Casa, mais a largada, em sequência e sem sobreposição`, () => {
      const track = createTrack(layout, size);
      assert.equal(track.length, size + 1);
      track.forEach((space, position) => {
        if (position > 0) assert.ok(distance(space, track[position - 1]) < 1.4, `Casa ${position} longe da anterior`);
        for (const other of track.slice(0, position)) assert.ok(distance(space, other) > 0.99, `Casa ${position} sobreposta`);
      });
    });
  }
}

test('na montanha, cada Casa fica mais alta que a anterior', () => {
  const track = createTrack('montanha', 40);
  for (let position = 1; position < track.length; position += 1) assert.ok(track[position].y > track[position - 1].y);
});

for (const size of SIZES) {
  test(`fileiras do modo simples, ${size} Casas: cada Casa encosta na anterior e nenhuma se repete`, () => {
    const track = createRows(size);
    assert.equal(track.length, size + 1);
    assert.equal(new Set(track.map(({ x, z }) => `${x},${z}`)).size, size + 1);
    for (let position = 2; position < track.length; position += 1) {
      const [from, to] = [track[position - 1], track[position]];
      const steps = [Math.abs(to.x - from.x), Math.abs(to.z - from.z) / ROW_HEIGHT];
      assert.ok(Math.abs(steps[0] + steps[1] - 1) < 1e-9, `Casa ${position}`);
    }
  });
}
