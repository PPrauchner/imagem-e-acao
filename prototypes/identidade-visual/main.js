/**
 * @file Throwaway prototype of the visual identity (issue #34): three Temas over one
 * base, and the three first variations. The address keeps the choice, as in `#teatro/equipes`.
 */
/** `look` is the layout, letters and buttons; `scene` is the 3D image. The Temas share one look. */
const VARIANTS = {
  teatro: { name: 'Tema: Teatro', look: 'b', scene: 'b', theme: 'teatro' },
  brinquedo: { name: 'Tema: Brinquedo', look: 'b', scene: 'brinquedo', theme: 'brinquedo' },
  cartaz: { name: 'Tema: Cartaz', look: 'b', scene: 'cartaz', theme: 'cartaz' },
  a: { name: 'Original A: Caixa de brinquedo', look: 'a', scene: 'a' },
  b: { name: 'Original B: Teatro de mímica', look: 'b', scene: 'b' },
  c: { name: 'Original C: Cartaz de rua', look: 'c', scene: 'c' },
};

const PALETTE = [
  ['--background', 'Fundo'],
  ['--surface', 'Superfície'],
  ['--ink', 'Texto'],
  ['--primary', 'Ação principal'],
  ['--secondary', 'Ação secundária'],
  ['--danger', 'Errou'],
  ['--error', 'Aviso de erro'],
];

/** Names, colors and icons are the ones of `src/game/team-actions.js`. */
const TEAMS = [
  { key: 'orange', name: 'Laranja', icon: '★', players: [['Bia', 'female-b'], ['Caio', 'worker']] },
  { key: 'blue', name: 'Azul', icon: '●', players: [['Duda', 'robot'], ['Léo', 'male-a']] },
  { key: 'green', name: 'Verde', icon: '▲', players: [['Nina', 'alien'], ['Rafa', 'male-g']] },
  { key: 'pink', name: 'Rosa', icon: '◆', players: [['Téo', 'knight'], ['Malu', 'female-c']] },
  { key: 'yellow', name: 'Amarela', icon: '■', players: [['Gil', 'zombie'], ['Iara', 'female-f']] },
  { key: 'turquoise', name: 'Turquesa', icon: '♪', players: [['Jonas', 'male-c'], ['Lia', 'female-a']] },
  { key: 'red', name: 'Vermelha', icon: '✚', players: [['Otto', 'male-b'], ['Sol', 'female-e']] },
  { key: 'gray', name: 'Cinza', icon: '☾', players: [['Vera', 'soldier'], ['Zeca', 'male-e']] },
];

/** The names of `prototypes/figuras/cast.js`. */
const CHARACTERS = {
  'knight': 'Elmo', 'robot': 'Pino', 'alien': 'Etê', 'zombie': 'Zumbi',
  'worker': 'Obra', 'soldier': 'Capacete', 'male-c': 'Quepe', 'male-g': 'Tapa-olho',
  'male-b': 'Barba', 'male-a': 'Lente', 'male-e': 'Maleta', 'female-a': 'Muleta',
  'female-b': 'Pompom', 'female-c': 'Coque', 'female-e': 'Jaleco', 'female-f': 'Juba',
};

