/**
 * @file The animations the pack does not have, made by code. Each one gives the turn of each bone
 * in radians and how far the whole body moves. The left side of the figure is at +x.
 */

/** @typedef {{bones: Record<string, number[]>, body: number[]}} Pose */

/** @type {Record<string, (time: number) => Pose>} */
export const POSES = {
  nervoso(time) {
    const shake = Math.sin(time * 40);
    const glance = Math.sign(Math.sin(time * 3)) * Math.min(1, Math.abs(Math.sin(time * 3)) * 4);
    const tap = Math.max(0, Math.sin(time * 16));
    return {
      body: [shake * 0.008, 0, 0],
      bones: {
        torso: [0.1, 0, shake * 0.03],
        head: [0.05, glance * 0.6, shake * 0.04],
        'arm-left': [-1.5 + shake * 0.12, -0.7, 0],
        'arm-right': [-1.5 - shake * 0.12, 0.7, 0],
        'leg-left': [-tap * 0.35, 0, 0],
        'leg-right': [0, 0, 0],
      },
    };
  },
  triste(time) {
    const sob = Math.sin(time * 2);
    return {
      body: [0, 0, 0],
      bones: {
        torso: [0.2 + sob * 0.03, 0, 0],
        head: [0.28 + sob * 0.05, Math.sin(time * 1.3) * 0.25, 0],
        'arm-left': [-0.35, 0, -1],
        'arm-right': [-0.35, 0, 1],
        'leg-left': [0, 0, 0],
        'leg-right': [0, 0, 0],
      },
    };
  },
  comemorando(time) {
    const jump = Math.abs(Math.sin(time * 5));
    const wave = Math.sin(time * 15) * 0.25;
    return {
      body: [0, jump * 0.22, 0],
      bones: {
        torso: [-0.1, Math.sin(time * 5) * 0.3, 0],
        head: [-0.2, 0, Math.sin(time * 5) * 0.15],
        'arm-left': [0, 0, 1.1 + wave],
        'arm-right': [0, 0, -1.1 - wave],
        'leg-left': [0, 0, jump * 0.35],
        'leg-right': [0, 0, -jump * 0.35],
      },
    };
  },
};
