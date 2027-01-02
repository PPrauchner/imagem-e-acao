/**
 * @file Throwaway prototype of the home page (issue #35), with fake data. The address keeps the
 * state, as in `#limite`.
 */
const STATES = {
  inicio: 'Início',
  codigo: 'Código errado',
  limite: 'Limite diário',
  voltar: 'Voltar à Sala',
  pequena: 'Tela pequena',
};
/** The only code that "exists" here. */
const OPEN_ROOM = 'KMRT';
const WRONG_CODE = 'KMRX';
const CODE_LENGTH = 4;

const STEPS = [
  ['worker', 'parado', 'Crie a Sala', 'No notebook ou na TV, à vista de todos. Ali ficam o Tabuleiro e o tempo.'],
  ['robot', 'parado', 'Entrem pelo celular', 'Cada pessoa usa o seu, sem conta nem instalação.'],
  ['alien', 'nervoso', 'Façam a mímica', 'Sem falar nem fazer sons. Se a Equipe adivinhar, ela avança no Tabuleiro.'],
];

const find = (selector) => document.querySelector(selector);
const figure = (model, pose) =>
  `<img class="figure" src="../identidade-visual/figures/${model}-${pose}.webp" width="400" height="480" alt="">`;

const limitNotice = () => `
  <section class="notice notice--limit" role="status">
    <h2>O limite gratuito de hoje acabou</h2>
    <p>O jogo volta às <strong>21h</strong>.</p>
  </section>`;

/** The notebook was the Tela compartilhada, and the phone was the Player's. */
const returnNotice = () => `
  <section class="notice notice--return">
    <div><h2>Sua Sala ${OPEN_ROOM} está aberta</h2>
      <p class="only-wide">Este navegador mostrava a Tela compartilhada.</p>
      <p class="only-narrow">Você está nela como <strong>Bia</strong>.</p></div>
    <button type="button" class="button" data-message="aqui voltaria para a Sala ${OPEN_ROOM}.">Voltar à Sala</button>
  </section>`;

const createRoom = (isOff, buttonClass) => `
  <section class="action action--create">
    <h2>Vai reunir o grupo?</h2>
    <p class="only-wide">Esta tela vira a Tela compartilhada, com o Tabuleiro e o tempo. Os outros entram pelo celular.</p>
    <p class="only-narrow small-screen"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h14v10H5zM2 19h20"/></svg>
      <span><strong>Esta tela é pequena.</strong> Crie a Sala no notebook ou na TV, para todos verem o Tabuleiro.</span></p>
    <button type="button" class="button ${buttonClass}" data-message="aqui a Sala seria criada." ${isOff ? 'disabled' : ''}>
      <span class="only-wide">Criar Sala</span><span class="only-narrow">Criar aqui mesmo</span></button>
  </section>`;

const joinRoom = (isOff, code, error) => `
  <form class="action action--join" novalidate>
    <h2>Já tem um código?</h2>
    <label class="field" for="code"><span>Código da Sala, com ${CODE_LENGTH} letras</span>
      <input id="code" value="${code}" maxlength="${CODE_LENGTH}" autocomplete="off" autocapitalize="characters" spellcheck="false"
        ${isOff ? 'disabled' : ''} ${error ? 'aria-invalid="true" aria-describedby="code-error"' : ''}></label>
    ${error ? `<p class="error" id="code-error" role="alert">${error}</p>` : ''}
    <button class="button button--join" ${isOff ? 'disabled' : ''}>Entrar na Sala</button>
  </form>`;

const notFound = (code) => `Não achamos a Sala ${code}. Confira o código na Tela compartilhada.
  <span>Se ela ficou 6 horas sem uso, já acabou: peça para criarem outra.</span>`;

function readState() {
  const state = location.hash.slice(1);
  return Object.hasOwn(STATES, state) ? state : 'inicio';
}

function show({ code = WRONG_CODE, error = notFound(code) } = {}) {
  const state = readState();
  const isOff = state === 'limite';
  const isWrong = state === 'codigo';
  document.body.dataset.state = state;
  find('#page').innerHTML = `<div class="home">
    <header class="hero">
      <div class="brand"><span class="brand__mark" aria-hidden="true"></span><span>Nome do jogo</span></div>
      <h1>Mímica com os amigos, cada um com seu celular</h1>
    </header>
    ${isOff ? limitNotice() : ''}${state === 'voltar' ? returnNotice() : ''}
    <div class="actions">
      ${createRoom(isOff, state === 'voltar' ? 'button--secondary' : '')}
      ${joinRoom(isOff, isWrong ? code : '', isWrong ? error : '')}
    </div>
    <p class="message" role="status"></p>
    <section class="how"><h2>Como se joga</h2>
      <ol class="steps">${STEPS.map(([model, pose, title, text], index) => `
        <li>${figure(model, pose)}<div><h3>${index + 1}. ${title}</h3><p>${text}</p></div></li>`).join('')}</ol></section>
  </div>`;
  find('#states').innerHTML = Object.entries(STATES).map(([key, label]) =>
    `<a href="#${key}" ${key === state ? 'aria-current="page"' : ''}>${label}</a>`).join('');
  find('#states [aria-current]').scrollIntoView({ inline: 'center', block: 'nearest' });
}

function showWrongCode(code, error) {
  history.replaceState(null, '', '#codigo');
  show({ code, error });
  find('#code').focus();
}

const showMessage = (text) => { find('.message').textContent = `Protótipo: ${text}`; };

find('#page').addEventListener('click', ({ target }) => {
  const button = target.closest('[data-message]');
  if (button) showMessage(button.dataset.message);
});
find('#page').addEventListener('input', ({ target }) => {
  target.value = target.value.toUpperCase().replace(/[^A-Z]/g, '');
});
find('#page').addEventListener('submit', (event) => {
  event.preventDefault();
  const code = find('#code').value;
  if (code === OPEN_ROOM) showMessage(`aqui entraria na Sala ${code}.`);
  else if (code.length < CODE_LENGTH) showWrongCode(code, `O código tem ${CODE_LENGTH} letras.`);
  else showWrongCode(code);
});
addEventListener('hashchange', () => { show(); scrollTo(0, 0); });
show();
