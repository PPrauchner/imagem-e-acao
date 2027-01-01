/** @file The time, the Category and where each Team is, in text, for every Player. */
import { drawCategory } from '/common/category-tag.js';
import { drawClock } from '/common/clock.js';
import { describePosition, findTurnCategory } from './match-summary.js';

const section = document.querySelector('#match-status');
const category = document.querySelector('#status-category');
const clock = document.querySelector('#status-clock');
const timeUp = document.querySelector('#status-time-up');
const positions = document.querySelector('#status-positions');

/** @param {import('../../src/server/view.js').View} view */
export function drawMatchStatus(view) {
  const { moment, turn, teams, boardSize, me } = view;
  section.hidden = turn === null || me === null;
  drawClock(clock, view);
  if (section.hidden) return;

  drawCategory(category, findTurnCategory(view), 'Falta o Dado de categoria');
  timeUp.hidden = moment.phase !== 'awaiting-result';
  positions.replaceChildren(...teams.map((team) => createPosition(team, boardSize)));
}

function createPosition({ name, color, icon, position }, boardSize) {
  const item = document.createElement('li');
  item.className = 'match-status__position';
  item.dataset.teamColor = color;
  const team = document.createElement('strong');
  team.textContent = `${icon} Equipe ${name}`;
  const place = document.createElement('span');
  place.textContent = describePosition(position, boardSize);
  item.append(team, place);
  return item;
}
