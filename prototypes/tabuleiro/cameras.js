/** @file Where the camera is in each layout: the whole Board, or following the Team that plays. */

/** @typedef {{from: number[], to: number[]}} Shot */

const TABLES = {
  20: { from: [0, 7.9, 7.7], to: [0, 0, 0] },
  30: { from: [0, 10.6, 10.2], to: [0, 0, 0.1] },
  40: { from: [0, 9.7, 9.3], to: [0, 0, 0.1] },
};
const HILL_DISTANCES = { 20: 15.5, 30: 17.5, 40: 19.5 };
const mix = (from, to, amount) => from.map((value, index) => value + (to[index] - value) * amount);

/** How far the center of the scene is from the center of the screen, to leave room for the texts. */
export const SHIFTS = { mesa: { x: 0, y: 0.03 }, montanha: { x: 0.155, y: 0 }, estrada: { x: 0, y: 0 } };

const SHOTS = {
  mesa({ size, isWide, isStart, focus }) {
    const { from, to } = TABLES[size];
    if (isStart) return { from: [-1.6, from[1] * 1.18, from[2] * 1.14], to: [-1.6, 0, -0.1] };
    if (isWide) return { from, to };
    const near = [focus.x, 0, focus.z];
    return { from: mix(from, [near[0], from[1] * 0.42, near[2] + from[2] * 0.42], 0.68), to: mix(to, near, 0.68) };
  },

  montanha({ size, isWide, isStart, focus }) {
    if (isStart) return { from: [-3.4, 13.5, 18.5], to: [-2, 0.4, 3.2] };
    const angle = Math.atan2(focus.x, focus.z) + (isWide ? 0 : -0.12);
    const distance = HILL_DISTANCES[size] * (isWide ? 0.95 : 0.62);
    const target = isWide ? [0, 0.6, 0] : mix([0, 0.6, 0], [focus.x, focus.y + 0.4, focus.z], 0.72);
    return { from: [target[0] * 0.6 + Math.sin(angle) * distance * 0.78, target[1] + distance * 0.66, target[2] * 0.6 + Math.cos(angle) * distance * 0.78], to: target };
  },

  estrada({ isWide, isStart, focus }) {
    if (isStart) return { from: [-1, 7, 13.5], to: [-1, 0.3, 1] };
    if (isWide) return { from: [focus.x * 0.5, 9.5, focus.z + 11], to: [focus.x * 0.5, 0, focus.z - 4] };
    return { from: [focus.x * 0.85, 4, focus.z + 6.2], to: [focus.x * 0.9, 0.4, focus.z - 1.6] };
  },
};

/** @returns {Shot} */
export const aim = (layout, scene) => SHOTS[layout](scene);
