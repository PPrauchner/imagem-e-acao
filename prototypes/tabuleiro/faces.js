/** @file The drawn faces of the two dice, used by the 3D one and by the simple one. */
import { CATEGORIES } from './data.js';

const SIZE = 256;
const INK = '#1b2a4e';
const PIPS = {
  1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8],
};
export const cssColor = (name) => getComputedStyle(document.body).getPropertyValue(name).trim();

/** @returns {Promise<Record<'movement' | 'category', HTMLCanvasElement[]>>} By number, less one. */
export async function drawFaces() {
  return {
    movement: [1, 2, 3, 4, 5, 6].map(drawNumber),
    category: await Promise.all(CATEGORIES.map(drawCategory)),
  };
}

function createFace(color) {
  const canvas = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE });
  const context = canvas.getContext('2d');
  context.fillStyle = color;
  context.fillRect(0, 0, SIZE, SIZE);
  return { canvas, context };
}

function drawNumber(number) {
  const { canvas, context } = createFace('#ffffff');
  context.fillStyle = INK;
  for (const pip of PIPS[number]) {
    context.beginPath();
    context.arc(64 + (pip % 3) * 64, 64 + Math.floor(pip / 3) * 64, 25, 0, Math.PI * 2);
    context.fill();
  }
  return canvas;
}

async function drawCategory({ key, icon }) {
  const { canvas, context } = createFace(cssColor(`--category-${key}`));
  const image = new Image();
  image.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="-4 -4 32 32" color="${INK}" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icon}</svg>`)}`;
  await image.decode();
  context.drawImage(image, 0, 0);
  return canvas;
}