const CATEGORIES = [
  ['person', 'Pessoa ou animal', '<g fill="currentColor" stroke="none"><ellipse cx="5" cy="11" rx="2" ry="2.7"/><ellipse cx="9.5" cy="6" rx="2" ry="2.9"/><ellipse cx="14.5" cy="6" rx="2" ry="2.9"/><ellipse cx="19" cy="11" rx="2" ry="2.7"/><path d="M12 11c3 0 6 4 6 7 0 2-1.500 3-3 3-1.200 0-2-.6-3-.6s-1.800.6-3 .6c-1.500 0-3-1-3-3 0-3 3-7 6-7z"/></g>'],
  ['object', 'Objeto', '<path d="M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8"/>'],
  ['action', 'Ação', '<circle cx="15" cy="4" r="1.600" fill="currentColor"/><path d="M5 11l4-3.500 5 1.500-3 5 4 3v5M11 14l-2.500 4H4M13.500 9.500l2.500 3h4"/>'],
  ['abstract', 'Abstrato', '<path d="M7.500 15.500a4.300 4.300 0 0 1-.5-8.500 5.300 5.300 0 0 1 10-1 4.800 4.800 0 0 1 0 9.500z"/><circle cx="7" cy="19" r="1.300"/><circle cx="4" cy="22" r=".5"/>'],
  ['leisure', 'Lazer', '<path d="M12 2l6 6.500L12 17 6 8.500zM12 2v15M6 8.500h12M12 17c0 3-4 1.500-4 5"/>'],
  ['famous', 'Famosos', '<path fill="currentColor" d="M12 2.500l2.900 6.100 6.600.9-4.800 4.600 1.200 6.600-5.900-3.200-5.900 3.200 1.200-6.600-4.800-4.600 6.600-.9z"/>'],
  ['mix', 'Mix', '<path d="M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3M18 14l3 3-3 3"/>'],
];

/** For the Categories made by the Assistant. The names are examples. */
const SPARE_CATEGORIES = [
  ['spare-1', 'Comida de boteco', '<path d="M6 3v5a2.500 2.500 0 0 0 5 0V3M8.500 3v18M17 21v-8h-3V8c0-3 1-5 3-5z"/>', 'Talheres'],
  ['spare-2', 'Música brasileira', '<path d="M9 18V5l11-2v13"/><g fill="currentColor"><circle cx="6.500" cy="18" r="2.500"/><circle cx="17.500" cy="16" r="2.500"/></g>', 'Nota'],
  ['spare-3', 'Esportes', '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18M5.600 5.600c4 3.500 4 9.300 0 12.800M18.400 5.600c-4 3.500-4 9.300 0 12.800"/>', 'Bola'],
  ['spare-4', 'Viagem', '<path d="M3 11l18-8-6 18-4-7zM11 14L21 3"/>', 'Avião de papel'],
  ['spare-5', 'Natureza', '<path d="M5 18C3 9 10 4 20 4c0 10-6 16-15 14zM3 21l10-10"/>', 'Folha'],
  ['spare-6', 'Coisas da escola', '<path d="M12 6c-2-2-5-2-9-2v14c4 0 7 0 9 2 2-2 5-2 9-2V4c-4 0-7 0-9 2zM12 6v14"/>', 'Livro'],
  ['spare-7', 'Novela', '<path fill="currentColor" d="M12 21C5 15 3 12 3 8.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 9 1.500C21 12 19 15 12 21z"/>', 'Coração'],
  ['spare-8', 'Na tomada', '<path fill="currentColor" d="M13 2L5 14h6l-1 8 8-12h-6z"/>', 'Raio'],
];

/** The Spaces of the Pawns in the 3D images. Where each one shows up is in `figures/scenes.js`. */
const POSITIONS = { orange: 20, blue: 33, green: 7, pink: 16 };
const PLAYING = TEAMS.slice(0, 4);

/* ---------- Pieces ---------- */
const figure = (model, pose = 'parado', name = '') =>
  `<img class="figure" src="figures/${model}-${pose}.webp" width="400" height="480" alt="${name}">`;
const svg = (paths) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
const categoryTag = ([key, name, paths]) =>
  `<span class="category" style="--category: var(--category-${key})"><span class="category__icon">${svg(paths)}</span><span class="category__name">${name}</span></span>`;
const teamStyle = (team) => `style="--team: var(--team-${team.key})" data-team="${team.key}"`;
const teamTag = (team) => `<span class="team-tag" ${teamStyle(team)}><b>${team.icon}</b> ${team.name}</span>`;
const ACTION = CATEGORIES[2];
const PERFORMER = { name: 'Bia', model: 'female-b', team: TEAMS[0] };

