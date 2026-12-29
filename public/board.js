/**
 * @file Draws the Tabuleiro, its Peões and the final positions on the shared screen.
 */

/**
 * @typedef {{ id: string, name: string, color: string, position?: number }} BoardTeam
 */

/**
 * Replaces the list contents with one item per Casa, from the largada (0) to the
 * chegada, each holding the Peões standing on it: the Equipe's color with its
 * name, for whoever can't tell colors apart. A Peão past the chegada stands on it.
 *
 * @param {HTMLElement} list - The `<ol>` to fill.
 * @param {{ teams: BoardTeam[], boardSpaces: number }} view - The view received.
 */
export function drawBoard(list, { teams, boardSpaces }) {
  const spaces = [];
  for (let space = 0; space <= boardSpaces; space += 1) {
    const item = document.createElement('li');
    item.className = 'space';
    const label = document.createElement('span');
    label.className = 'space-number';
    label.textContent = space === 0 ? 'Largada' : space === boardSpaces ? `${space} Chegada` : String(space);
    item.append(label);
    for (const team of teams.filter((other) => Math.min(other.position ?? 0, boardSpaces) === space)) {
      const pawn = document.createElement('span');
      pawn.className = 'pawn';
      pawn.style.background = team.color;
      pawn.textContent = team.name;
      item.append(pawn);
    }
    spaces.push(item);
  }
  list.replaceChildren(...spaces);
}

/**
 * Lists the Equipes from the farthest Peão to the nearest, for the end of the Partida.
 *
 * @param {{ teams: BoardTeam[] }} view - The view received.
 * @returns {string[]} One line per Equipe, e.g. "1º Equipe Azul — Casa 21".
 */
export function finalStandings({ teams }) {
  return [...teams]
    .sort((first, second) => (second.position ?? 0) - (first.position ?? 0))
    .map((team, index) => `${index + 1}º Equipe ${team.name} — Casa ${team.position ?? 0}`);
}
