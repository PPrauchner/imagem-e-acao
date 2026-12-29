/** @file Draws the Teams and who is still without one. Used by both pages. */
import { drawPlayerList } from '/common/player-list.js';

const section = document.querySelector('#teams');
const title = document.querySelector('#teams-title');
const teamList = document.querySelector('#team-list');
const teamless = document.querySelector('#teamless');
const teamlessList = document.querySelector('#teamless-list');

const TITLES = {
  preparation: 'Equipes',
  'in-progress': 'Ordem das Equipes',
  finished: 'Posições finais',
};

/** @param {import('../../src/server/view.js').View} view */
export function drawTeams({ matchPhase, boardSize, teams, players, absentPlayerIds, turn, me }) {
  section.hidden = teams.length === 0;
  title.textContent = TITLES[matchPhase];

  const playersById = new Map(players.map((player) => [player.id, player]));
  const hasEnded = matchPhase === 'finished';
  const listed = hasEnded ? teams.toSorted((one, other) => other.position - one.position) : teams;
  teamList.replaceChildren(
    ...listed.map((team) => {
      const members = team.playerIds.map((id) => playersById.get(id));
      const card = createTeamCard(team, { players: members, absentPlayerIds, me });
      card.classList.toggle('team-card--playing', team.id === turn?.teamId);
      if (matchPhase !== 'preparation') card.append(createPosition(team, boardSize));
      return card;
    }),
  );

  const placed = new Set(teams.flatMap(({ playerIds }) => playerIds));
  const waiting = players.filter(({ id }) => !placed.has(id));
  teamless.hidden = waiting.length === 0;
  drawPlayerList(teamlessList, { players: waiting, absentPlayerIds, me });
}

function createPosition({ position }, boardSize) {
  const element = document.createElement('p');
  element.className = 'team-card__position';
  element.textContent = `Casa ${position}`;
  if (position === 0) element.textContent = 'Largada';
  if (position === boardSize) element.textContent = 'Chegada';
  return element;
}

function createTeamCard({ name, color, icon }, members) {
  const card = document.createElement('li');
  card.className = 'team-card';
  card.dataset.teamColor = color;

  const heading = document.createElement('h3');
  heading.textContent = `${icon} Equipe ${name}`;
  const memberList = document.createElement('ul');
  memberList.className = 'player-list';
  drawPlayerList(memberList, members);
  card.append(heading, memberList);
  return card;
}