const sceneImage = (variant, moment, alt) =>
  `<img class="scene" src="figures/scene-${variant}-${moment}.webp" width="1600" height="900" alt="${alt}">`;
const standings = () => `<ul class="standings">${PLAYING.map((team) =>
  `<li>${teamTag(team)} <span>Casa ${POSITIONS[team.key]}</span></li>`).join('')}</ul>`;
/** Text of the page over the scene, never part of it. */
const pawnNames = (variant) => PLAYING.map((team) => {
  const [left, top] = PAWN_PLACES[variant][team.key];
  return `<span class="pawn-name" style="left: ${left}%; top: ${top}%">${teamTag(team)}</span>`;
}).join('');
const die = `<svg class="die" viewBox="0 0 48 48" role="img" aria-label="Dado: 3"><rect x="2" y="2" width="44" height="44" rx="9"/><circle cx="13" cy="13" r="4.500"/><circle cx="24" cy="24" r="4.500"/><circle cx="35" cy="35" r="4.500"/></svg>`;

/* ---------- Example screens: each variation has its own structure ---------- */
const PHONES = {
  a: () => `
    <header class="phone__top">${teamTag(PERFORMER.team)}<span>Sua vez, ${PERFORMER.name}!</span></header>
    <div class="phone__row">${categoryTag(ACTION)}<span class="clock">0:34</span></div>
    <div class="secret-card"><small>Sua Carta</small><strong>Escovar os dentes</strong><small>Fácil</small></div>
    ${figure(PERFORMER.model, 'nervoso', 'Pompom')}
    <div class="phone__actions"><button class="button button--danger">Errou</button><button class="button">Acertaram!</button></div>`,
  b: () => `
    <div class="phone__row">${categoryTag(ACTION)}<span class="clock">34</span></div>
    <div class="spot"><strong class="secret-card">Escovar os dentes</strong></div>
    ${figure(PERFORMER.model, 'nervoso', 'Pompom')}
    <p class="phone__who">${PERFORMER.name}, é a sua cena ${teamTag(PERFORMER.team)}</p>
    <div class="phone__actions"><button class="button">Acertaram!</button><button class="button button--danger">Errou</button></div>`,
  c: () => `
    <div class="block block--team" ${teamStyle(PERFORMER.team)}><span>${PERFORMER.team.icon} ${PERFORMER.team.name}</span><span>Vez de ${PERFORMER.name}</span></div>
    <div class="block block--card"><small>Faça a mímica de</small><strong class="secret-card">Escovar os dentes</strong></div>
    <div class="block block--category">${categoryTag(ACTION)}</div>
    <div class="block block--clock"><span class="clock">34</span><small>segundos</small>${figure(PERFORMER.model, 'nervoso', 'Pompom')}</div>
    <div class="phone__actions"><button class="button button--danger">Errou</button><button class="button">Acertaram!</button></div>`,
};

/** During the mime, the camera is on the stage of the Atuante. */
const STAGES = {
  a: () => `
    <div class="panel panel--left"><p>Vez da Equipe</p>${teamTag(PERFORMER.team)}<p class="performer">${PERFORMER.name}</p></div>
    <div class="panel panel--right"><p>Tempo</p><span class="clock">0:34</span>${categoryTag(ACTION)}</div>
    ${standings()}`,
  b: () => `
    <div class="panel panel--left"><span class="clock">34</span><p>segundos</p></div>
    <div class="panel panel--right">${categoryTag(ACTION)}<p class="performer">${PERFORMER.name}</p>${teamTag(PERFORMER.team)}</div>
    ${standings()}`,
  c: () => `
    <div class="panel panel--clock"><span class="clock">0:34</span></div>
    <div class="panel panel--category">${categoryTag(ACTION)}</div>
    <div class="panel panel--team" ${teamStyle(PERFORMER.team)}><p class="performer">${PERFORMER.name}</p><p>${PERFORMER.team.icon} ${PERFORMER.team.name}</p></div>
    ${standings()}`,
};

