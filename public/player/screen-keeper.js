/**
 * @file Keeps the phone's screen on while its Player is in the game, and says when to ask for
 * a longer screen timeout instead. Receives the browser's parts, so that it can be tested.
 */

/**
 * @typedef {Object} ScreenKeeper
 * @property {(hasJoined: boolean) => void} update - Whether this phone is a Player's now.
 */

/**
 * @param {WakeLock | undefined} wakeLock - Undefined without support, as without HTTPS.
 * @param {Document} page
 * @param {(isNeeded: boolean) => void} onTip - Whether the page has to show the tip.
 * @returns {ScreenKeeper}
 */
export function createScreenKeeper(wakeLock, page, onTip) {
  let hasJoined = false;
  let isAsking = false;
  let isRefused = false;
  /** @type {WakeLockSentinel | null} */
  let lock = null;

  async function keepOn() {
    if (wakeLock === undefined) return;
    if (!hasJoined || page.visibilityState !== 'visible') return;
    if (isAsking || lock?.released === false) return;
    isAsking = true;
    try {
      lock = await wakeLock.request('screen');
      isRefused = false;
    } catch {
      isRefused = true;
    }
    isAsking = false;
    // The place may have been lost while the browser answered.
    if (!hasJoined) lock?.release();
    tellTip();
  }

  function tellTip() {
    // Without support, it is known before joining, and the game is not the time to repeat it.
    onTip(wakeLock === undefined ? !hasJoined : hasJoined && isRefused);
  }

  // The browser lets the screen go whenever the page is hidden.
  page.addEventListener('visibilitychange', keepOn);
  // Some browsers only accept the request from a tap, as when the page opens already joined.
  page.addEventListener('click', keepOn);

  return {
    update(value) {
      hasJoined = value;
      if (hasJoined) keepOn();
      else lock?.release();
      tellTip();
    },
  };
}
