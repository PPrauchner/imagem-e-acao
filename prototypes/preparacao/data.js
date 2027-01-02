/** @file Fake data and texts of the prototype of the preparation (issue #36). */
const ROOM = { code: 'KMRT', link: 'exemplo.com.br/KMRT' };
const MAX_PLAYERS = 16;
const MIN_PLAYERS = 4;
const HOST_QR_SECONDS = 10;
const MAX_CATEGORIES = 6;

/** In order of arrival: name and figure. */
const PLAYERS = [
  ['Bia', 'female-b'], ['Caio', 'worker'], ['Duda', 'robot'], ['Léo', 'male-a'],
  ['Nina', 'alien'], ['Rafa', 'male-g'], ['Téo', 'knight'], ['Malu', 'female-c'],
  ['Gil', 'zombie'], ['Iara', 'female-f'], ['Jonas', 'male-c'], ['Lia', 'female-a'],
  ['Otto', 'male-b'], ['Sol', 'female-e'], ['Vera', 'soldier'], ['Zeca', 'male-e'],
].map(([name, model], id) => ({ id, name, model }));

const TEAMS = [
  ['orange', 'Laranja', '★'], ['blue', 'Azul', '●'], ['green', 'Verde', '▲'], ['pink', 'Rosa', '◆'],
  ['yellow', 'Amarela', '■'], ['turquoise', 'Turquesa', '♪'], ['red', 'Vermelha', '✚'], ['gray', 'Cinza', '☾'],
].map(([key, name, icon]) => ({ key, name, icon }));

/** The same icons as in `../identidade-visual/main.js`. */
const CATEGORIES = {
  'person': ['Pessoa ou animal', '<g fill="currentColor" stroke="none"><ellipse cx="5" cy="11" rx="2" ry="2.7"/><ellipse cx="9.5" cy="6" rx="2" ry="2.9"/><ellipse cx="14.5" cy="6" rx="2" ry="2.9"/><ellipse cx="19" cy="11" rx="2" ry="2.7"/><path d="M12 11c3 0 6 4 6 7 0 2-1.500 3-3 3-1.200 0-2-.6-3-.6s-1.800.6-3 .6c-1.500 0-3-1-3-3 0-3 3-7 6-7z"/></g>'],
  'object': ['Objeto', '<path d="M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8"/>'],
  'action': ['Ação', '<circle cx="15" cy="4" r="1.600" fill="currentColor"/><path d="M5 11l4-3.500 5 1.500-3 5 4 3v5M11 14l-2.500 4H4M13.500 9.500l2.500 3h4"/>'],
  'abstract': ['Abstrato', '<path d="M7.500 15.500a4.300 4.300 0 0 1-.5-8.500 5.300 5.300 0 0 1 10-1 4.800 4.800 0 0 1 0 9.500z"/><circle cx="7" cy="19" r="1.300"/><circle cx="4" cy="22" r=".5"/>'],
  'leisure': ['Lazer', '<path d="M12 2l6 6.500L12 17 6 8.500zM12 2v15M6 8.500h12M12 17c0 3-4 1.500-4 5"/>'],
  'famous': ['Famosos', '<path fill="currentColor" d="M12 2.500l2.900 6.100 6.600.9-4.800 4.600 1.200 6.600-5.900-3.200-5.900 3.200 1.200-6.600-4.800-4.600 6.600-.9z"/>'],
  'mix': ['Mix', '<path d="M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3M18 14l3 3-3 3"/>'],
  'spare-1': ['Comida de boteco', '<path d="M6 3v5a2.500 2.500 0 0 0 5 0V3M8.500 3v18M17 21v-8h-3V8c0-3 1-5 3-5z"/>'],
  'spare-2': ['Música brasileira', '<path d="M9 18V5l11-2v13"/><g fill="currentColor"><circle cx="6.500" cy="18" r="2.500"/><circle cx="17.500" cy="16" r="2.500"/></g>'],
  'spare-3': ['Esportes', '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18M5.600 5.600c4 3.500 4 9.300 0 12.800M18.400 5.600c-4 3.500-4 9.300 0 12.800"/>'],
  'spare-4': ['Viagem', '<path d="M3 11l18-8-6 18-4-7zM11 14L21 3"/>'],
  'spare-5': ['Natureza', '<path d="M5 18C3 9 10 4 20 4c0 10-6 16-15 14zM3 21l10-10"/>'],
  'spare-6': ['Coisas da escola', '<path d="M12 6c-2-2-5-2-9-2v14c4 0 7 0 9 2 2-2 5-2 9-2V4c-4 0-7 0-9 2zM12 6v14"/>'],
  'spare-7': ['Novela', '<path fill="currentColor" d="M12 21C5 15 3 12 3 8.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 9 1.500C21 12 19 15 12 21z"/>'],
  'spare-8': ['Na tomada', '<path fill="currentColor" d="M13 2L5 14h6l-1 8 8-12h-6z"/>'],
};
/** Only to fill the screen: the colors and the icons repeat, as they will when there are many. */
['Profissões', 'Filmes', 'Brinquedos', 'Cozinha', 'Praia', 'Festa junina', 'Carnaval', 'Roupas', 'Veículos', 'Lugares', 'Tecnologia']
  .forEach((name, index) => {
    const look = `spare-${(index % 8) + 1}`;
    CATEGORIES[`extra-${index}`] = [name, CATEGORIES[look][1], look];
  });
