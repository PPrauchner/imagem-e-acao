/** @file Measures the frames per second and what the page has downloaded. */

const WINDOW = 1000;
const MEGABYTE = 1024 * 1024;

export class FrameMeter {
  #frames = [];
  #measurement = null;

  /** @param {number} now @param {number} duration - Since the last frame, in milliseconds. */
  add(now, duration) {
    this.#frames.push(now);
    while (this.#frames[0] <= now - WINDOW) this.#frames.shift();
    this.#measurement?.durations.push(duration);
    if (this.#measurement && now >= this.#measurement.end) this.#finish();
  }

  get framesPerSecond() {
    return this.#frames.length;
  }

  /** @returns {Promise<{average: number, slowest: number}>} Both in frames per second. */
  measure(seconds) {
    return new Promise((resolve) => {
      this.#measurement = { durations: [], end: performance.now() + seconds * 1000, resolve };
    });
  }

  #finish() {
    const { durations, resolve } = this.#measurement;
    this.#measurement = null;
    durations.sort((one, other) => other - one);
    const rate = (some) => 1000 / (some.reduce((total, each) => total + each, 0) / some.length);
    const slowest = durations.slice(0, Math.ceil(durations.length / 100));
    resolve({ average: rate(durations), slowest: rate(slowest) });
  }
}

/** @returns {{compressed: number, full: number, external: number}} Sizes in megabytes. */
export function readDownloads() {
  const entries = [
    ...performance.getEntriesByType('navigation'),
    ...performance.getEntriesByType('resource'),
  ];
  const files = [...new Map(entries.map((entry) => [entry.name, entry])).values()];
  const total = (field) => files.reduce((sum, entry) => sum + entry[field], 0) / MEGABYTE;
  return {
    compressed: total('encodedBodySize'),
    full: total('decodedBodySize'),
    external: files.filter(({ name }) => new URL(name).origin !== location.origin
      && !name.startsWith('blob:')).length,
  };
}
