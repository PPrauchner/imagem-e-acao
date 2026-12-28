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
  drawOutcome(teams.find(({ id }) => id === lastResult.teamId), lastResult.correct);
  drawCategory(lastCategory, lastResult.category);
  revealedCard.textContent = lastResult.card;
  movementRoll.hidden = lastResult.movementRoll === null;
  movementRoll.textContent = `Dado de movimento: ${lastResult.movementRoll}`;

  const { effect } = lastResult;
  movementEffect.hidden = effect === null;
  if (effect === null) return;
  movementEffect.textContent = `Casa ${effect.space}: ${SPECIAL_SPACES[effect.type].name}!`;
}

/** Without a Team, it was "Todos jogam" and nobody got it right. */
function drawOutcome(team, isCorrect) {
  if (team) result.dataset.teamColor = team.color;
  else delete result.dataset.teamColor;
  const summary = team
    ? `A Equipe ${team.name} ${isCorrect ? 'acertou' : 'errou'}`
    : 'Ninguém acertou';
  outcome.textContent = `${summary}. A Carta era:`;
}
