/** @file Where each Team and each Personagem stands: always inside the Space, smaller if there are many. */

/** Room that one Personagem takes, at scale 1. */
export const FIGURE = { width: 0.46, depth: 0.38 };
/** Side of a Space. The layouts with curves have room for bigger ones. */
export const SPACE_SIZES = { mesa: 0.95, montanha: 1.06, estrada: 1.2 };
/** Part of the Space that is used: the rest is its margin. */
const USED = 0.92;
/** How much of the largest size that fits 3 is used, so that they are not tight. */
const LOOSE = 0.95;
/** With many at the start, each Team has a square of its own behind the first Space, in lanes. */
const START_LANES = { mesa: 2, montanha: 2, estrada: 4 };

const scaleFor = (columns, rows, width, depth) => Math.min(width / (columns * FIGURE.width), depth / (rows * FIGURE.depth));

/**
 * @param {number} count
 * @param {number} width
 * @param {number} depth
 * @param {number} largest - Scale that is never passed.
 * @returns {{scale: number, members: {x: number, z: number}[]}} From the center of the area.
 */
function fitMembers(count, width, depth, largest) {
  const options = Array.from({ length: count }, (_, index) => {
    const columns = index + 1;
    const rows = Math.ceil(count / columns);
    return { columns, rows, scale: Math.min(scaleFor(columns, rows, width, depth), largest) };
  });
  const { columns, rows, scale } = options.reduce((best, option) => (option.scale >= best.scale ? option : best));
  const members = Array.from({ length: count }, (_, index) => {
    // The last ones stand in front, in full rows, so that who is alone is behind and in sight.
    const fromFront = Math.floor(index / columns);
    const inRow = Math.min(columns, count - fromFront * columns);
    return {
      x: ((index % columns) - (inRow - 1) / 2) * FIGURE.width * scale,
      z: ((rows - 1) / 2 - fromFront) * FIGURE.depth * scale,
    };
  });
  return { scale, members };
}

/**
 * @param {import('./tracks.js').Place[]} track
 * @param {string} layout
 * @param {{space: number, count: number}[]} teams - `space` is between two while the Team walks.
 * @returns {{x: number, y: number, z: number, scale: number, members: {x: number, z: number}[]}[]}
 *   In the same order. The members are from the center of their Team.
 */
export function arrangeTeams(track, layout, teams) {
  const side = SPACE_SIZES[layout] * USED;
  const largest = scaleFor(2, 2, side, side) * LOOSE;
  return teams.map(({ space, count }, index) => {
    const together = teams.filter((team) => team.space === space).length;
    const order = teams.slice(0, index).filter((team) => team.space === space).length;
    const place = findPlace(track, space);
    if (space === 0 && together > 1) {
      const { scale, members } = fitMembers(count, side, side, largest);
      return toWorld(place, findStartSquare(order, together, layout), scale, members);
    }
    const columns = Math.ceil(Math.sqrt(together));
    const rows = Math.ceil(together / columns);
    const { scale, members } = fitMembers(count, side / columns, side / rows, largest);
    const center = [
      ((order % columns) - (columns - 1) / 2) * (side / columns),
      ((rows - 1) / 2 - Math.floor(order / columns)) * (side / rows),
    ];
    return toWorld(place, center, scale, members);
  });
}

/** @returns {[number, number]} Center of the square, to the right of the first Space and to its front. */
export function findStartSquare(order, amount, layout) {
  const size = SPACE_SIZES[layout] + 0.05;
  const lanes = Math.min(START_LANES[layout], amount);
  const across = ((order % lanes) - (lanes - 1) / 2) * size;
  const behind = (1 + Math.floor(order / lanes)) * size;
  // The road goes away from who watches; the other two go to the right.
  return layout === 'estrada' ? [across, behind] : [-behind, across];
}

function findPlace(track, space) {
  const from = track[Math.floor(space)];
  const to = track[Math.ceil(space)];
  const mix = (key) => from[key] + (to[key] - from[key]) * (space % 1);
  return { x: mix('x'), y: mix('y'), z: mix('z'), turn: mix('turn') };
}

/** From the axes of the Space: `side` is to its right and `front` is towards who reads it. */
function turnBy(angle, side, front) {
  return { x: side * Math.cos(angle) + front * Math.sin(angle), z: front * Math.cos(angle) - side * Math.sin(angle) };
}

function toWorld({ x, y, z, turn }, [side, front], scale, members) {
  const center = turnBy(turn, side, front);
  return { x: x + center.x, y, z: z + center.z, scale, members: members.map((member) => turnBy(turn, member.x, member.z)) };
}
