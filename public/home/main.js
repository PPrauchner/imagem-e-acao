/** @file The home page: creates a Room, enters one by its code or goes back to an open one. */
import { askGame, findOutage } from '../common/outage.js';
import { findOpenRooms } from './open-rooms.js';

const createButton = document.querySelector('#create-button');
const createError = document.querySelector('#create-error');
const enterForm = document.querySelector('#enter-form');
const enterButton = document.querySelector('#enter-button');
const codeInput = document.querySelector('#room-code');
const enterError = document.querySelector('#enter-error');
const returnOffer = document.querySelector('#return-offer');
const returnLinks = document.querySelector('#return-links');
const returnError = document.querySelector('#return-error');

createButton.addEventListener('click', async () => {
  createButton.disabled = true;
  createError.textContent = '';
  const { value: room, failure } = await askGame('/api/rooms', { method: 'POST' });
  if (failure) {
    createButton.disabled = false;
    createError.textContent = failure.message;
    return;
  }
  // After the `#`, which the browser does not send to the server.
  location.assign(`/tela/${room.code}#${room.hostKey}`);
});

// The browser may bring the page back as it was left, with the buttons still disabled.
addEventListener('pageshow', () => {
  createButton.disabled = false;
  setEntering(false);
  // By then, this browser may have entered other Rooms.
  offerReturn();
});

async function offerReturn() {
  const rooms = await findOpenRooms();
  returnLinks.replaceChildren(
    ...rooms.flatMap(({ code, player, host }) => [
      ...(player ? [createLink(`/sala/${code}`, `Sala ${code}: voltar como Jogador`)] : []),
      ...(host ? [createLink(`/tela/${code}`, `Sala ${code}: abrir a Tela compartilhada`)] : []),
    ]),
  );
  returnOffer.hidden = rooms.length === 0;
}

function createLink(address, text) {
  const link = document.createElement('a');
  link.className = 'big-button return-links__link';
  link.href = address;
  link.textContent = text;
  link.addEventListener('click', (event) => {
    // To open in another tab is up to the browser.
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    enterRoom(address, returnError);
  });
  return link;
}

enterForm.addEventListener('submit', (event) => {
  event.preventDefault();
  enterRoom(`/sala/${codeInput.value.toUpperCase()}`, enterError);
});

/** Only leaves this page if the game answers: without internet, the browser would show its own. */
async function enterRoom(address, error) {
  if (enterButton.disabled) return;
  setEntering(true);
  error.textContent = '';
  const code = address.split('/').at(-1);
  const outage = await findOutage(`/api/rooms/${code}/identity`);
  if (outage) {
    setEntering(false);
    error.textContent = outage.message;
    return;
  }
  location.assign(address);
}

/** While the game does not answer, every way into a Room waits. */
function setEntering(isEntering) {
  enterButton.disabled = isEntering;
  returnLinks.inert = isEntering;
}

// The other pages come back here when their Room does not exist.
const missingCode = new URLSearchParams(location.search).get('inexistente');
if (missingCode !== null) {
  codeInput.value = missingCode;
  enterError.textContent =
    `Não existe Sala com o código ${missingCode}. ` +
    'Confira as letras na Tela compartilhada. Se estiverem certas, a Sala acabou: ela é apagada ' +
    'depois de 6 horas sem uso. Crie outra para jogar de novo.';
  codeInput.select();
}
