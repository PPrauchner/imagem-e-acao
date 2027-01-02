/**
 * @file Throwaway prototype of the preparation on the Tela compartilhada (issue #36). Three layouts
 * over the same fake data. The address keeps the choice, as in `#passos/sorteadas/teatro`.
 */
const find = (selector) => document.querySelector(selector);
let view;
let countdown;

/* ---------- Rules, only enough for the screen to answer ---------- */
const listPlayers = () => PLAYERS.slice(0, view.count).filter(({ id }) => !view.removed.includes(id));
const listTeams = () => TEAMS.map((team) => ({ ...team, players: listPlayers().filter(({ id }) => view.teams[id] === team.key) }))
  .filter(({ players }) => players.length);
const listTeamless = () => listPlayers().filter(({ id }) => !view.teams[id]);
const isEndless = () => view.mode === 'endless';
const hasTeams = () => !isEndless() && listTeams().length > 0;
const noTime = () => isEndless() && view.buzzer === 'on';

function findObstacle() {
  if (!view.chosen.length) return 'Falta escolher uma Categoria.';
  const count = listPlayers().length;
  const needed = isEndless() ? 2 : MIN_PLAYERS;
  if (count < needed) return `${needed - count === 1 ? 'Falta 1 Jogador' : `Faltam ${needed - count} Jogadores`} para iniciar.`;
  if (isEndless()) return null;
  if (!listTeams().length) return view.formation === 'free' ? 'Escolham as Equipes no celular.' : 'Falta sortear as Equipes.';
  if (listTeams().length < 2) return 'Falta mais uma Equipe.';
  const names = listTeamless().map(({ name }) => name).join(' e ');
  if (names) return view.formation === 'free' ? `${names}: falta escolher a Equipe no celular.` : `${names}: falta Equipe. Sorteie de novo.`;
  const small = listTeams().find(({ players }) => players.length < 2);
  return small ? `A Equipe ${small.name} precisa de mais um Jogador.` : null;
}

function drawTeams() {
  const ids = listPlayers().map(({ id }) => id).sort(() => Math.random() - 0.5);
  const amount = Math.floor(ids.length / 2);
  return Object.fromEntries(ids.map((id, index) => [id, TEAMS[index % amount].key]));
}

/* ---------- Pieces ---------- */
const button = (action, text, className = '', attributes = '') =>
  `<button type="button" class="button ${className}" data-action="${action}" ${attributes}>${text}</button>`;
const options = (key) => Object.entries(SETTINGS[key][1]).map(([value, label]) =>
  `<button type="button" class="option" data-action="set:${key}:${value}" aria-pressed="${view[key] === value}"
    ${key === 'limit' && view.buzzer === 'off' ? 'disabled' : ''}>${label}</button>`).join('');
const hints = {
  time: () => (noTime() ? 'Sem tempo: no Modo infinito, o Botão de resposta o substitui.' : 'Abstrato tem 30 s a mais.'),
  buzzer: () => 'Quem apertar primeiro tem a palavra, no lugar do tempo.',
};
const setting = (key, hint = hints[key]?.()) => `<div class="setting setting--${key}" role="group" aria-label="${SETTINGS[key][0]}">
  <p class="setting__label">${SETTINGS[key][0]}</p><div class="options">${options(key)}</div>${hint ? `<p class="hint">${hint}</p>` : ''}</div>`;
const shownSettings = (keys) => keys.filter((key) => !isEndless() || !BOARD_ONLY.includes(key));
const valueOf = (key) => (key === 'time' && noTime() ? 'Sem tempo' : SETTINGS[key][1][view[key]]);

