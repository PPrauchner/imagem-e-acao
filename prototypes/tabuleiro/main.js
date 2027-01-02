/**
 * @file Throwaway prototype of the Tabuleiro (issue #38). The address keeps the choice, as in
 * `#mesa/3d/avance`. A time at the end, as in `#mesa/3d/avance/2.5`, stops the sequence there.
 */
import { aim, SHIFTS } from './cameras.js';
import { CATEGORIES, SPECIALS, specialsOf, STATES } from './data.js';
import { createDie } from './die.js';
import { drawFaces } from './faces.js';
import { arrangeTeams } from './placement.js';
import { createScene } from './scene.js';
import { planSequence, readMoment } from './sequence.js';
import { createSimpleBoard } from './simple.js';
import { createRows, createTrack, LAYOUTS } from './tracks.js';

const LAYOUT_NAMES = { estrada: 'C: Estrada', montanha: 'B: Montanha', mesa: 'A: Mesa (fora)' };
const MODES = { '3d': '3D', simples: 'Modo simples' };
const LONGEST_STEP = 0.1;
const ROLLING_FACES_PER_SECOND = 14;
const HOP = 0.22;
/** With more than one Team in a Space, the tags go above the ones behind. */
const SHARED_TAG_RISE = 0.45;
const find = (selector) => document.querySelector(selector);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

let layout;
let mode;
let stateName;
let state;
let frozenAt;
let track;
let sequence;
let clock = 0;
let shownMoment;
let shot;
let focus;
/** Where each Team is drawn now, by key: it slides to its place. */
let drawn = new Map();
let has3d = true;

await Promise.all([...document.fonts].filter(({ family }) => /Anton|Barlow/.test(family)).map((font) => font.load()));
const faces = await drawFaces();
const faceImages = Object.fromEntries(Object.entries(faces).map(([kind, canvases]) => [kind, canvases.map((canvas) => canvas.toDataURL())]));
const simple = createSimpleBoard(find('#simple'));
let scene;
let die;
try {
  scene = await createScene(find('#scene'));
  die = createDie(find('#die'), faces);
} catch (error) {
  // With no 3D, the simple mode comes in alone.
  console.error(error);
  has3d = false;
}

addEventListener('hashchange', open);
find('#replay').addEventListener('click', () => { frozenAt = undefined; restart(); });
await open();
let last = performance.now();
requestAnimationFrame(tick);

async function open() {
  const [nextLayout, nextMode, nextState, time] = location.hash.slice(1).split('/');
  layout = LAYOUTS.includes(nextLayout) ? nextLayout : LAYOUTS[0];
  mode = has3d && nextMode !== 'simples' ? '3d' : 'simples';
  stateName = nextState in STATES ? nextState : 'casas40';
  frozenAt = time ? Number(time) : undefined;
  const opened = STATES[stateName];
  const atStart = opened.teams.filter(({ space }) => space === 0).length;
  const crowd = atStart > 1 ? atStart : 0;
  Object.assign(document.body.dataset, { layout, mode, state: stateName, crowd: opened.teams.length > 4 });
  drawSwitcher();
  if (mode === '3d') await scene.build(layout, opened.size, crowd);
  // Another choice may have been made while the models loaded.
  if (STATES[stateName] !== opened) return;
  state = opened;
  track = mode === 'simples' && layout === 'mesa' ? createRows(state.size) : createTrack(layout, state.size);
  // In the simple mode, the Spaces are not turned.
  if (mode === 'simples') track = track.map((place) => ({ ...place, turn: 0 }));
  simple.build(layout, track, crowd);
  find('#notice').hidden = has3d;
  find('#notice').textContent = has3d ? '' : 'Sem 3D neste aparelho: modo simples';
  restart();
}

function restart() {
  sequence = state.roll && planSequence({
    ...state.roll, from: state.teams[0].space, size: state.size,
    specials: state.loop ? {} : specialsOf(state.size), isSimple: mode === 'simples' || reducedMotion.matches,
  });
  clock = 0;
  shownMoment = null;
  drawn = new Map();
  shot = focus = null;
}

function tick(now) {
  const delta = Math.min((now - last) / 1000, LONGEST_STEP);
  last = now;
  clock = frozenAt ?? clock + delta;
  if (track) draw(now / 1000, delta);
  requestAnimationFrame(tick);
}

function draw(time, delta) {
  const moment = readNow();
  const pawns = placePawns(moment, delta);
  const turn = pawns.find(({ isTurn }) => isTurn);
  const ease = (rate) => (shot && frozenAt === undefined && !reducedMotion.matches ? 1 - Math.exp(-rate * delta) : 1);

  const target = { x: turn.x, y: turn.y, z: turn.z };
  focus = focus ? mixPlace(focus, target, ease(5)) : target;
  const nextShot = aim(layout, { size: state.size, isWide: state.wide, isStart: stateName === 'largada', focus: target });
  shot = shot
    ? { from: mixList(shot.from, nextShot.from, ease(2.5)), to: mixList(shot.to, nextShot.to, ease(2.5)) }
    : nextShot;

  const board = mode === '3d' ? scene : simple;
  const turnPlace = stateName === 'largada' ? null : track[Math.round(moment.space)];
  board.draw({ pawns, turnPlace, shot, focus, shift: SHIFTS[layout], time, delta });
  drawDie(moment, time);
  const key = `${moment.type}-${moment.start}-${Math.round(moment.space)}`;
  if (key !== shownMoment) {
    shownMoment = key;
    drawTexts(moment);
    drawTags(pawns);
  }
  placeTags(pawns, board);
}

