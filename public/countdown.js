/**
 * @file Contagem: what the pages show of the time. The server sends the time
 * left; the page only subtracts what elapsed since the view arrived, measured
 * by its own steady timer, so a phone's wrong clock never changes the count.
 */

/**
 * @typedef {Object} TimedView
 * @property {{ turn: number, phase: string | null }} stamp
 * @property {{ remainingMs?: number | null, durationMs?: number | null } | null} turn
 */

/**
 * Seconds to show now.
 *
 * @param {TimedView} view - The last view received.
 * @param {number} elapsedMs - Milliseconds since it arrived, e.g. by `performance.now()`.
 * @returns {number | null} Whole seconds left, rounded up; the full time before "Iniciar";
 *   `null` when there is no time to show.
 */
export function secondsLeft({ stamp, turn }, elapsedMs) {
  const { remainingMs = null, durationMs = null } = turn ?? {};
  if (stamp.phase === 'cardDealt') return durationMs === null ? null : Math.ceil(durationMs / 1000);
  if (remainingMs === null) return null;
  const left = stamp.phase === 'timerRunning' ? remainingMs - elapsedMs : remainingMs;
  return Math.max(0, Math.ceil(left / 1000));
}

/**
 * Tells whether the time ran out between two views: the moment of the alarm.
 *
 * @param {TimedView | null} previous - The view before; `null` on opening the page.
 * @param {TimedView} next - The view just received.
 * @returns {boolean} Whether the running time of that Turno is now up.
 */
export function timeRanOut(previous, next) {
  return previous?.stamp.phase === 'timerRunning' && next.stamp.phase === 'awaitingResult'
    && previous.stamp.turn === next.stamp.turn;
}