/** After a right answer, the camera shows the whole Board. */
const BOARDS = (variant) => `
  ${pawnNames(variant)}
  <div class="move" ${teamStyle(PERFORMER.team)}>${die}<p class="move__title">Acertaram!</p><p>${PERFORMER.team.icon} ${PERFORMER.team.name} avança 3 Casas</p></div>`;

/* ---------- Sections ---------- */
const state = (label, content) => `<div class="state"><p class="state__label">${label}</p>${content}</div>`;
const button = (className, text, attributes = '') =>
  `<button type="button" class="button ${className}" ${attributes}>${text}</button>`;
const field = (id, { className = '', value = '', attributes = '', error = '' }) => `
  <label class="field ${className}" for="${id}"><span>Seu nome</span>
    <input id="${id}" value="${value}" placeholder="Como te chamam?" autocomplete="off" ${attributes} ${error ? `aria-invalid="true" aria-describedby="${id}-error"` : ''}>
  </label>${error ? `<p class="error" id="${id}-error">${error}</p>` : ''}`;
const buttonStates = (className, text) => `<div class="states">
  ${state('Normal', button(className, text))}
  ${state('Pressionado', button(`${className} is-pressed`, text))}
  ${state('Desligado', button(className, text, 'disabled'))}
  ${state('Com erro', `${button(`${className} has-error`, text)}<p class="error">Sem conexão. Toque de novo.</p>`)}</div>`;

const screen = (variant, moment, alt, content) => `<div class="screen-scroll"><div class="screen-frame">
  <div class="screen screen--${moment}">${sceneImage(variant, moment, alt)}${content}</div></div></div>`;

const SECTIONS = {
  paleta: ['Paleta e letras', () => `
    <div class="brand"><span class="brand__mark" aria-hidden="true"></span><span>Nome do jogo</span></div>
    <p class="note">Espaço reservado: o nome e o símbolo ainda vão ser definidos.</p>
    <ul class="palette">${PALETTE.map(([token, role]) => `
      <li><span class="swatch" style="background: var(${token})"></span><b>${role}</b><code>${getComputedStyle(document.body).getPropertyValue(token).trim()}</code></li>`).join('')}</ul>
    <div class="type">
      <p class="type__giant">0:34</p>
      <p class="type__title">Quem vai fazer a mímica?</p>
      <p class="type__text">Não fale, não faça sons e não aponte para objetos. A Equipe tem até o fim do tempo para adivinhar.</p>
      <p class="type__letters">Aa Ãã Çç Éé Õõ Úú 0123456789</p>
    </div>`],
  controles: ['Botões, campos e cartões', () => `
    <h2>Ação principal</h2>${buttonStates('', 'Entrar na Sala')}
    <h2>Ação secundária</h2>${buttonStates('button--secondary', 'Trocar a Carta')}
    <h2>Errou</h2>${buttonStates('button--danger', 'Errou')}
    <h2>Campos</h2><div class="states">
      ${state('Normal', field('name-normal', { value: '' }))}
      ${state('Em uso', field('name-focus', { value: 'Bia', className: 'is-focused' }))}
      ${state('Desligado', field('name-off', { value: 'Bia', attributes: 'disabled' }))}
      ${state('Com erro', field('name-error', { value: 'Bia', error: 'Já existe um Jogador com esse nome.' }))}</div>
    <h2>Cartões</h2><div class="cards">
      <div class="card"><h3>Partida salva</h3><p>4 Equipes, Tabuleiro de 40 Casas.</p>${button('', 'Continuar')}</div>
      <div class="card secret-card"><small>Sua Carta</small><strong>Escovar os dentes</strong><small>Fácil</small></div>
      <div class="card card--notice"><h3>Todos jogam!</h3><p>Qualquer Equipe pode adivinhar.</p></div></div>`],
  equipes: ['Equipes', () => `<ul class="teams">${TEAMS.map((team) => `
    <li class="team" ${teamStyle(team)}><h3><span class="team__icon">${team.icon}</span> ${team.name}</h3>
      <div class="team__figures">${team.players.map(([, model]) => figure(model)).join('')}</div>
      <p>${team.players.map(([name]) => name).join(' e ')}</p></li>`).join('')}</ul>`],
  categorias: ['Categorias', () => `<ul class="categories">${CATEGORIES.map((category) =>
    `<li>${categoryTag(category)}</li>`).join('')}</ul>`],
  reserva: ['Categorias criadas', () => `
    <p class="note">Ícones e cores de reserva para o Assistente. Os nomes são exemplos.</p>
    <ul class="categories">${SPARE_CATEGORIES.map((category) =>
      `<li>${categoryTag(category)}<small>Ícone: ${category[3]}</small></li>`).join('')}</ul>`],
  personagens: ['Personagens', () => `
    <div class="poses">${['Parado', 'Nervoso', 'Comemorando'].map((name) => `
      <div class="character">${figure('robot', name.toLowerCase())}<p>${name}</p></div>`).join('')}</div>
    <h2>Os 16</h2>
    <ul class="characters">${Object.entries(CHARACTERS).map(([model, name]) =>
      `<li class="character">${figure(model)}<p>${name}</p></li>`).join('')}</ul>`],
  celular: ['Celular', ({ look }) => `<div class="phone">${PHONES[look]()}</div>`],
  mimica: ['Tela: mímica', ({ look, scene }) => screen(scene, 'stage', 'Palco em 3D com a Personagem Pompom', STAGES[look]())],
  tabuleiro: ['Tela: Tabuleiro', ({ scene }) => screen(scene, 'board', 'Tabuleiro em 3D com os Peões de quatro Equipes', BOARDS(scene))],
};