function readNow() {
  if (!sequence) return { type: 'still', space: state.teams[0].space };
  return readMoment(sequence, state.loop ? clock % sequence.announceAt : clock);
}

/* ---------- Teams ---------- */
function placePawns(moment, delta) {
  const isMoving = moment.type === 'walk';
  const places = arrangeTeams(track, layout, state.teams.map(({ space, members }, index) =>
    ({ space: index === 0 ? moment.space : space, count: members.length })));
  return state.teams.map((team, index) => {
    const isWalking = isMoving && index === 0;
    const { scale, members, ...place } = places[index];
    const before = drawn.get(team.key);
    const isSmooth = before && frozenAt === undefined && !state.loop;
    const now = isSmooth ? mixPlace(before, place, 1 - Math.exp(-(isWalking ? 24 : 10) * delta)) : place;
    drawn.set(team.key, now);
    const lift = isWalking ? Math.abs(Math.sin((moment.space % 1) * Math.PI)) * HOP : 0;
    const hasWon = state.hasWinner && moment.type === 'announce' && index === 0;
    return {
      ...team, ...now, scale, lift, isTurn: index === 0,
      y: now.y + lift,
      heading: isWalking ? findHeading(moment) : null,
      animation: hasWon ? 'comemorando' : isWalking ? 'andando' : 'parado',
      members: members.map((member, order) => ({ ...member, ...team.members[order] })),
    };
  });
}

function findHeading({ space, from, to }) {
  const behind = track[Math.min(Math.floor(space), state.size - 1)];
  const ahead = track[Math.min(Math.floor(space) + 1, state.size)];
  return Math.atan2(ahead.x - behind.x, ahead.z - behind.z) + (to < from ? Math.PI : 0);
}

const mixList = (from, to, amount) => from.map((value, index) => value + (to[index] - value) * amount);
function mixPlace(from, to, amount) {
  const [x, y, z] = mixList([from.x, from.y, from.z], [to.x, to.y, to.z], amount);
  return { x, y, z };
}

/* ---------- Tags over the Teams ---------- */
const teamTag = ({ key, icon, name }) => `<span class="team-tag" style="--team: var(--team-${key})"><b>${icon}</b><span> ${name}</span></span>`;

function drawTags(pawns) {
  find('#tags').innerHTML = pawns.map((pawn) =>
    `<div class="tag ${pawn.isTurn ? 'tag--turn' : ''}">${teamTag(pawn)}</div>`).join('');
}

const isShared = (pawn, pawns) => stateName !== 'largada' && pawns.some((other) => other !== pawn && Math.hypot(other.x - pawn.x, other.z - pawn.z) < 0.9);

/** The one in front keeps its place, and the others go up until they are clear, or aside at the top. */
function placeTags(pawns, board) {
  const area = find('#tags');
  const highest = layout === 'mesa' ? find('#turn').offsetHeight + 4 : 4;
  const taken = [];
  const tags = pawns.map((pawn, index) => ({ element: area.children[index], ...board.project(pawn, 1.15 * pawn.scale + (isShared(pawn, pawns) ? SHARED_TAG_RISE : 0)) }));
  for (const { element, x, y } of tags.sort((one, other) => other.y - one.y)) {
    const [width, height] = [element.offsetWidth, element.offsetHeight];
    let left = x * area.clientWidth - width / 2;
    let top = Math.max(y * area.clientHeight - height, highest);
    for (const other of [...taken].sort((one, next) => next.top - one.top)) {
      if (left < other.right && left + width > other.left && top < other.bottom && top + height > other.top) top = other.top - height - 2;
    }
    if (top < highest) {
      top = highest;
      for (const other of [...taken].sort((one, next) => next.left - one.left)) {
        if (left < other.right && left + width > other.left && top < other.bottom && top + height > other.top) left = other.left - width - 2;
      }
    }
    taken.push({ left, right: left + width, top, bottom: top + height });
    element.style.transform = `translate(${left}px, ${top}px)`;
  }
}

/* ---------- Dice ---------- */
function drawDie(moment, time) {
  const isRolling = moment.type === 'roll';
  const isShown = state.waiting || isRolling || moment.type === 'result' || (sequence?.kind === 'category' && moment.type === 'announce');
  find('#dice').hidden = !isShown;
  if (!isShown) return;
  const kind = sequence?.kind ?? 'movement';
  const number = sequence?.number ?? 1;
  const progress = isRolling && !reducedMotion.matches ? moment.progress : 1;
  if (mode === '3d') return die.draw({ kind, number, progress });
  const face = progress < 1 ? Math.floor(time * ROLLING_FACES_PER_SECOND) % 6 : number - 1;
  find('#simple-die').src = faceImages[kind][face];
}

