/** @file The simple mode: the same Board and the same Teams seen from above, in 2D. */
import { SPECIALS, specialsOf } from './data.js';
import { findStartSquare, SPACE_SIZES } from './placement.js';
import { SPACE_COLORS } from './scene.js';
import { describeHill, PITCH, ROW_HEIGHT } from './tracks.js';

/** Of the image of a Personagem, at scale 1. */
const IMAGE = { width: 1.24, height: 1.49, feet: 0.89 };
/** Room that the texts take on each side, as a part of the screen. */
const INSETS = {
  mesa: { left: 0.02, right: 0.02, top: 0.19, bottom: 0.13 },
  montanha: { left: 0.35, right: 0.02, top: 0.08, bottom: 0.03 },
};
/** In the rows, the Teams stand below the number. */
const FEET = { mesa: 0.45, montanha: 0.14, estrada: 0.14 };
/** On the road, as much as can be read from afar; the ruler shows the rest. */
const ROAD_WIDTH = 17;
const START_ROOM = 4.8;

/** The road goes up the 3D scene, but here it goes to the right. */
const flatten = (layout, { x, z }) => (layout === 'estrada' ? { x: -z, y: x } : { x, y: z });

export function createSimpleBoard(svg) {
  let layout;
  let track;
  let frame;
  let isWide;

  return {
    build(nextLayout, nextTrack, crowd) {
      layout = nextLayout;
      isWide = crowd > 1;
      track = nextTrack;
      const size = track.length - 1;
      svg.innerHTML = `${BACKGROUNDS[layout](track, size)}${Array.from({ length: crowd }, (_, order) => drawStartSquare(order, crowd)).join('')}${track.map((place, position) => drawSpace(place, position, size)).join('')}<rect class="turn-frame" fill="none" stroke="#fff" stroke-width=".14" rx=".14"/><g class="pawns"></g>`;
    },

    draw({ pawns, turnPlace, focus }) {
      frame = layout === 'estrada' ? followRoad(focus) : fit();
      svg.setAttribute('viewBox', `${frame.x} ${frame.y} ${frame.width} ${frame.height}`);
      frameTurn(turnPlace);
      const sorted = [...pawns].sort((one, other) => one.z - other.z);
      svg.querySelector('.pawns').innerHTML = sorted.map(drawPawn).join('');
    },

    project(place, height) {
      const { x, y } = flatten(layout, place);
      return { x: (x - frame.x) / frame.width, y: (y - height * 0.75 - frame.y) / frame.height };
    },
  };

  function measureSpace(isStart) {
    const side = SPACE_SIZES[layout];
    return layout === 'mesa' ? { width: isStart ? 1.94 : 0.94, height: ROW_HEIGHT - 0.06 } : { width: side, height: side };
  }

  function frameTurn(place) {
    const element = svg.querySelector('.turn-frame');
    element.toggleAttribute('hidden', !place);
    if (!place) return;
    const { x, y } = flatten(layout, place);
    const { width, height } = measureSpace(place === track[0]);
    for (const [name, value] of Object.entries({ x: x - width / 2, y: y - height / 2, width, height })) element.setAttribute(name, value);
  }

  function drawStartSquare(order, crowd) {
    const side = SPACE_SIZES[layout];
    const [right, front] = findStartSquare(order, crowd, layout);
    const { x, y } = flatten(layout, { x: track[0].x - (layout === 'mesa' ? 0.5 : 0) + right, z: track[0].z + front });
    return `<rect x="${x - side / 2}" y="${y - side / 2}" width="${side}" height="${side}" rx=".14" fill="${SPACE_COLORS.end}" stroke="#1b2a4e" stroke-width=".05"/>`;
  }

  function drawSpace(place, position, size) {
    const { x, y } = flatten(layout, place);
    const special = specialsOf(size)[position];
    const isEnd = position === 0 || position === size;
    const text = position === 0 ? 'Largada' : isEnd ? 'Chegada' : special ? SPECIALS[special].mark : position;
    const fontSize = { Largada: 0.29, Chegada: 0.28, Todos: 0.37 }[text] ?? (special ? 0.62 : 0.5);
    const isRow = layout === 'mesa';
    const { width, height } = measureSpace(position === 0);
    // In the rows, the text is at the top, and the Teams stand below it.
    const textY = fontSize * 0.35 - (isRow ? 0.52 : 0);
    return `<g transform="translate(${x} ${y})">
      <rect x="${-width / 2}" y="${-height / 2}" width="${width}" height="${height}" rx=".14" fill="${SPACE_COLORS[isEnd ? 'end' : special ?? 'plain']}" stroke="#1b2a4e" stroke-width=".05"/>
      <text y="${textY}" font-size="${fontSize}">${text}</text></g>`;
  }

  function drawPawn({ scale, members, animation, lift, ...place }) {
    const { x, y } = flatten(layout, place);
    const pose = animation === 'comemorando' ? 'comemorando' : 'parado';
    return `<g transform="translate(${x} ${y})">
      ${members.toSorted((one, other) => one.z - other.z).map((member) => `<image href="../identidade-visual/figures/${member.model}-${pose}.webp" width="${IMAGE.width * scale}" height="${IMAGE.height * scale}"
        x="${member.x - (IMAGE.width * scale) / 2}" y="${member.z + FEET[layout] - IMAGE.height * IMAGE.feet * scale - lift}"/>`).join('')}</g>`;
  }

  /** The whole Board, in the part of the screen that the texts leave free. */
  function fit() {
    const places = track.map((place) => flatten(layout, place));
    const inset = INSETS[layout];
    const [left, right] = [Math.min(...places.map(({ x }) => x)) - (isWide ? START_ROOM + (layout === 'montanha' ? -1.5 : 0) : 1), Math.max(...places.map(({ x }) => x)) + 1];
    const [top, bottom] = [Math.min(...places.map(({ y }) => y)) - 1.4, Math.max(...places.map(({ y }) => y)) + (isWide && layout === 'montanha' ? 2.4 : 1.1)];
    const width = Math.max((right - left) / (1 - inset.left - inset.right), ((bottom - top) / (1 - inset.top - inset.bottom)) * (16 / 9));
    const height = (width * 9) / 16;
    const freeX = (inset.left + 1 - inset.right) / 2;
    const freeY = (inset.top + 1 - inset.bottom) / 2;
    return { x: (left + right) / 2 - freeX * width, y: (top + bottom) / 2 - freeY * height, width, height };
  }

  function followRoad(focus) {
    const { x, y } = flatten(layout, focus);
    const height = (ROAD_WIDTH * 9) / 16;
    return { x: x - ROAD_WIDTH * (isWide ? 0.62 : 0.45), y: (isWide ? 0.7 : y) - height * (isWide ? 0.5 : 0.62), width: ROAD_WIDTH, height };
  }
}

