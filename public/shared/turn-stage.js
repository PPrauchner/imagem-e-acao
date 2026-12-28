/** @file The Turn in progress on the shared screen: Category, time and the last result. */
import { drawCategory } from '/common/category-tag.js';
import { drawClock } from '/common/clock.js';
import { SPECIAL_SPACES } from './special-spaces.js';

const stage = document.querySelector('#turn-stage');
const category = document.querySelector('#turn-category');
const clock = document.querySelector('#turn-clock');
const timeUp = document.querySelector('#time-up');
const result = document.querySelector('#last-result');
const outcome = document.querySelector('#last-outcome');
const lastCategory = document.querySelector('#last-category');
const revealedCard = document.querySelector('#revealed-card');
const movementRoll = document.querySelector('#movement-roll');
const movementEffect = document.querySelector('#movement-effect');

/** @param {import('../../src/server/view.js').View} view */
export function drawTurnStage(view) {
  const { turn, teams, lastResult, moment } = view;
  stage.hidden = !turn?.category;
  drawCategory(category, turn?.category ?? null);
  drawClock(clock, view);
  timeUp.hidden = moment.phase !== 'awaiting-result';

  result.hidden = lastResult === null;
  if (lastResult === null) return;
  const team = teams.find(({ id }) => id === lastResult.teamId);
  result.dataset.teamColor = team.color;
  outcome.textContent =
    `A Equipe ${team.name} ${lastResult.correct ? 'acertou' : 'errou'}. A Carta era:`;
  drawCategory(lastCategory, lastResult.category);
  revealedCard.textContent = lastResult.card;
  movementRoll.hidden = lastResult.movementRoll === null;
  movementRoll.textContent = `Dado de movimento: ${lastResult.movementRoll}`;

  const { effect } = lastResult;
  movementEffect.hidden = effect === null;
  if (effect === null) return;
  movementEffect.textContent = `Casa ${effect.space}: ${SPECIAL_SPACES[effect.type].name}!`;
}
