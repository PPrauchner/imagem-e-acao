/** @file Where each Space goes, in the three layouts. Position 0 is the start. */

export const LAYOUTS = ['estrada', 'montanha', 'mesa'];
export const SIZES = [20, 30, 40];

/** Rows joined by bends, as in a board on a table. */
const TABLES = {
  20: { rows: 2, length: 10, gap: 1 },
  30: { rows: 3, length: 9, gap: 2 },
  40: { rows: 3, length: 13, gap: 1 },
};
/** Between the centers of two Spaces, in the layouts with curves. */
const SPACING = 1.3;
/** How far apart the turns of the spiral are. */
export const PITCH = 3;
const HILLS = { 20: { radius: 5.6, height: 1.9 }, 30: { radius: 6.6, height: 2.5 }, 40: { radius: 7.5, height: 3 } };

/**
 * @typedef {Object} Place
 * @property {number} x
 * @property {number} y - Of the ground under the Space.
 * @property {number} z
 * @property {number} turn - Of the Space around the vertical, in radians.
 */

/** @param {string} layout @param {number} size @returns {Place[]} By position, from the start to the finish. */
export function createTrack(layout, size) {
  return { mesa: createTable, montanha: createHill, estrada: createRoad }[layout](size);
}

function createTable(size) {
  const { rows, length, gap } = TABLES[size];
  const side = (length - 1) / 2;
  const back = -((rows - 1) * (gap + 1)) / 2;
  const track = [];
  const add = (x, z) => track.push({ x, y: 0, z, turn: 0 });
  for (let row = 0; row < rows; row += 1) {
    const direction = row % 2 === 0 ? 1 : -1;
    const z = back + row * (gap + 1);
    for (let step = 0; step < length; step += 1) add(direction * (step - side), z);
    for (let step = 1; step <= gap && row < rows - 1; step += 1) add(direction * side, z + step);
  }
  return track;
}

/** In the simple mode, the Board of the table has its rows together, so that the Spaces are bigger. */
const COLUMNS = { 20: 11, 30: 11, 40: 14 };
export const ROW_HEIGHT = 1.75;

/** @param {number} size @returns {Place[]} The start takes two columns. */
export function createRows(size) {
  const columns = COLUMNS[size];
  return Array.from({ length: size + 1 }, (_, position) => {
    const slot = position === 0 ? 0.5 : position + 1;
    const row = Math.floor(slot / columns);
    const offset = slot % columns;
    return { x: row % 2 === 0 ? offset : columns - 1 - offset, y: 0, z: row * ROW_HEIGHT, turn: 0 };
  });
}

function createHill(size) {
  const { lastAngle, height, radiusAt } = describeHill(size);
  return listAngles(size).map((angle) => ({
    x: radiusAt(angle) * Math.sin(angle),
    y: (height * angle) / lastAngle,
    z: radiusAt(angle) * Math.cos(angle),
    turn: angle,
  }));
}

/** The shape under the spiral. Angles keep growing from one turn to the next. */
export function describeHill(size) {
  const { radius, height } = HILLS[size];
  return { radius, height, lastAngle: listAngles(size).at(-1), radiusAt: (angle) => radius - (PITCH * angle) / (2 * Math.PI) };
}

function listAngles(size) {
  const angles = [0];
  while (angles.length <= size) {
    const last = angles.at(-1);
    angles.push(last + SPACING / (HILLS[size].radius - (PITCH * last) / (2 * Math.PI)));
  }
  return angles;
}

function createRoad(size) {
  const track = [];
  let [x, z] = [0, 0];
  for (let position = 0; position <= size; position += 1) {
    const heading = 0.6 * Math.sin(position * 0.35);
    track.push({ x, y: 0, z, turn: -heading });
    x += SPACING * Math.sin(heading);
    z -= SPACING * Math.cos(heading);
  }
  return track;
}
