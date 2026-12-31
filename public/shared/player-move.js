/** @file The Host's panel to move a Player to another Team, or include who came late. */
import { sendFromHost } from './host-action.js';
import { createTeamButton } from './host-button.js';

const panel = document.querySelector('#player-move');
const choice = document.querySelector('#player-move-choice');
const teamButtons = document.querySelector('#player-move-teams');
const wait = document.querySelector('#player-move-wait');
const error = document.querySelector('#player-move-error');

let view = null;
/** Who the Host picked in the list; empty until they do, so that nobody is moved by default. */
let pickedId = '';
/** What the panel was drawn from. */
let drawnFrom = null;

// It is at the bottom of the window, so it opens out of sight.
panel.addEventListener('toggle', () => {
  if (panel.open) panel.scrollIntoView({ block: 'nearest' });
  else pick('');
});

/** @param {import('../../src/server/view.js').View} received */
export function drawPlayerMove(received) {
  view = received;
  const { teams, players, matchPhase, moment } = view;
  error.textContent = '';
  panel.hidden = view.resumeChoice || matchPhase === 'finished' || teams.length === 0;
  wait.hidden = matchPhase === 'preparation' || moment.phase === 'turn-done';

  // Replaced only when they change: a view that arrives during a tap must not undo it.
  const source = JSON.stringify([
    players,
    teams.map(({ id, playerIds }) => [id, playerIds.toSorted()]),
    wait.hidden,
  ]);
  if (source === drawnFrom) return;
  drawnFrom = source;
  drawChoice();
  drawTeamButtons();
}

export function listenToPlayerMove() {
  choice.addEventListener('change', () => {
    pick(choice.value);
  });
}

function pick(playerId) {
  pickedId = playerId;
  choice.value = playerId;
  drawTeamButtons();
}

/** Who has no Team comes first: they are the ones waiting for the Host. */
function drawChoice() {
  const options = view.players
    .map(({ id, name }) => ({ id, name, team: findTeamOf(id) }))
    .toSorted((one, other) => Boolean(one.team) - Boolean(other.team))
    .map(({ id, name, team }) => new Option(`${name} (${team?.name ?? 'sem Equipe'})`, id));
  choice.replaceChildren(new Option('Escolha', ''), ...options);
  if (!view.players.some(({ id }) => id === pickedId)) pickedId = '';
  choice.value = pickedId;
}

function drawTeamButtons() {
  const current = findTeamOf(pickedId);
  teamButtons.replaceChildren(
    ...view.teams.map((team) => {
      const button = createTeamButton(team, () =>
        sendFromHost(
          view.moment,
          { type: 'move-player', playerId: pickedId, teamId: team.id },
          error,
        ),
      );
      button.disabled = !wait.hidden || pickedId === '' || team === current;
      return button;
    }),
  );
}

function findTeamOf(playerId) {
  return view.teams.find(({ playerIds }) => playerIds.includes(playerId));
}
