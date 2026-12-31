/**
 * @file The alarm of the end of the time, made on the spot by the browser itself, so that no
 * sound file is needed. Browsers block sound until a click, hence "Ativar som".
 */

const BEEPS = 3;
const BEEP_SECONDS = 0.35;
const GAP_SECONDS = 0.15;
const PITCH = 880;
const VOLUME = 0.3;

/** @typedef {import('../../src/server/view.js').View} View */

/**
 * @typedef {Object} Alarm
 * @property {() => boolean} isOn - Whether the browser lets the page play sound now.
 * @property {() => Promise<void>} turnOn - Only works from inside a click.
 * @property {() => void} ring - Silent while the sound is off.
 */

/**
 * @param {typeof AudioContext} AudioContextClass
 * @param {() => void} onChange - Called whenever `isOn` may have changed.
 * @returns {Alarm}
 */
export function createAlarm(AudioContextClass, onChange) {
  /** @type {AudioContext | null} */
  let audio = null;
  const isOn = () => audio?.state === 'running';
  return {
    isOn,
    async turnOn() {
      if (audio === null) {
        audio = new AudioContextClass();
        audio.addEventListener('statechange', onChange);
      }
      await audio.resume();
    },
    ring() {
      if (!isOn()) return;
      for (let beep = 0; beep < BEEPS; beep++) {
        playBeep(audio, audio.currentTime + beep * (BEEP_SECONDS + GAP_SECONDS));
      }
    },
  };
}

/** @param {AudioContext} audio @param {number} startsAt - In seconds of its own clock. */
function playBeep(audio, startsAt) {
  const endsAt = startsAt + BEEP_SECONDS;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = 'square';
  oscillator.frequency.value = PITCH;
  gain.gain.setValueAtTime(VOLUME, startsAt);
  gain.gain.exponentialRampToValueAtTime(0.001, endsAt);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(startsAt);
  oscillator.stop(endsAt);
}

/**
 * Tells the end of the time from a page that opens, or comes back, with the time already up.
 *
 * @param {Pick<View, 'moment'> | null} previous - Null when the page has just opened.
 * @param {Pick<View, 'moment'>} current
 * @returns {boolean}
 */
export function hasTimeRunOut(previous, current) {
  return (
    previous?.moment.phase === 'time-running' &&
    current.moment.phase === 'awaiting-result' &&
    previous.moment.turn === current.moment.turn &&
    previous.moment.allPlay === current.moment.allPlay
  );
}