/* ---------- Switching ---------- */
const find = (selector) => document.querySelector(selector);

function readChoice() {
  const [variant, section] = location.hash.slice(1).split('/');
  return {
    variant: Object.hasOwn(VARIANTS, variant) ? variant : 'teatro',
    section: Object.hasOwn(SECTIONS, section) ? section : 'paleta',
  };
}

function show() {
  const { variant, section } = readChoice();
  const [title, render] = SECTIONS[section];
  const isExample = ['celular', 'mimica', 'tabuleiro'].includes(section);
  const { name, look, theme } = VARIANTS[variant];
  document.body.dataset.variant = look;
  if (theme) document.body.dataset.theme = theme;
  else delete document.body.dataset.theme;
  document.body.dataset.section = section;
  find('#variant-name').textContent = name;
  find('#page').innerHTML = `<h1 class="${isExample ? 'visually-hidden' : ''}">${title}</h1>${render(VARIANTS[variant])}`;
  find('#sections').innerHTML = Object.entries(SECTIONS).map(([key, [label]]) =>
    `<a href="#${variant}/${key}" ${key === section ? 'aria-current="page"' : ''}>${label}</a>`).join('');
  const links = find('#sections');
  const current = links.querySelector('[aria-current]');
  links.scrollLeft = current.offsetLeft - (links.clientWidth - current.offsetWidth) / 2;
}

function step(direction) {
  const { variant, section } = readChoice();
  const keys = Object.keys(VARIANTS);
  location.hash = `${keys[(keys.indexOf(variant) + direction + keys.length) % keys.length]}/${section}`;
}

find('#previous').addEventListener('click', () => step(-1));
find('#next').addEventListener('click', () => step(1));
addEventListener('keydown', ({ key, target }) => {
  if (target.matches('input')) return;
  if (key === 'ArrowLeft') step(-1);
  if (key === 'ArrowRight') step(1);
});
addEventListener('hashchange', () => { show(); scrollTo(0, 0); });
show();
