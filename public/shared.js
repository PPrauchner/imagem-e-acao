/**
 * @file Shared screen: shows who has joined, always up to date, and holds the
 * controls of the Anfitrião. The server only accepts those from this page open
 * on the notebook itself.
 */

import { keepConnected } from '/static/connection.js';
import { drawPlayers } from '/static/players-list.js';

let view = null;

document.getElementById('address').textContent = `${location.host}/jogador`;

keepConnected({
  document,
  createSource: (url) => new EventSource(url),
  url: () => '/events',
  onView: (received) => {
    view = received;
    draw();
  },
});

document.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button || !view) return;
  if (button.dataset.confirm && !confirm(button.dataset.confirm)) return;
  fetch('/actions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: button.dataset.action, ...view.stamp }),
  });
});

function draw() {
  const notice = document.getElementById('notice');
  notice.hidden = !view.notice;
  notice.textContent = view.notice ?? '';
  document.getElementById('resume').hidden = !view.resumeChoice;
  document.getElementById('host-panel').hidden = view.resumeChoice;
  document.getElementById('finished').hidden = view.match.phase !== 'finished';
  drawPlayers(document.getElementById('players'), view.players);
}
