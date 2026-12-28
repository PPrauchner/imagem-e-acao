/** @file Draws the Teams and who is still without one. Used by both pages. */
import { drawPlayerList } from '/common/player-list.js';

const section = document.querySelector('#teams');
const title = document.querySelector('#teams-title');
const teamList = document.querySelector('#team-list');
const teamless = document.querySelector('#teamless');
const teamlessList = document.querySelector('#teamless-list');

/** @param {import('../../src/server/view.js').View} view */
export function drawTeams({ teams, players, turn, me }) {
  section.hidden = teams.length === 0;
  title.textContent = turn ? 'Ordem das Equipes' : 'Equipes';

  const playersById = new Map(players.map((player) => [player.id, player]));
  teamList.replaceChildren(
    ...teams.map((team) => {
      const members = team.playerIds.map((id) => playersById.get(id));
      return createTeamCard(team, members, me, team.id === turn?.teamId);
    }),
  );

  const placed = new Set(teams.flatMap(({ playerIds }) => playerIds));
  const waiting = players.filter(({ id }) => !placed.has(id));
  teamless.hidden = waiting.length === 0;
  drawPlayerList(teamlessList, { players: waiting, me });
}

function createTeamCard({ name, color }, members, me, isPlaying) {
  const card = document.createElement('li');
  card.className = 'team-card';
  card.classList.toggle('team-card--playing', isPlaying);
  card.dataset.teamColor = color;

  const heading = document.createElement('h3');
  heading.textContent = `Equipe ${name}`;
  const memberList = document.createElement('ul');
  memberList.className = 'player-list';
  drawPlayerList(memberList, { players: members, me });
  card.append(heading, memberList);
  return card;
}