/** Looks like a QR code, but opens nothing. */
function fakeQr(label, seed) {
  const size = 25;
  const corner = (x, y) => [[0, 0], [size - 7, 0], [0, size - 7]].some(([left, top]) => x >= left - 1 && x <= left + 7 && y >= top - 1 && y <= top + 7);
  let random = seed;
  let path = '';
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      random = (random * 48271) % 2147483647;
      if (!corner(x, y) && random % 100 < 48) path += `M${x} ${y}h1v1h-1z`;
    }
  }
  const eyes = [[0, 0], [size - 7, 0], [0, size - 7]].map(([x, y]) =>
    `<path fill-rule="evenodd" d="M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5zM${x + 2} ${y + 2}h3v3h-3z"/>`).join('');
  return `<svg class="qr" viewBox="-2 -2 ${size + 4} ${size + 4}" role="img" aria-label="${label}" shape-rendering="crispEdges"><path fill="#fff" d="M-2-2h29v29h-29z"/>${eyes}<path d="${path}"/></svg>`;
}
const entry = () => `<div class="entry">${fakeQr('QR code para entrar na Sala', 7)}
  <div class="entry__text"><p>Leia o QR code ou abra</p><p class="entry__link">${ROOM.link}</p>
  <p>Código da Sala</p><p class="entry__code">${ROOM.code}</p></div></div>`;

const brand = () => '<div class="brand"><span class="brand__mark" aria-hidden="true"></span><span>Nome do jogo</span></div>';
const category = (key) => {
  const [name, paths, look = key] = CATEGORIES[key];
  return `<span class="category" style="--category: var(--category-${look})"><span class="category__icon"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${paths}</svg></span><span class="category__name">${name}</span></span>`;
};
const teamTag = ({ key, icon, name }) => `<span class="team-tag" style="--team: var(--team-${key})"><b>${icon}</b> ${name}</span>`;

const person = ({ id, name, model }) => {
  const isNewest = find('body').dataset.state === 'entrando' && id === view.count - 1;
  return `<li class="person ${isNewest ? 'person--new' : ''}"><button type="button" data-action="player:${id}" aria-label="${name}: mudar ou remover">
    <img src="../identidade-visual/figures/${model}-${isNewest ? 'comemorando' : 'parado'}.webp" width="400" height="480" alt=""><span>${name}</span></button></li>`;
};
const people = (players) => `<ul class="people" style="--count: ${players.length}">${players.map(person).join('')}</ul>`;

/** Players alone, or grouped in Teams with the ones without a Team at the end. */
function cast() {
  const players = listPlayers();
  if (!players.length) return '<p class="nobody">Ninguém entrou ainda.</p>';
  if (!hasTeams()) return people(players);
  const teamless = listTeamless();
  return `<ul class="squads" style="--squads: ${listTeams().length + (teamless.length ? 1 : 0)}">${listTeams().map((team) => `
    <li class="squad" style="--team: var(--team-${team.key})"><h3>${team.icon} ${team.name}</h3>${people(team.players)}</li>`).join('')}
    ${teamless.length ? `<li class="squad squad--none"><h3>Sem Equipe</h3>${people(teamless)}</li>` : ''}</ul>`;
}

const headline = () => {
  const count = listPlayers().length;
  if (!count) return 'Entrem pelo celular';
  if (count === MAX_PLAYERS) return `${count} Jogadores: Sala cheia`;
  return `${count} ${count === 1 ? 'Jogador' : 'Jogadores'}`;
};
const teamAction = () => {
  if (isEndless()) return '<p class="hint">Sem Equipes: a vez passa por todos, em ordem sorteada.</p>';
  if (view.formation === 'free') return '<p class="hint">Cada um escolhe a Equipe no próprio celular.</p>';
  return button('draw', listTeams().length ? 'Sortear de novo' : 'Sortear Equipes', 'button--secondary', listPlayers().length < MIN_PLAYERS ? 'disabled' : '');
};
const start = (ready = 'Tudo pronto!') => {
  const obstacle = findObstacle();
  return `<div class="start"><p class="start__status" role="status">${obstacle ?? ready}</p>
    ${button('start', 'Iniciar Partida', '', obstacle ? 'disabled' : '')}</div>`;
};
const sound = () => button('sound', view.sound ? '♪ Som ativado' : '♪ Ativar o som', `button--secondary ${view.sound ? 'is-on' : ''}`, `aria-pressed="${view.sound}"`);
const hostButton = () => button('open:host', 'Controle no celular', 'button--secondary');
const reminder = () => (view.remind ? `<aside class="reminder"><h3>Anfitrião, guarde o controle no seu celular</h3>
  <p>Se o notebook falhar, a Partida continua por ele.</p>
  <div>${button('open:host', 'Mostrar o QR code')}${button('forget', 'Agora não', 'button--secondary')}</div></aside>` : '');
