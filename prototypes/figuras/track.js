/** @file Where each Space of the 40-Space Board goes: three rows joined by two bends. */

const ROW_LENGTH = 11;
const ROW_GAP = 4;
const ROWS = 3;

/** @returns {{x: number, z: number}[]} By position, from the start (0) to the finish (40). */
export function createTrack() {
  const track = [];
  const side = (ROW_LENGTH - 1) / 2;
  const back = -((ROWS - 1) * (ROW_GAP + 1)) / 2;
  for (let row = 0; row < ROWS; row += 1) {
    const direction = row % 2 === 0 ? 1 : -1;
    const z = back + row * (ROW_GAP + 1);
    for (let step = 0; step < ROW_LENGTH; step += 1) track.push({ x: direction * (step - side), z });
    if (row === ROWS - 1) break;
    for (let step = 1; step <= ROW_GAP; step += 1) track.push({ x: direction * side, z: z + step });
  }
  return track;
}