const line = (layout, track) => track.map((place) => flatten(layout, place)).map(({ x, y }) => `${x},${y}`).join(' ');
const path = (layout, track, color, width) =>
  `<polyline points="${line(layout, track)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`;
const BACKGROUNDS = {
  mesa: () => `<rect x="-60" y="-60" width="120" height="120" fill="#a9dba6"/>`,
  montanha(track, size) {
    const { radius } = describeHill(size);
    const steps = [radius + PITCH / 2, radius, radius - PITCH / 2, radius - PITCH].filter((each) => each > 0.5);
    return `<rect x="-60" y="-60" width="120" height="120" fill="#a9dba6"/>
      ${steps.map((each, index) => `<circle r="${each}" fill="${['#93cf90', '#9fd59a', '#b0dea5', '#c2e6b3'][index]}"/>`).join('')}
      ${path('montanha', track, '#e3b98c', 1.5)}<path d="M-.5 .6V-1.2L0-1l.5-.2V.6z" fill="#8d97a8"/><path d="M0-1v-1.300l1 .4-1 .4" fill="#d8402f" stroke="#1b2a4e" stroke-width=".06"/>`;
  },
  estrada: (track) => `<rect x="-60" y="-60" width="200" height="120" fill="#a9dba6"/>${path('estrada', track, '#e3b98c', 2)}`,
};