const claim = () => (view.claimed ? `<div class="claim" role="status"><img src="../identidade-visual/figures/female-b-parado.webp" width="400" height="480" alt="">
  <p><strong>Bia voltou com “Sou eu”</strong> em outro celular. O anterior foi desconectado.</p></div>` : '');

/* ---------- More options, a Player and the control ---------- */
/** With the Dado físico, the count goes around: with four Categories, 5 is the first one again. */
const facesOf = (key) => [1, 2, 3, 4, 5, 6].filter((face) => view.chosen[(face - 1) % view.chosen.length] === key).join(' ');
function categoriesHint() {
  const { length } = view.chosen;
  if (!length) return 'Escolha pelo menos uma Categoria.';
  if (length === 1) return 'Com uma só, não há Dado de categoria: o Turno já começa na Carta.';
  if (view.dice === 'physical' && length === 4) return 'No Dado físico, a contagem dá a volta: 5 e 6 valem as duas primeiras.';
  if (view.dice === 'physical' && length === 5) return 'No Dado físico, a contagem dá a volta: 6 vale a primeira.';
  if (length === MAX_CATEGORIES) return 'Para incluir outra, tire uma antes.';
  return view.dice === 'physical' ? 'Cada Categoria vale os números ao lado dela.' : 'Todas têm a mesma chance no Dado de categoria.';
}
const listAvailable = () => Object.keys(CATEGORIES).slice(0, view.available);
const hint = () => `<p class="hint ${view.chosen.length ? '' : 'hint--error'}" role="status">${categoriesHint()}</p>`;
const picks = (keys) => keys.map((key) => {
  const isChosen = view.chosen.includes(key);
  return `<button type="button" class="pick" data-action="category:${key}" aria-pressed="${isChosen}" ${!isChosen && view.chosen.length === MAX_CATEGORIES ? 'disabled' : ''}>
    <span class="pick__mark" aria-hidden="true">${isChosen ? '✓' : ''}</span>${category(key)}
    ${isChosen && view.dice === 'physical' && view.chosen.length > 1 ? `<span class="pick__faces" aria-label="Números do dado">${facesOf(key)}</span>` : ''}</button>`;
}).join('');
const chosenCount = () => `<span class="count">${view.chosen.length} de ${MAX_CATEGORIES}</span>`;
/** When they do not fit, only the chosen ones stay here, and the others have a screen of their own. */
const categoryPicker = () => `<section class="picker" role="group" aria-label="Categorias">
  <h3>Categorias ${chosenCount()}</h3>
  <div class="picker__options">${listAvailable().length <= MAX_IN_SIGHT ? picks(listAvailable())
    : `${picks(view.chosen)}<button type="button" class="pick pick--all" data-action="open:categories">Ver todas as ${listAvailable().length}</button>`}</div>
  ${hint()}</section>`;
/** The chosen ones stay on top, out of the scroll, and the list has only the others. */
const allCategories = () => {
  const others = listAvailable().filter((key) => !view.chosen.includes(key));
  const group = (title, keys) => (keys.length ? `<h3>${title}</h3><div class="picker__options">${picks(keys)}</div>` : '');
  return `<div class="all"><div class="all__chosen">${picks(view.chosen)}</div>${hint()}
    <div class="all__list" tabindex="0" role="group" aria-label="Outras Categorias">
      ${group('Criadas pelo Assistente', others.filter((key) => CREATED.includes(key)))}
      ${group('Do jogo', others.filter((key) => !CREATED.includes(key)))}</div></div>`;
};
const moreSettings = () => `<section class="more__settings">
  ${shownSettings(['buzzer', 'limit', 'spaces', 'dice', 'simple']).map((key) => setting(key)).join('')}</section>`;
