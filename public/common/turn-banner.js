/** @file Shows whose turn it is: the Team and its Performer. Used by both pages. */

const banner = document.querySelector('#turn-banner');
const teamName = document.querySelector('#turn-team');
const performerName = document.querySelector('#turn-performer');

/** @param {import('../../src/server/view.js').View} view */
export function drawTurnBanner({ turn, teams, players, me }) {
  banner.hidden = turn === null;
  if (turn === null) return;

  const team = teams.find(({ id }) => id === turn.teamId);
  banner.dataset.teamColor = team.color;
  teamName.textContent = `Vez da Equipe ${team.name}`;
  const performer = players.find(({ id }) => id === turn.performerId);
  performerName.textContent =
    performer.id === me?.id ? 'É você quem atua!' : `Quem atua: ${performer.name}`;
}
