/** @file The three sceneries around the same track, made of pieces from the Kenney packs. */

/**
 * @typedef {Object} Piece
 * @property {string} model - `pack/file`, without the extension.
 * @property {number} x
 * @property {number} z
 * @property {number} turn - In quarter turns.
 * @property {number} scale
 * @property {number} y
 */

/** @returns {Piece} */
function piece(model, x, z, { turn = 0, scale = 1.6, y = 0 } = {}) {
  return { model, x, z, turn, scale, y };
}

/** Pieces of the same size, one on top of the other. `heights` are in the units of the pack. */
function stack(x, z, scale, models, heights) {
  let y = 0;
  return models.map((model, index) => {
    const placed = piece(model, x, z, { scale, y });
    y += heights[index] * scale;
    return placed;
  });
}

function house(x, z, scale = 2) {
  const walls = ['wall-wood-door', 'wall-wood-window-shutters', 'wall-wood', 'wall-wood-window-shutters'];
  return [
    ...walls.map((wall, side) => piece(`fantasy-town/${wall}`, x, z, { scale, turn: side - 1 })),
    piece('fantasy-town/roof-gable', x, z, { scale, y: scale }),
  ];
}

function tower(x, z, scale = 1.3) {
  const models = ['tower-square-base', 'tower-square-mid-windows', 'tower-square-roof'];
  return stack(x, z, scale, models.map((model) => `castle/${model}`), [1, 1, 0]);
}

function trees(model, places, scale) {
  return places.map(([x, z], index) => piece(model, x, z, { turn: index * 0.7, scale }));
}

const EDGE = [
  [-11, -7], [-9.5, -9], [-6, -9.5], [5.5, -9.5], [9.5, -8.5], [11, -6], [-11, -2], [11.5, -1],
  [-10.5, 3], [10.5, 4], [-9, 6.5], [9, 7],
];

/** @type {Record<string, {label: string, ground: string, space: string, sky: string, pieces: Piece[]}>} */
export const SCENERIES = {
  vila: {
    label: 'Vila',
    ground: '#7fb069',
    space: '#f1dfbd',
    sky: '#bfe3f0',
    pieces: [
      ...house(-8, -6),
      ...house(-3, -8),
      ...house(8, -4),
      ...house(2, -8.5),
      piece('fantasy-town/fountain-round-detail', 0, -2.5, { scale: 1.2 }),
      piece('fantasy-town/stall-red', -3, -2.6, { scale: 1.3 }),
      piece('fantasy-town/stall-green', 3, -2.6, { scale: 1.3 }),
      piece('fantasy-town/cart', 3, 2.5, { turn: 0.5, scale: 1.2 }),
      piece('fantasy-town/hedge', -2.6, 2.5, { scale: 1.4 }),
      piece('fantasy-town/lantern', -7, 0, { scale: 1.3 }),
      piece('fantasy-town/lantern', 7, 3, { scale: 1.3 }),
      piece('fantasy-town/rock-large', -9, 0.5, { scale: 1.2 }),
      ...trees('fantasy-town/tree-high-round', EDGE.filter((_, index) => index % 2 === 0), 1.5),
      ...trees('fantasy-town/tree', EDGE.filter((_, index) => index % 2 === 1), 1.5),
    ],
  },
  castelo: {
    label: 'Castelo',
    ground: '#8aa86a',
    space: '#eee3d0',
    sky: '#c9d9ee',
    pieces: [
      ...tower(-8, -8),
      ...tower(8, -8),
      ...[-6.4, -4.8, -3.2, -1.6, 0, 1.6, 3.2, 4.8, 6.4].map((x) =>
        piece('castle/wall', x, -8, { turn: 1 })),
      piece('castle/flag-banner-long', -3.2, -7.1, { turn: -1, scale: 0.9 }),
      piece('castle/flag-banner-long', 3.2, -7.1, { turn: -1, scale: 0.9 }),
      piece('castle/siege-catapult', -2.5, -2.5, { turn: 0.3, scale: 1 }),
      piece('castle/siege-ballista', 2, -2.5, { turn: 0.6, scale: 1.1 }),
      piece('castle/rocks-small', -2.8, 2.5, { scale: 1.2 }),
      piece('castle/rocks-small', 3.2, 2.5, { turn: 1, scale: 1.2 }),
      piece('castle/rocks-large', 8.5, 0, { scale: 1.6 }),
      piece('castle/rocks-large', -8.5, 2, { turn: 1, scale: 1.6 }),
      piece('castle/flag', -6.8, 5.8),
      piece('castle/flag', 6.8, 5.8),
      ...trees('castle/tree-large', EDGE, 1.8),
      ...trees('castle/tree-small', [[-7.5, -2], [7.5, -3], [8, 3], [-8, 5]], 1.6),
    ],
  },
  acampamento: {
    label: 'Acampamento',
    ground: '#5f9270',
    space: '#e3c39a',
    sky: '#f3d6b3',
    pieces: [
      ...stack(-8, -6, 2, ['mini-forest/building-structure', 'mini-forest/building-platform', 'mini-forest/building-roof'], [1, 0.1, 0]),
      piece('mini-forest/rocks-high', 7.5, -7, { scale: 2.4, y: 1.2 }),
      piece('mini-forest/rocks-low', 9.5, -5, { scale: 2 }),
      piece('mini-forest/rocks-low', -9, 2, { scale: 1.8 }),
      piece('mini-forest/tent', -2.8, -2.5, { turn: 0.4, scale: 1.4 }),
      piece('survival/tent-canvas', 2.6, -2.5, { turn: -0.5, scale: 2.4 }),
      piece('survival/campfire-pit', 0, -2.3, { scale: 2.6 }),
      piece('mini-forest/target', 8, 1, { turn: -0.5, scale: 1.6 }),
      piece('mini-forest/target', 8, 3, { turn: -0.7, scale: 1.6 }),
      piece('survival/chest', -2.8, 2.5, { turn: 0.5, scale: 2.2 }),
      piece('survival/barrel', 3, 2.2, { scale: 2.2 }),
      piece('survival/barrel', 3.6, 2.8, { scale: 2.2 }),
      piece('survival/signpost', -6.8, 5.6, { scale: 2.4 }),
      ...trees('mini-forest/tree-high', EDGE.filter((_, index) => index % 2 === 0), 1.5),
      ...trees('mini-forest/tree', EDGE.filter((_, index) => index % 2 === 1), 1.6),
      ...trees('survival/tree-autumn', [[-5, -8.5], [-1, -9], [3.5, -8.5], [-11.5, 0]], 2.6),
    ],
  },
};
