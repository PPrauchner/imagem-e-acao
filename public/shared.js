/**
 * @file Shared screen: shows who has joined, always up to date.
 */

import { keepConnected } from '/static/connection.js';
import { drawPlayers } from '/static/players-list.js';

document.getElementById('address').textContent = `${location.host}/jogador`;

keepConnected({
  document,
  createSource: (url) => new EventSource(url),
  url: () => '/events',
  onView: (view) => drawPlayers(document.getElementById('players'), view.players),
});
