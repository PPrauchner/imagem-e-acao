/** @file Fake data and texts of the prototype of the Tabuleiro (issue #38). */

/** Name and figure. */
const PLAYERS = {
  Bia: 'female-b', Caio: 'worker', Duda: 'robot', Léo: 'male-a', Nina: 'alien', Rafa: 'male-g', Téo: 'knight', Malu: 'female-c',
  Gil: 'zombie', Iara: 'female-f', Jonas: 'male-c', Lia: 'female-a', Otto: 'male-b', Sol: 'female-e', Vera: 'soldier', Zeca: 'male-e',
};
export const TEAMS = {
  orange: ['Laranja', '★'], blue: ['Azul', '●'], green: ['Verde', '▲'], pink: ['Rosa', '◆'],
  yellow: ['Amarela', '■'], turquoise: ['Turquesa', '♪'], red: ['Vermelha', '✚'], gray: ['Cinza', '☾'],
};

/** In the order of the faces of the die. The same icons as in `../identidade-visual/main.js`. */
export const CATEGORIES = [
  ['person', 'Pessoa ou animal', '<g fill="currentColor" stroke="none"><ellipse cx="5" cy="11" rx="2" ry="2.7"/><ellipse cx="9.5" cy="6" rx="2" ry="2.9"/><ellipse cx="14.5" cy="6" rx="2" ry="2.9"/><ellipse cx="19" cy="11" rx="2" ry="2.7"/><path d="M12 11c3 0 6 4 6 7 0 2-1.500 3-3 3-1.200 0-2-.6-3-.6s-1.800.6-3 .6c-1.500 0-3-1-3-3 0-3 3-7 6-7z"/></g>'],
  ['object', 'Objeto', '<path d="M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8"/>'],
  ['action', 'Ação', '<circle cx="15" cy="4" r="1.600" fill="currentColor"/><path d="M5 11l4-3.500 5 1.500-3 5 4 3v5M11 14l-2.500 4H4M13.500 9.500l2.500 3h4"/>'],
  ['abstract', 'Abstrato', '<path d="M7.500 15.500a4.300 4.300 0 0 1-.5-8.500 5.300 5.300 0 0 1 10-1 4.800 4.800 0 0 1 0 9.500z"/><circle cx="7" cy="19" r="1.300"/><circle cx="4" cy="22" r=".5"/>'],
  ['leisure', 'Lazer', '<path d="M12 2l6 6.500L12 17 6 8.500zM12 2v15M6 8.500h12M12 17c0 3-4 1.500-4 5"/>'],
  ['famous', 'Famosos', '<path fill="currentColor" d="M12 2.500l2.900 6.100 6.600.9-4.800 4.600 1.200 6.600-5.900-3.200-5.900 3.200 1.200-6.600-4.800-4.600 6.600-.9z"/>'],
].map(([key, name, icon]) => ({ key, name, icon }));

/** `mark` fits the Space. The same places as in `src/game/board.js`. */
export const SPECIALS = {
  'advance-2': { mark: '+2', name: 'Avance 2' },
  'go-back-2': { mark: '−2', name: 'Volte 2' },
  'all-play': { mark: 'Todos', name: 'Todos jogam' },
};
const SPECIAL_SPACES = {
  20: { 'advance-2': [4, 12], 'go-back-2': [8, 17], 'all-play': [6, 14] },
  30: { 'advance-2': [4, 13, 22], 'go-back-2': [8, 18, 27], 'all-play': [6, 15, 24] },
  40: { 'advance-2': [4, 13, 22, 31], 'go-back-2': [8, 18, 27, 37], 'all-play': [6, 15, 24, 34] },
};
/** @returns {Record<number, string>} The effect by Space. */
export const specialsOf = (size) => Object.fromEntries(Object.entries(SPECIAL_SPACES[size])
  .flatMap(([type, spaces]) => spaces.map((space) => [space, type])));

const team = (key, space, ...names) => ({
  key, space, name: TEAMS[key][0], icon: TEAMS[key][1],
  members: names.map((name) => ({ name, model: PLAYERS[name] })),
});
/** The first one has the turn. */
const four = (orange, blue, green, pink) => [
  team('orange', orange, 'Bia', 'Caio'), team('blue', blue, 'Duda', 'Léo'),
  team('green', green, 'Nina', 'Rafa', 'Gil'), team('pink', pink, 'Téo', 'Malu'),
];
const WAITING = { title: 'Acertou!', text: 'Bia, role o dado no celular' };
const roll = (size, from, number, others, announce, more = {}) => ({
  size, teams: four(from, ...others), roll: { kind: 'movement', number, ...more }, announce,
});

