/** @file The Board on the shared screen, with the Pawns walking one Space at a time. */
import { SPECIAL_SPACES } from './special-spaces.js';

/** @typedef {import('../../src/server/view.js').View} View */

/** By size of the Board. The bigger ones take three rows, which leave room for turn and time. */
const COLUMNS = { 20: 11, 30: 11, 40: 14 };
/** The start is wider than a Space: every Pawn is there when the Match begins. */
const START_COLUMNS = 2;
const STEP_INTERVAL = 450;
const STEP_DURATION = 350;

const board = document.querySelector('#board');
const track = document.querySelector('#board-track');

/**
 * By Team id. `shown` is where the Pawn is drawn now, and `target` where it must get to,
 * passing first by the Special Space at `via`, if any.
 *
 * @type {Map<string, {element: HTMLElement, shown: number, via: number | null, target: number}>}
 */
const pawns = new Map();

let walk;
/** Whether the last view already had the effect: the same result comes in several views. */
let isEffectShown = false;

/** @param {View} view */
export function drawBoard({ matchPhase, boardSize, specialSpaces, teams, lastResult }) {
  board.hidden = matchPhase === 'preparation';
  if (board.hidden) return clearPawns();

  if (track.childElementCount !== boardSize + 1) {
    track.style.setProperty('--board-columns', COLUMNS[boardSize]);
    track.classList.toggle('board__track--compact', boardSize > 20);
    track.replaceChildren(...Array.from({ length: boardSize + 1 }, (_, position) =>
      createSpace(position, boardSize, specialSpaces.find(({ space }) => space === position)),
    ));
  }
  const effect = lastResult?.effect ?? null;
  if (effect && !isEffectShown && pawns.has(lastResult.teamId)) {
    const pawn = pawns.get(lastResult.teamId);
    // After a correction, the Pawn may already be there: nothing to pass by.
    pawn.via = effect.space === pawn.shown ? null : effect.space;
  }
  isEffectShown = effect !== null;
  for (const team of teams) {
    const pawn = pawns.get(team.id);
    if (pawn) pawn.target = team.position;
    // On the first view there is nothing to walk from: the page has just been opened.
    else placeNewPawn(team);
  }
  walk ??= setInterval(stepPawns, STEP_INTERVAL);
}

function clearPawns() {
  clearInterval(walk);
  walk = undefined;
  for (const { element } of pawns.values()) element.remove();
  pawns.clear();
}

function placeNewPawn({ id, name, color, icon, position }) {
  const element = document.createElement('span');
  element.className = 'pawn';
  element.dataset.teamColor = color;
  element.textContent = icon;
  element.setAttribute('role', 'img');
  element.setAttribute('aria-label', `Peão da Equipe ${name}`);
  pawns.set(id, { element, shown: position, via: null, target: position });
  pawnAreaAt(position).append(element);
}

function stepPawns() {
  const walking = [...pawns.values()].filter(({ shown, via, target }) => shown !== (via ?? target));
  if (walking.length === 0) {
    clearInterval(walk);
    walk = undefined;
  }
  for (const pawn of walking) {
    pawn.shown += Math.sign((pawn.via ?? pawn.target) - pawn.shown);
    if (pawn.shown === pawn.via) pawn.via = null;
    slideTo(pawn.element, pawnAreaAt(pawn.shown));
  }
}

function slideTo(element, area) {
  const from = element.getBoundingClientRect();
  area.append(element);
  const to = element.getBoundingClientRect();
  const offset = `translate(${from.left - to.left}px, ${from.top - to.top}px)`;
  element.animate([{ transform: offset }, { transform: 'none' }], {
    duration: STEP_DURATION,
    easing: 'ease-in-out',
  });
}

function pawnAreaAt(position) {
  return track.children[position].querySelector('.board__pawns');
}

function createSpace(position, boardSize, special) {
  const space = document.createElement('li');
  space.className = 'board__space';
  const label = document.createElement('span');
  label.className = 'board__label';
  label.textContent = position;
  if (position === 0) label.textContent = 'Largada';
  if (position === boardSize) {
    space.classList.add('board__space--finish');
    label.textContent = 'Chegada';
  }
  if (special) {
    space.dataset.special = special.type;
    label.append(createMark(special));
  }
  const pawnArea = document.createElement('span');
  pawnArea.className = 'board__pawns';
  space.append(label, pawnArea);

  // The track turns at the end of each row, so that Spaces in sequence always touch.
  const slot = position === 0 ? 0 : position + START_COLUMNS - 1;
  const columns = COLUMNS[boardSize];
  const row = Math.floor(slot / columns);
  const offset = slot % columns;
  const column = row % 2 === 0 ? offset : columns - 1 - offset;
  space.style.gridRow = row + 1;
  space.style.gridColumn = `${column + 1} / span ${position === 0 ? START_COLUMNS : 1}`;
  return space;
}

function createMark({ type }) {
  const { mark, name } = SPECIAL_SPACES[type];
  const element = document.createElement('span');
  element.className = 'board__mark';
  element.textContent = mark;
  element.setAttribute('role', 'img');
  element.setAttribute('aria-label', name);
  return element;
}
