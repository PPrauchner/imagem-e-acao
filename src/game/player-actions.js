/** @file Rules about who is in the game. */
import { Refusal } from './refusal.js';
import { MATCH_PHASES } from './state.js';
import { settleTeams } from './team-actions.js';
import { listTeamless } from './teams.js';

/** Fits the shared screen in large type. The join form repeats it as `maxlength`. */
const MAX_NAME_LENGTH = 20;

const MAX_PLAYERS = 16;

/**
 * @param {unknown} name - Whatever the phone sent.
 * @returns {string} The name without extra spaces.
 * @throws {Refusal} If it is empty or too long.
 */
function cleanName(name) {
  const clean = typeof name === 'string' ? name.trim().replace(/\s+/g, ' ') : '';
  if (clean === '') throw new Refusal('Digite seu nome.');
  if (clean.length > MAX_NAME_LENGTH) {
    throw new Refusal(`Use um nome de até ${MAX_NAME_LENGTH} letras.`);
  }
  return clean;
}

/** Two names are the same to people whatever the case, and phones may encode accents apart. */
function nameKey(name) {
  return name.normalize('NFC').toLocaleLowerCase('pt-BR');
}

/**
 * @param {import('./state.js').Player[]} players
 * @param {string} name - Already clean.
 * @returns {import('./state.js').Player | undefined}
 */
function findByName(players, name) {
  return players.find((player) => nameKey(player.name) === nameKey(name));
}

/**
 * @param {string} name - Already clean.
 * @param {import('./state.js').Player[]} players - Who else is in the game.
 * @throws {Refusal} If one of them has it.
 */
function refuseNameInUse(name, players) {
  const owner = findByName(players, name);
  if (owner) throw new Refusal(`O nome ${owner.name} já está em uso.`, 'name-in-use');
}

/**
 * A guest becomes a Player.
 *
 * @param {import('./state.js').GameState} state
 * @param {{name: unknown, token: string}} action - The token is issued by the server.
 * @returns {import('./state.js').GameState}
 * @throws {Refusal} If the name is not valid or is in use, or the game is full.
 */
function join(state, { name, token }) {
  const clean = cleanName(name);
  // Before the limit: who is coming back to a full game is offered "Sou eu".
  refuseNameInUse(clean, state.players);
  if (state.players.length >= MAX_PLAYERS) {
    throw new Refusal(`A Sala já tem ${MAX_PLAYERS} Jogadores, o máximo. Não dá para entrar agora.`);
  }
  const player = { id: `p${state.nextPlayerNumber}`, name: clean, token };
  const joined = {
    ...state,
    players: [...state.players, player],
    nextPlayerNumber: state.nextPlayerNumber + 1,
  };
  return state.match.phase === MATCH_PHASES.PREPARATION ? settleTeams(joined) : joined;
}

/**
 * "Sou eu": the phone of a guest takes the place of the Player with that name. The Player
 * keeps the id, so the Teams and the Turn go on, but the token of the previous phone is no
 * longer anyone's. Friends trust each other: nothing proves who is asking.
 *
 * @param {import('./state.js').GameState} state
 * @param {{name: unknown, token: string}} action - The token is issued by the server.
 * @returns {import('./state.js').GameState}
 * @throws {Refusal} If nobody has that name.
 */
function claim(state, { name, token }) {
  const owner = findByName(state.players, cleanName(name));
  if (!owner) throw new Refusal('Ninguém está usando esse nome. Toque em Entrar.');
  return {
    ...state,
    players: state.players.map((player) => (player === owner ? { ...player, token } : player)),
    lastClaim: { number: (state.lastClaim?.number ?? 0) + 1, name: owner.name },
  };
}

/**
 * A Player corrects their own name.
 *
 * @param {import('./state.js').GameState} state
 * @param {{name: unknown, actor: {playerId: string}}} action
 * @returns {import('./state.js').GameState}
 * @throws {Refusal} If the Match has started, or the name is not valid or is someone else's.
 */
function rename(state, { name, actor }) {
  if (state.match.phase !== MATCH_PHASES.PREPARATION) {
    throw new Refusal('O nome só pode ser corrigido antes do início.');
  }
  const clean = cleanName(name);
  refuseNameInUse(clean, state.players.filter(({ id }) => id !== actor.playerId));
  return {
    ...state,
    players: state.players.map((player) =>
      player.id === actor.playerId ? { ...player, name: clean } : player,
    ),
  };
}

/**
 * The Host removes a registration. Its phone is a guest again, and may join once more. A Team
 * goes on with who is left, even if too few to start, or goes away with its last Player. With the
 * free choice, there may be one Team less.
 *
 * During the Match, only who has no Team can be removed, and nothing else changes.
 *
 * @param {import('./state.js').GameState} state
 * @param {{playerId: unknown}} action
 * @returns {import('./state.js').GameState}
 * @throws {Refusal} If there is no such Player, the Match is over, or it is in progress and the
 *   Player is in a Team.
 */
function removePlayer(state, { playerId }) {
  if (state.match.phase === MATCH_PHASES.FINISHED) {
    throw new Refusal('Com a Partida encerrada, não dá para remover um cadastro.');
  }
  if (!state.players.some(({ id }) => id === playerId)) {
    throw new Refusal('Esse Jogador já não está no jogo.');
  }
  const removed = {
    ...state,
    players: state.players.filter(({ id }) => id !== playerId),
    absentPlayerIds: state.absentPlayerIds.filter((id) => id !== playerId),
  };
  if (state.match.phase === MATCH_PHASES.IN_PROGRESS) {
    if (!listTeamless(state).some(({ id }) => id === playerId)) {
      throw new Refusal('Durante a Partida, só dá para remover quem está sem Equipe.');
    }
    return removed;
  }
  return settleTeams({
    ...removed,
    teams: state.teams.map((team) => ({
      ...team,
      playerIds: team.playerIds.filter((id) => id !== playerId),
    })),
  });
}

/** @type {Record<string, import('./game.js').ActionRule>} */
export const playerActions = {
  join: { by: 'guest', apply: join },
  claim: { by: 'guest', apply: claim },
  rename: { by: 'player', apply: rename },
  'remove-player': { by: 'host', apply: removePlayer },
};
