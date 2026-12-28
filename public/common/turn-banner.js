/** @file Shows whose turn it is: the Team and its Performer. Used by both pages. */

const banner = document.querySelector('#turn-banner');
const teamName = document.querySelector('#turn-team');
const performerName = document.querySelector('#turn-performer');
const allPlay = document.querySelector('#turn-all-play');

/** @param {import('../../src/server/view.js').View} view */
export function drawTurnBanner({ moment, turn, teams, players, lastResult, me }) {
  banner.hidden = turn === null;
  if (turn === null) return;

  const isMoving = moment.phase === 'awaiting-movement-roll';
  // In "Todos jogam", the Team that got it right may not be the one whose Turn it is.
  const teamId = isMoving ? lastResult.teamId : turn.teamId;
  const team = teams.find(({ id }) => id === teamId);
  banner.dataset.teamColor = team.color;
  teamName.textContent = `${team.icon} ${isMoving ? '' : 'Vez da '}Equipe ${team.name}`;
  allPlay.hidden = !moment.allPlay || isMoving;
  if (isMoving) {
    performerName.textContent = 'Acertou! Falta o Dado de movimento.';
    return;
  }
  const performer = players.find(({ id }) => id === turn.performerId);
  performerName.textContent =
    performer.id === me?.id ? 'É você quem atua!' : `Quem atua: ${performer.name}`;
}