const moreOptions = () => `<div class="more">${categoryPicker()}${moreSettings()}</div>`;

const dialog = (name, title, content) => `<div class="overlay"><section class="dialog dialog--${name}" role="dialog" aria-label="${title.replace(/<.*/, '')}">
  <header><h2>${title}</h2>${button('close', 'Fechar', 'button--secondary')}</header>${content}</section></div>`;

function playerDialog() {
  const player = PLAYERS[view.selected];
  const team = listTeams().find(({ key }) => key === view.teams[player.id]);
  const others = hasTeams() ? listTeams().filter(({ key }) => key !== team?.key) : [];
  return dialog('player', player.name, `<div class="player">
    <img src="../identidade-visual/figures/${player.model}-parado.webp" width="400" height="480" alt="">
    <div>${team ? `<p>Equipe ${teamTag(team)}</p>` : ''}
      ${others.length ? `<p>Mover para:</p><div class="moves">${others.map((other) =>
    `<button type="button" data-action="move:${other.key}">${teamTag(other)}</button>`).join('')}</div>` : ''}
      <p>Entrou por engano? O nome sai da Sala e o Personagem fica livre.</p>
      ${button('remove', `Remover ${player.name}`, 'button--danger')}</div></div>`);
}
const hostDialog = () => dialog('host', 'Controle do Anfitrião', `<div class="host">${fakeQr('QR code do controle', 99)}
  <div><p class="host__warning">Só o Anfitrião lê este QR code. Quem ler controla a Partida.</p>
  <p>Ele some em</p><p class="host__clock" role="timer">${HOST_QR_SECONDS}</p></div></div>`);

const dialogs = (moreIsInside) => `${view.open === 'more' && !moreIsInside ? dialog('more', 'Mais opções', moreOptions()) : ''}
  ${view.open === 'categories' && find('body').dataset.layout !== 'passos' ? dialog('categories', `Categorias ${chosenCount()}`, allCategories()) : ''}
  ${view.open === 'player' ? playerDialog() : ''}${view.open === 'host' ? hostDialog() : ''}${claim()}`;

/* ---------- Three layouts ---------- */
const MAIN_SETTINGS = ['mode', 'formation', 'size', 'difficulty', 'time', 'theme'];

const LAYOUTS = {
  palco: ['A: Palco', () => `<div class="palco ${listPlayers().length ? '' : 'palco--empty'}">
    <header class="palco__top">${entry()}
      <div class="palco__title"><h1>${headline()}</h1>${listPlayers().length ? teamAction() : ''}</div>
      <div class="palco__tools">${sound()}${hostButton()}${reminder()}</div></header>
    <div class="palco__cast">${cast()}</div>
    <footer class="palco__bar">${shownSettings(MAIN_SETTINGS).map((key) => `<div class="chip">
      <button type="button" data-action="chip:${key}" aria-expanded="${view.open === key}"><small>${SETTINGS[key][0].replace('Tamanho do ', '').replace(' da mímica', '')}</small><b>${valueOf(key)}</b></button>
      ${view.open === key ? `<div class="chip__options">${setting(key)}</div>` : ''}</div>`).join('')}
      <div class="chip"><button type="button" data-action="open:more"><small>Categorias e</small><b>Mais opções</b></button></div>
      ${start()}</footer>
    ${dialogs()}</div>`],

  painel: ['B: Painel', () => `<div class="painel">
    <section class="painel__entry">${brand()}${entry()}<div class="painel__tools">${sound()}${hostButton()}</div></section>
    <section class="painel__people">${view.open === 'more' ? `<header><h1>Mais opções</h1>${button('close', 'Voltar às Equipes', 'button--secondary')}</header>${moreOptions()}`
    : `<header><h1>${headline()}</h1>${teamAction()}</header>${reminder()}${cast()}`}</section>
    <section class="painel__settings">${shownSettings(MAIN_SETTINGS).map((key) => setting(key)).join('')}
      ${button(view.open === 'more' ? 'close' : 'open:more', 'Mais opções', `button--secondary ${view.open === 'more' ? 'is-on' : ''}`)}${start()}</section>
    ${dialogs(true)}</div>`],

  passos: ['C: Passos', () => `<div class="passos">
    <header class="passos__top"><ol>${['Entrar', isEndless() ? 'Modo' : 'Equipes', 'Regras', 'Iniciar'].map((name, index) => `
      <li><button type="button" data-action="step:${index + 1}" ${view.step === index + 1 ? 'aria-current="step"' : ''}><b>${index + 1}</b> ${name}</button></li>`).join('')}</ol>
      ${view.step > 1 ? `<p class="passos__code">Código <b>${ROOM.code}</b></p>` : ''}${sound()}</header>
    <div class="passos__body passos__body--${view.step}">${STEPS[view.step]()}</div>
    <footer class="passos__nav">${view.step > 1 ? button(`step:${view.step - 1}`, 'Voltar', 'button--secondary') : '<span></span>'}
      <p>${view.step > 1 && view.step < 4 ? headline() : ''}</p>
      <div>${view.step === 3 ? toggle(view.open === 'categories' ? 'categories' : 'more') : ''}
      ${view.step < 4 ? button(`step:${view.step + 1}`, 'Continuar', '', view.step === 3 && !view.chosen.length ? 'disabled' : '') : ''}</div></footer>
    ${dialogs(true)}</div>`],
};

