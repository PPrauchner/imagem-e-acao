/**
 * @file Draws the Equipes, "Sem Equipe" and whose Turno it is, shared by both pages.
 */

/**
 * Replaces the list contents with one item per Equipe, its color next to its
 * name, plus "Sem Equipe" when somebody has none. An absent Jogador is told as such.
 *
 * @param {HTMLElement} list - The `<ul>` to fill.
 * @param {{ players: { id: string, name: string, teamId: string | null, absent?: boolean }[],
 *   teams: { id: string, name: string, color: string, playerIds: string[] }[] }} view - The view received.
 */
export function drawTeams(list, { players, teams }) {
  const nameOf = (id) => {
    const player = players.find((other) => other.id === id);
    return player ? `${player.name}${player.absent ? ' (ausente)' : ''}` : '?';
  };
  const items = teams.map((team) => item(`Equipe ${team.name}: ${team.playerIds.map(nameOf).join(', ')}`, team.color));
  const loose = players.filter((player) => player.teamId === null);
  if (teams.length && loose.length) items.push(item(`Sem Equipe: ${loose.map((player) => player.name).join(', ')}`, null));
  list.replaceChildren(...items);
}

/**
 * Tells whose Turno it is, in words.
 *
 * @param {{ players: { id: string, name: string }[], teams: { id: string, name: string, color: string }[],
 *   turn: { teamId: string, performerId: string } | null }} view - The view received.
 * @returns {{ text: string, color: string } | null} The text and the color of the Equipe; `null` in setup.
 */
export function whoseTurn({ players, teams, turn }) {
  if (!turn) return null;
  const team = teams.find(({ id }) => id === turn.teamId);
  const performer = players.find(({ id }) => id === turn.performerId);
  return { text: `Vez da Equipe ${team.name}: ${performer.name} atua`, color: team.color };
}

/**
 * @param {string} text - What the item says.
 * @param {string | null} color - Color of the Equipe, shown as a swatch.
 * @returns {HTMLLIElement} The item.
 */
function item(text, color) {
  const element = document.createElement('li');
  if (color) {
    const swatch = document.createElement('span');
    swatch.className = 'swatch';
    swatch.style.background = color;
    element.append(swatch);
  }
  element.append(text);
  return element;
}
