/**
 * @file Player page: joins with just a name and keeps the identifier on the
 * phone, so reloading or reopening the page brings back the same Jogador.
 */

import { keepConnected } from '/static/connection.js';
import { drawPlayers } from '/static/players-list.js';

const ID_KEY = 'imagem-e-acao.playerId';
const form = document.getElementById('join');
const me = document.getElementById('me');
let view = null;
let connectedAs = null;

const connection = keepConnected({
  document,
  createSource: (url) => new EventSource(url),
  url: () => {
    connectedAs = localStorage.getItem(ID_KEY);
    return connectedAs ? `/events?playerId=${encodeURIComponent(connectedAs)}` : '/events';
  },
  onView: (received) => {
    view = received;
    // An identifier the server doesn't know is useless: register again.
    if (connectedAs && !view.me) localStorage.removeItem(ID_KEY);
    draw();
  },
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const name = form.elements.name.value;
  const response = await fetch('/actions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'join', name, ...view.stamp }),
  });
  const answer = await response.json();
  if (answer.accepted) {
    localStorage.setItem(ID_KEY, answer.playerId);
    connection.reconnect();
  }
});

function draw() {
  form.hidden = Boolean(view.me);
  me.hidden = !view.me;
  me.textContent = view.me ? `Você é ${view.me.name}` : '';
  const status = document.getElementById('status');
  status.textContent = view.resumeChoice ? 'Aguardando o Anfitrião continuar a Partida.'
    : view.match.phase === 'finished' ? 'Partida encerrada.' : '';
  status.hidden = !status.textContent;
  drawPlayers(document.getElementById('players'), view.players);
}