/** Opens and closes from the same place: lit while open. */
const toggle = (name) => button(`toggle:${name}`, `${view.open === name ? '✕ ' : ''}${name === 'more' ? 'Mais opções' : 'Todas as Categorias'}`,
  `button--secondary ${view.open === name ? 'is-on' : ''}`, `aria-expanded="${view.open === name}"`);
const bigOption = (key, value, title, text) => `<button type="button" class="big" data-action="set:${key}:${value}" aria-pressed="${view[key] === value}">
  <b>${title}</b><span>${text}</span></button>`;
const STEPS = {
  1: () => `${entry()}<section>${listPlayers().length ? `<h1>${headline()}</h1>` : '<h1>Entrem pelo celular</h1>'}${cast()}</section>`,
  2: () => `<div class="bigs">
      ${bigOption('mode', 'board', 'Tabuleiro', 'Equipes disputam até a chegada.')}
      ${bigOption('mode', 'endless', 'Modo infinito', 'Sem Equipes nem vencedor: só mímica.')}</div>
    <div class="passos__teams">${isEndless() ? '' : `<div class="options">${options('formation')}</div>`}${teamAction()}</div>${cast()}`,
  3: () => (view.open === 'categories' ? `<header><h1>Categorias ${chosenCount()}</h1></header>${allCategories()}`
    : view.open === 'more' ? `<header><h1>Mais opções</h1></header>${moreSettings()}`
    : `<div class="rules">${shownSettings(['size', 'difficulty', 'time']).map((key) => setting(key)).join('')}
      <div class="setting" role="group" aria-label="Tema"><p class="setting__label">Tema</p><div class="themes">${Object.entries(SETTINGS.theme[1]).map(([key, name]) => `
        <button type="button" class="theme" data-action="set:theme:${key}" aria-pressed="${view.theme === key}"><img src="cena-${key}.webp" width="1600" height="900" alt=""><b>${name}</b></button>`).join('')}</div></div></div>
      ${categoryPicker()}`),
  4: () => `<section class="final"><h1>${findObstacle() ? 'Quase lá' : 'Tudo pronto!'}</h1>${start('')}
      ${view.remind ? reminder() : hostButton()}</section>
    <section class="summary"><p class="summary__categories">${view.chosen.map(category).join(' ')}</p><dl>${shownSettings([...MAIN_SETTINGS, 'buzzer', 'spaces', 'dice']).map((key) =>
    `<div><dt>${SETTINGS[key][0]}</dt><dd>${valueOf(key)}</dd></div>`).join('')}</dl>
      ${hasTeams() ? `<ul>${listTeams().map((team) => `<li>${teamTag(team)} ${team.players.map(({ name }) => name).join(', ')}</li>`).join('')}</ul>`
    : `<p>${listPlayers().map(({ name }) => name).join(', ')}</p>`}</section>`,
};

