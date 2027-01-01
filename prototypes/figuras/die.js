/** @file How the die moves. The number is drawn before: the roll only shows it. */

/** By face of a Three.js box: +x, -x, +y, -y, +z, -z. Opposite faces add up to 7. */
export const FACE_NUMBERS = [3, 4, 1, 6, 2, 5];

const QUARTER = Math.PI / 2;
/** Turns that leave each number on top. */
const RESTING_ROTATIONS = {
  1: [0, 0, 0],
  2: [-QUARTER, 0, 0],
  3: [0, 0, QUARTER],
  4: [0, 0, -QUARTER],
  5: [QUARTER, 0, 0],
  6: [Math.PI, 0, 0],
};
const DROP_HEIGHT = 3;
const BOUNCES = 3;

/**
 * @param {number} number - The one it stops at.
 * @param {number} progress - From 0, thrown, to 1, stopped.
 * @returns {{rotation: number[], height: number}} `height` is above the resting one.
 */
export function rollPose(number, progress) {
  const left = 1 - progress;
  const spin = left * left * Math.PI * 4;
  const [x, y, z] = RESTING_ROTATIONS[number];
  const bounce = Math.abs(Math.cos(progress * Math.PI * (BOUNCES - 0.5)));
  const height = progress >= 1 ? 0 : DROP_HEIGHT * left * left * bounce;
  return { rotation: [x + spin, y + spin / 2, z + spin], height };
}
