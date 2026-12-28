/** @file How each Special Space is told on the shared screen, by its type. */

/**
 * `mark` fits a Space of the Board. The moves are a sign, not an arrow, because the track turns at the
 * end of each row.
 *
 * @type {Record<string, {mark: string, name: string}>}
 */
export const SPECIAL_SPACES = {
  'advance-2': { mark: '+2', name: 'avance 2' },
  'go-back-2': { mark: '−2', name: 'volte 2' },
  'all-play': { mark: 'Todos', name: 'todos jogam' },
};