/**
 * `wide`: the camera shows the whole Board. `roll`: a result to tell. `loop`: only walks, again
 * and again. `waiting`: the idle die on the screen.
 */
export const STATES = {
  casas20: { label: '20 Casas', size: 20, wide: true, teams: four(9, 3, 16, 12) },
  casas30: { label: '30 Casas', size: 30, wide: true, teams: four(14, 5, 25, 19) },
  casas40: { label: '40 Casas', size: 40, wide: true, teams: four(20, 7, 33, 16) },
  largada: {
    label: 'Largada: 8 Equipes', size: 40, wide: true,
    teams: [
      team('orange', 0, 'Bia', 'Caio'), team('blue', 0, 'Duda', 'Léo'), team('green', 0, 'Nina', 'Rafa'), team('pink', 0, 'Téo', 'Malu'),
      team('yellow', 0, 'Gil', 'Iara'), team('turquoise', 0, 'Jonas', 'Lia'), team('red', 0, 'Otto', 'Sol'), team('gray', 0, 'Vera', 'Zeca'),
    ],
  },
  grande: {
    label: 'Equipe de 8', size: 30,
    teams: [
      team('green', 11, 'Nina', 'Rafa', 'Gil', 'Iara', 'Jonas', 'Lia', 'Otto', 'Sol'),
      team('orange', 9, 'Bia', 'Caio'), team('blue', 16, 'Duda', 'Léo', 'Vera'), team('pink', 11, 'Téo', 'Malu'),
    ],
  },
  mesma: { label: 'Mesma Casa', size: 30, teams: four(12, 12, 12, 12) },
  vez: { label: 'De quem é a vez', size: 30, teams: four(9, 4, 21, 14), title: 'Vez da Equipe', text: 'Role o Dado de categoria no celular' },
  juntos: {
    label: 'Andando juntos', size: 30, loop: true, roll: { kind: 'movement', number: 11, isPhysical: true },
    teams: [team('green', 1, 'Nina', 'Rafa', 'Gil'), team('orange', 8, 'Bia', 'Caio'), team('blue', 17, 'Duda', 'Léo')],
  },
  categoria: {
    label: 'Dado de categoria', size: 30, teams: four(9, 4, 21, 14), roll: { kind: 'category', number: 2 },
    announce: ['Objeto', 'Bia, pegue a Carta no celular'],
  },
  espera: { label: 'Esperando o dado', size: 30, teams: four(8, 4, 21, 14), waiting: true, ...WAITING },
  esperafisico: {
    label: 'Esperando o Dado físico', size: 30, teams: four(8, 4, 21, 14),
    title: 'Acertou!', text: 'Rolem na mesa e informem o número',
  },
  movimento: {
    label: 'Dado de movimento', ...roll(30, 7, 3, [4, 21, 14], ['Casa 10', 'Agora é a vez da Equipe Azul: Duda']),
  },
  avance: { label: 'Sequência: avance 2', ...roll(30, 8, 5, [4, 21, 14], ['Casa 15', 'Agora é a vez da Equipe Azul: Duda']) },
  volte: { label: 'volte 2', ...roll(30, 13, 5, [4, 21, 11], ['Casa 16', 'Agora é a vez da Equipe Azul: Duda']) },
  todos: { label: 'todos jogam', ...roll(30, 10, 5, [4, 21, 13], ['Todos jogam!', 'Bia faz a mímica. Todas as Equipes podem adivinhar']), ending: ['Todos jogam', 'Desafio aberto'] },
  vitoria: { label: 'vitória', ...roll(30, 26, 6, [18, 21, 24], ['Equipe Laranja venceu!', 'Bia e Caio chegaram primeiro']), hasWinner: true, ending: ['Fim da Partida', 'Primeira na Chegada'] },
  fisico: { label: 'com Dado físico', ...roll(30, 8, 5, [4, 21, 14], ['Casa 15', 'Agora é a vez da Equipe Azul: Duda'], { isPhysical: true }) },
};
