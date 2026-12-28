/**
 * @file Alarme: the end-of-time sound of the shared screen, made on the spot
 * by the browser's own synthesizer, so nothing comes from the internet. The
 * browser blocks sound until a click, hence "Ativar som" after every reload.
 */

const BEEPS = 3;
const BEEP_SECONDS = 0.35;
const GAP_SECONDS = 0.15;

/**
 * @typedef {Object} Alarm
 * @property {() => boolean} enabled - Whether the browser lets the page play sound now.
 * @property {() => Promise<void>} enable - Unlocks the sound; must run inside a click.
 * @property {() => void} ring - Plays the alarm, if enabled.
 */

/**
 * Creates the alarm of the page.
 *
 * @param {typeof AudioContext} AudioContextClass - The browser's `AudioContext`.
 * @returns {Alarm} The alarm.
 */
export function createAlarm(AudioContextClass) {
  /** @type {AudioContext | null} */
  let audio = null;
  const enabled = () => audio?.state === 'running';
  return {
    enabled,
    async enable() {
      audio ??= new AudioContextClass();
      await audio.resume();
    },
    ring() {
      if (!enabled()) return;
      for (let index = 0; index < BEEPS; index += 1) {
        const startsAt = audio.currentTime + index * (BEEP_SECONDS + GAP_SECONDS);
        const oscillator = audio.createOscillator();
        const gain = audio.createGain();
        oscillator.type = 'square';
        oscillator.frequency.value = 880;
        gain.gain.setValueAtTime(0.3, startsAt);
        gain.gain.exponentialRampToValueAtTime(0.001, startsAt + BEEP_SECONDS);
        oscillator.connect(gain).connect(audio.destination);
        oscillator.start(startsAt);
        oscillator.stop(startsAt + BEEP_SECONDS);
      }
    },
  };
}
