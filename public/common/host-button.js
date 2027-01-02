/** @file Makes the Host's buttons that depend on the state of the game. */

/**
 * @param {string | number} label
 * @param {() => void} onTap
 * @returns {HTMLButtonElement}
 */
export function createHostButton(label, onTap) {
  const button = document.createElement('button');
  button.className = 'host-button';
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('click', onTap);
  return button;
}

/**
 * The button of a Team, in its color.
 *
 * @param {import('../../src/server/view.js').View['teams'][number]} team
 * @param {() => void} onTap
 * @returns {HTMLButtonElement}
 */
export function createTeamButton({ name, color, icon }, onTap) {
  const button = createHostButton(`${icon} ${name}`, onTap);
  button.dataset.teamColor = color;
  return button;
}