/* ---------- Texts ---------- */
const category = ({ key, name, icon }) => `<span class="category" style="--category: var(--category-${key})"><span class="category__icon"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${icon}</svg></span>${name}</span>`;
const spaceName = (space) => (space <= 0 ? 'Largada' : space >= state.size ? 'Chegada' : `Casa ${space}`);

function describe({ type, effect }) {
  const { kind, number } = sequence ?? {};
  const spaces = `${number} ${number === 1 ? 'Casa' : 'Casas'}`;
  if (state.loop) return ['Andando', 'A Equipe anda junto'];
  return {
    still: () => [state.title ?? 'Vez da Equipe', state.text ?? 'Role o Dado de categoria no celular'],
    roll: () => [kind === 'category' ? 'Dado de categoria' : 'Dado de movimento', 'Rolando…'],
    result: () => (kind === 'category' ? ['Dado de categoria', category(CATEGORIES[number - 1])] : ['Dado de movimento', `Avance ${spaces}`]),
    walk: () => ['Andando', `Saiu ${number} no dado`],
    effect: () => ['Casa especial', SPECIALS[effect].name],
    announce: () => (kind === 'category' ? ['Categoria', category(CATEGORIES[number - 1])] : state.ending ?? ['Fim do Turno', `Parou na ${spaceName(sequence.steps.at(-1).to)}`]),
  }[type]();
}

function drawTexts(moment) {
  const [turn] = state.teams;
  const [title, text] = describe(moment);
  const performer = turn.members[0];
  find('#turn').style.setProperty('--team', `var(--team-${turn.key})`);
  find('#turn').innerHTML = `
    <p class="turn__team"><b>${turn.icon}</b> ${turn.name}</p>
    <img class="turn__figure" src="../identidade-visual/figures/${performer.model}-parado.webp" alt="">
    <p class="turn__performer"><small>Atuante</small>${performer.name}</p>
    <p class="turn__status"><strong>${title}</strong>${text}</p>`;

  const space = Math.round(moment.space);
  const teams = state.teams.map((team, index) => ({ ...team, isTurn: index === 0, space: index === 0 ? space : team.space }));
  find('#standings').innerHTML = layout === 'estrada' ? drawRuler(teams) : drawList(teams);

  const isCategory = sequence?.kind === 'category';
  const result = moment.type === 'result' && !isCategory ? `+${sequence.number}` : moment.type === 'effect' ? SPECIALS[moment.effect].name : '';
  find('#result').hidden = !result;
  find('#result').textContent = result;
  find('#result').dataset.effect = moment.effect ?? '';

  const isAnnounced = moment.type === 'announce' && state.announce;
  find('#announce').hidden = !isAnnounced;
  if (!isAnnounced) return;
  const [heading, details] = state.announce;
  find('#announce').innerHTML = `<h2>${isCategory ? category(CATEGORIES[sequence.number - 1]) : heading}</h2><p>${details}</p>`;
}

/** From the one ahead to the last one. */
function drawList(teams) {
  return teams.toSorted((one, other) => other.space - one.space).map((team) => `
    <li class="${team.isTurn ? 'is-turn' : ''}" style="--team: var(--team-${team.key}); --done: ${team.space / state.size}">
      <span class="standings__team"><b>${team.icon}</b> ${team.name}</span><span class="standings__space">${spaceName(team.space)}</span></li>`).join('');
}

/** The whole Board in one row: the road only shows what is near. */
function drawRuler(teams) {
  const specials = specialsOf(state.size);
  return Array.from({ length: state.size + 1 }, (_, position) => {
    const here = teams.filter(({ space }) => space === position);
    const label = position === 0 ? 'Largada' : position === state.size ? 'Chegada' : specials[position] ? SPECIALS[specials[position]].mark.replace('Todos', 'T') : position % 5 ? '' : position;
    return `<li class="ruler__space" data-effect="${specials[position] ?? ''}"><span class="ruler__teams">${here.map(({ key, icon, isTurn }) =>
      `<b class="${isTurn ? 'is-turn' : ''}" style="--team: var(--team-${key})">${icon}</b>`).join('')}</span><span class="ruler__label">${label}</span></li>`;
  }).join('');
}

/* ---------- Switcher ---------- */
function drawSwitcher() {
  const links = (entries, current, address) => entries.map(([key, label]) =>
    `<a href="#${address(key)}" ${key === current ? 'aria-current="true"' : ''}>${label}</a>`).join('');
  find('#layouts').innerHTML = links(Object.entries(LAYOUT_NAMES), layout, (key) => `${key}/${mode}/${stateName}`);
  find('#modes').innerHTML = links(Object.entries(MODES), mode, (key) => `${layout}/${key}/${stateName}`);
  find('#states').innerHTML = links(Object.entries(STATES).map(([key, { label }]) => [key, label]), stateName, (key) => `${layout}/${mode}/${key}`);
  find('#replay').disabled = !STATES[stateName].roll;
}
