/** @file The order in which a result is told. It only shows what was already decided. */

const SECONDS = { roll: 1.4, result: 0.6, space: 0.32, effect: 0.9 };
const SIMPLE_PACE = 0.6;
const EFFECT_MOVES = { 'advance-2': 2, 'go-back-2': -2, 'all-play': 0 };

/**
 * @typedef {Object} Step
 * @property {'roll' | 'result' | 'walk' | 'effect' | 'announce'} type
 * @property {number} start - In seconds.
 * @property {number} end
 * @property {number} from - Space at the start of the step.
 * @property {number} to
 * @property {string} [effect]
 */

/** @returns {{steps: Step[], announceAt: number, number: number, kind: string}} */
export function planSequence({ kind, number, from, size, specials = {}, isPhysical = false, isSimple = false }) {
  const pace = isSimple ? SIMPLE_PACE : 1;
  const steps = [];
  let space = from;
  let clock = 0;
  const add = (type, seconds, to = space, more = {}) => {
    steps.push({ type, start: clock, end: clock + seconds * pace, from: space, to, ...more });
    space = to;
    clock += seconds * pace;
  };
  const walkTo = (to) => add('walk', Math.abs(to - space) * SECONDS.space, to);

  if (!isPhysical) {
    add('roll', SECONDS.roll);
    add('result', SECONDS.result);
  }
  if (kind === 'movement') {
    walkTo(Math.min(from + number, size));
    const effect = specials[space];
    if (effect) {
      add('effect', SECONDS.effect, space, { effect });
      if (EFFECT_MOVES[effect]) walkTo(space + EFFECT_MOVES[effect]);
    }
  }
  const announceAt = clock;
  add('announce', Infinity);
  return { steps, announceAt, number, kind };
}

/** @returns {Step & {space: number, progress: number}} `space` is between two while walking. */
export function readMoment({ steps }, seconds) {
  const step = steps.find(({ end }) => seconds < end) ?? steps.at(-1);
  const progress = step.end === Infinity ? 1 : (seconds - step.start) / (step.end - step.start);
  return { ...step, progress, space: step.from + (step.to - step.from) * progress };
}
