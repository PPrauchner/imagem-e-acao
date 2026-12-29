/** @file Announces the end of the Match and its winner. Used by both pages. */

const banner = document.querySelector('#victory');
const winnerName = document.querySelector('#winner-name');

/** @param {import('../../src/server/view.js').View} view */
export function drawVictory({ matchPhase, winnerId, teams }) {
  banner.hidden = matchPhase !== 'finished';
  if (banner.hidden) return;
  const winner = teams.find(({ id }) => id === winnerId);
  if (winner === undefined) {
    // The Host ended it before any Team reached the finish.
    delete banner.dataset.teamColor;
    winnerName.textContent = 'Partida encerrada';
    return;
  }
  banner.dataset.teamColor = winner.color;
  winnerName.textContent = `${winner.icon} Equipe ${winner.name} venceu!`;
}
