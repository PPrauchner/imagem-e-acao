/** @file Announces the winner of the Match. Used by both pages. */

const banner = document.querySelector('#victory');
const winnerName = document.querySelector('#winner-name');

/** @param {import('../../src/server/view.js').View} view */
export function drawVictory({ winnerId, teams }) {
  const winner = teams.find(({ id }) => id === winnerId);
  banner.hidden = winner === undefined;
  if (winner === undefined) return;
  banner.dataset.teamColor = winner.color;
  winnerName.textContent = `${winner.icon} Equipe ${winner.name} venceu!`;
}