/* ---------- Switching ---------- */
function readAddress() {
  const [layout, state, theme] = location.hash.slice(1).split('/');
  return {
    layout: Object.hasOwn(LAYOUTS, layout) ? layout : 'passos',
    state: Object.hasOwn(STATES, state) ? state : 'vazia',
    theme: Object.hasOwn(SETTINGS.theme[1], theme) ? theme : 'teatro',
  };
}

function render() {
  const { layout, state } = readAddress();
  const { theme } = view;
  Object.assign(document.body.dataset, { layout, state, theme });
  const focused = document.activeElement?.dataset.action;
  const scrolled = find('.all__list')?.scrollTop ?? 0;
  find('#page').innerHTML = LAYOUTS[layout][1]();
  if (find('.all__list')) find('.all__list').scrollTop = scrolled;
  if (focused) find(`#page [data-action="${focused}"]`)?.focus({ preventScroll: true });
  const link = (address, label, isCurrent) => `<a href="#${address}" ${isCurrent ? 'aria-current="page"' : ''}>${label}</a>`;
  find('#layouts').innerHTML = Object.entries(LAYOUTS).map(([key, [label]]) => link(`${key}/${state}/${theme}`, label, key === layout)).join('');
  find('#states').innerHTML = Object.entries(STATES).map(([key, [label]]) => link(`${layout}/${key}/${theme}`, label, key === state)).join('');
  find('#arrive').disabled = view.count === MAX_PLAYERS;
  if (view.open === 'host') startCountdown();
  else stopCountdown();
}

function stopCountdown() {
  clearInterval(countdown);
  countdown = null;
}
/** The QR code of the control hides itself. */
function startCountdown() {
  if (countdown) return;
  let left = HOST_QR_SECONDS;
  countdown = setInterval(() => {
    left -= 1;
    if (left > 0) find('.host__clock').textContent = left;
    else change({ open: null });
  }, 1000);
}

function loadState() {
  const { state, theme } = readAddress();
  stopCountdown();
  view = structuredClone({ ...DEFAULTS, ...STATES[state][1], theme });
  render();
}

function change(changes) {
  Object.assign(view, changes);
  render();
}

const ACTIONS = {
  set(key, value) {
    change({ [key]: value, open: view.open === key ? null : view.open });
    const { layout, state } = readAddress();
    if (key === 'theme') history.replaceState(null, '', `#${layout}/${state}/${value}`);
    render();
  },
  chip: (key) => change({ open: view.open === key ? null : key }),
  open: (name) => change({ open: name }),
  toggle: (name) => change({ open: view.open === name ? null : name }),
  close: () => change({ open: null }),
  player: (id) => change({ open: 'player', selected: Number(id) }),
  move: (team) => change({ teams: { ...view.teams, [view.selected]: team }, open: null }),
  remove: () => change({ removed: [...view.removed, view.selected], open: null }),
  draw: () => change({ teams: drawTeams() }),
  /** Always in the order of the list, so that the numbers of the die are easy to find. */
  category: (key) => change({ chosen: Object.keys(CATEGORIES).filter((each) => view.chosen.includes(each) !== (each === key)) }),
  step: (step) => change({ step: Number(step), open: null }),
  sound: () => change({ sound: !view.sound }),
  forget: () => change({ remind: false }),
  start: () => { find('.start__status').textContent = 'Protótipo: aqui a Partida começaria.'; },
};

find('#page').addEventListener('click', ({ target }) => {
  const source = target.closest('[data-action]');
  if (!source) return;
  const [name, ...values] = source.dataset.action.split(':');
  ACTIONS[name](...values);
});
find('#arrive').addEventListener('click', () => change({ count: view.count + 1 }));
addEventListener('keydown', ({ key }) => { if (key === 'Escape' && view.open) ACTIONS.close(); });
// Touching the current state again undoes what was changed in it.
find('#states').addEventListener('click', ({ target }) => { if (target.matches('[aria-current]')) loadState(); });
addEventListener('hashchange', loadState);
loadState();