/** Made by the Assistente for this Sala. */
const CREATED = ['spare-1'];
/** Up to this many, all fit in the step of the rules. */
const MAX_IN_SIGHT = 8;

/** Each setting: its label and its options. */
const SETTINGS = {
  mode: ['Modo', { board: 'Tabuleiro', endless: 'Modo infinito' }],
  formation: ['Equipes', { draw: 'Por sorteio', free: 'Escolha livre' }],
  size: ['Tamanho do Tabuleiro', { 20: '20 Casas', 30: '30 Casas', 40: '40 Casas' }],
  difficulty: ['Dificuldade', { easy: 'Fácil', medium: 'Média', hard: 'Difícil', mixed: 'Misturado' }],
  time: ['Tempo da mímica', { 30: '30 s', 45: '45 s', 60: '60 s', 90: '90 s' }],
  theme: ['Tema', { teatro: 'Teatro', brinquedo: 'Brinquedo', cartaz: 'Cartaz' }],
  buzzer: ['Botão de resposta', { on: 'Ligado', off: 'Desligado' }],
  limit: ['Limite para falar', { off: 'Sem limite', on: '5 segundos' }],
  spaces: ['Casas especiais', { standard: 'Padrão', forward: 'Sem “volte 2”', challenges: 'Mais desafios', none: 'Nenhuma' }],
  dice: ['Dados', { phone: 'No celular', physical: 'Dado físico' }],
  simple: ['Visual', { off: 'Tabuleiro 3D', on: 'Modo simples' }],
};
/** They make no sense without Teams and a Board. */
const BOARD_ONLY = ['formation', 'size', 'spaces'];

const DEFAULTS = {
  available: MAX_IN_SIGHT, count: 0, teams: {}, removed: [], chosen: ['person', 'object', 'action', 'abstract', 'leisure', 'famous'],
  mode: 'board', formation: 'draw', size: '20', difficulty: 'mixed', time: '60',
  buzzer: 'on', limit: 'off', spaces: 'standard', dice: 'phone', simple: 'off',
  open: null, selected: null, remind: false, claimed: false, sound: false, step: 1,
};

const assign = (...keys) => Object.fromEntries(keys.map((key, id) => [id, key]).filter(([, key]) => key));
const DRAWN = { count: 9, teams: assign('orange', 'blue', 'green', 'pink', 'orange', 'blue', 'green', 'pink', 'orange') };

/** What each state changes in the defaults. `step` is only for the layout in steps. */
const STATES = {
  vazia: ['Sala vazia', {}],
  entrando: ['Entrando', { count: 7 }],
  cheia: ['16 Jogadores', { count: 16 }],
  sorteadas: ['Sorteadas', { ...DRAWN, step: 2 }],
  livre: ['Escolha livre', { count: 9, formation: 'free', step: 2, teams: assign('orange', 'blue', 'orange', 'blue', 'green', 'pink', 'green') }],
  infinito: ['Modo infinito', { count: 6, mode: 'endless', step: 2 }],
  regras: ['Configurações', { ...DRAWN, step: 3, open: 'difficulty' }],
  mais: ['Mais opções', { ...DRAWN, step: 3, open: 'more' }],
  uma: ['1 Categoria', { ...DRAWN, step: 3, chosen: ['action'] }],
  nenhuma: ['Nenhuma', { ...DRAWN, step: 3, chosen: [] }],
  muitas: ['Muitas', { ...DRAWN, step: 3, available: 26 }],
  todas: ['Ver todas', { ...DRAWN, step: 3, available: 26, open: 'categories' }],
  dado: ['Dado físico', { ...DRAWN, step: 3, dice: 'physical', chosen: ['person', 'object', 'action', 'leisure'] }],
  falta: ['O que falta', { count: 3, step: 4 }],
  pronta: ['Pronta', { ...DRAWN, step: 4, sound: true }],
  controle: ['Controle', { ...DRAWN, step: 4, remind: true }],
  qr: ['QR dele', { ...DRAWN, step: 4, remind: true, open: 'host' }],
  remover: ['Remover', { ...DRAWN, step: 2, open: 'player', selected: 5 }],
  voltou: ['“Sou eu”', { ...DRAWN, step: 2, claimed: true }],
};
