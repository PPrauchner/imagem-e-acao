/** @file The Turn in progress on the shared screen: Category, time and the revealed Card. */
import { drawClock } from '/common/clock.js';

const stage = document.querySelector('#turn-stage');
const category = document.querySelector('#turn-category');
const clock = document.querySelector('#turn-clock');
const timeUp = document.querySelector('#time-up');
const result = document.querySelector('#last-result');
const outcome = document.querySelector('#last-outcome');
const revealedCard = document.querySelector('#revealed-card');

/** @param {import('../../src/server/view.js').View} view */
export function drawTurnStage(view) {
  const { turn, teams, lastResult, moment } = view;
  stage.hidden = !turn?.category;
  category.textContent = turn?.category?.name ?? '';
  drawClock(clock, view);
  timeUp.hidden = moment.phase !== 'awaiting-result';

  result.hidden = lastResult === null;
  if (lastResult === null) return;
  const team = teams.find(({ id }) => id === lastResult.teamId);
  result.dataset.teamColor = team.color;
  outcome.textContent =
    `A Equipe ${team.name} ${lastResult.correct ? 'acertou' : 'errou'}. ` +
    `A Carta de ${lastResult.category.name} era:`;
  revealedCard.textContent = lastResult.card;
}
