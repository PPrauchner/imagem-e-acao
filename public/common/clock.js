/** @file Counts down the time left. Used by both pages. */

const REDRAW_INTERVAL = 200;

/** The timer of each clock, by its element. */
const timers = new WeakMap();

/**
 * Counts from the time received, never from the device's date, which may be wrong. Reaching
 * zero changes nothing by itself: the server says when the time is up. With a saved game not
 * resumed yet, no time is running.
 *
 * @param {HTMLElement} element
 * @param {import('../../src/server/view.js').View} view
 */
export function drawClock(element, { turn, resumeChoice }) {
  clearInterval(timers.get(element));
  const remaining = resumeChoice ? null : (turn?.remaining ?? null);
  element.hidden = remaining === null;
  if (remaining === null) return;

  const end = performance.now() + remaining;
  const draw = () => {
    element.textContent = Math.max(0, Math.ceil((end - performance.now()) / 1000));
  };
  draw();
  timers.set(element, setInterval(draw, REDRAW_INTERVAL));
}
