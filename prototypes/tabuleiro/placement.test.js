import assert from 'node:assert/strict';
import { test } from 'node:test';
import { arrangeTeams, FIGURE, SPACE_SIZES } from './placement.js';
import { createTrack, LAYOUTS } from './tracks.js';

const arrange = (layout, teams) => arrangeTeams(createTrack(layout, 40), layout, teams);
/** Every Personagem of the Teams, where it stands. */
const listFigures = (teams) => teams.flatMap(({ x, z, scale, members }) =>
  members.map((member) => ({ x: x + member.x, z: z + member.z, scale })));

function assertApart(teams) {
  const figures = listFigures(teams);
  figures.forEach((one, index) => figures.slice(0, index).forEach((other) => {
    const scale = (one.scale + other.scale) / 2;
    assert.ok(Math.hypot(one.x - other.x, one.z - other.z) >= FIGURE.depth * scale - 1e-9);
  }));
}

/** In the axes of the Space, which is turned in two of the layouts. */
function assertInside(layout, space, teams) {
  const place = createTrack(layout, 40)[space];
  for (const { x, z, scale } of listFigures(teams)) {
    const [dx, dz] = [x - place.x, z - place.z];
    const side = dx * Math.cos(place.turn) - dz * Math.sin(place.turn);
    const front = dx * Math.sin(place.turn) + dz * Math.cos(place.turn);
    assert.ok(Math.abs(side) + (FIGURE.width * scale) / 2 <= SPACE_SIZES[layout] / 2, 'passa do lado da Casa');
    assert.ok(Math.abs(front) + (FIGURE.depth * scale) / 2 <= SPACE_SIZES[layout] / 2, 'passa da frente da Casa');
  }
}

for (const layout of LAYOUTS) {
  for (const counts of [[1], [2], [3], [8], [14], [2, 3], [2, 2, 3, 2]]) {
    test(`${layout}: Equipes de ${counts.join(', ')} na mesma Casa cabem nela sem se sobrepor`, () => {
      const teams = arrange(layout, counts.map((count) => ({ space: 12, count })));
      teams.forEach(({ members }, index) => assert.equal(members.length, counts[index]));
      assertInside(layout, 12, teams);
      assertApart(teams);
    });
  }

  test(`${layout}: 3 Personagens ficam do mesmo tamanho que 2`, () => {
    const [[two], [three]] = [2, 3].map((count) => arrange(layout, [{ space: 12, count }]));
    assert.equal(three.scale, two.scale);
  });

  test(`${layout}: 8 Equipes na largada não se sobrepõem`, () => {
    assertApart(arrange(layout, Array.from({ length: 8 }, () => ({ space: 0, count: 2 }))));
  });
}
