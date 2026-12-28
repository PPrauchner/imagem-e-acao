/**
 * @file Draws the list of who has joined, shared by both pages.
 */

/**
 * Replaces the list contents with the Jogadores' names.
 *
 * @param {HTMLElement} list - The `<ul>` to fill.
 * @param {{ name: string }[]} players - Jogadores in the view.
 */
export function drawPlayers(list, players) {
  list.replaceChildren(...players.map((player) => {
    const item = document.createElement('li');
    item.textContent = player.name;
    return item;
  }));
}
