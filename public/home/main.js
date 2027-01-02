/** @file The home page: creates a Room or enters one by its code. */

const createButton = document.querySelector('#create-button');
const createError = document.querySelector('#create-error');
const enterForm = document.querySelector('#enter-form');
const codeInput = document.querySelector('#room-code');
const enterError = document.querySelector('#enter-error');

createButton.addEventListener('click', async () => {
  createButton.disabled = true;
  createError.textContent = '';
  try {
    const response = await fetch('/api/rooms', { method: 'POST' });
    if (!response.ok) throw new Error(`status ${response.status}`);
    const { code, hostKey } = await response.json();
    // After the `#`, which the browser does not send to the server.
    location.assign(`/tela/${code}#${hostKey}`);
  } catch {
    createButton.disabled = false;
    createError.textContent = 'Não foi possível criar a Sala. Confira a internet e toque de novo.';
  }
});

// The browser may bring the page back as it was left, with the button still disabled.
addEventListener('pageshow', () => {
  createButton.disabled = false;
});

enterForm.addEventListener('submit', (event) => {
  event.preventDefault();
  location.assign(`/sala/${codeInput.value.toUpperCase()}`);
});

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
