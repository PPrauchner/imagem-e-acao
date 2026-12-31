/** @file Tells everyone, for a while, that someone took their place back with "Sou eu". */

/** Long enough to be noticed from across the room. */
const NOTICE_DURATION = 20_000;

const notice = document.querySelector('#claim-notice');

/** Undefined until the first view: what happened before the page opened is not news. */
let lastNumber;
let timer;

/** @param {import('../../src/server/view.js').View} view */
export function drawClaimNotice({ lastClaim }) {
  const number = lastClaim?.number ?? 0;
  const isNews = lastNumber !== undefined && number > 0 && number !== lastNumber;
  lastNumber = number;
  if (!isNews) return;

  notice.textContent =
    `${lastClaim.name} respondeu “Sou eu” em outro celular. O anterior foi desconectado.`;
  notice.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => {
    notice.hidden = true;
  }, NOTICE_DURATION);
}
