/** @file Draws who has joined. Used by both pages. */

/**
 * @param {HTMLElement} list
 * @param {import('../../src/server/view.js').View} view
 */
export function drawPlayerList(list, { players, absentPlayerIds, me }) {
  list.replaceChildren(
    ...players.map(({ id, name }) => {
      const item = document.createElement('li');
      item.className = 'player-list__item';
      item.classList.toggle('player-list__item--me', id === me?.id);
      item.textContent = absentPlayerIds.includes(id) ? `${name} (ausente)` : name;
      return item;
    }),
  );
}
