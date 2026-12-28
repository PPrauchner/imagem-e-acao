/**
 * @file Keeps a page connected to the server's event stream. A locked phone
 * may keep a dead connection, so the page drops it and opens a fresh one
 * whenever it becomes visible again; the server answers with the full view.
 */

/**
 * @typedef {Object} EventStream
 * @property {((event: { data: string }) => void) | null} [onmessage]
 * @property {() => void} close
 */

/**
 * @typedef {Object} ConnectionOptions
 * @property {EventTarget & { visibilityState: string }} document - The page document.
 * @property {(url: string) => EventStream} createSource - Opens a stream, e.g. `(url) => new EventSource(url)`.
 * @property {() => string} url - Address of the stream at the moment of connecting.
 * @property {(view: Record<string, unknown>) => void} onView - Receives every view.
 */

/**
 * Connects now and again each time the page becomes visible.
 *
 * @param {ConnectionOptions} options - Page document, stream factory, address and view handler.
 * @returns {{ reconnect: () => void }} Lets the page reconnect at once, e.g. after joining.
 */
export function keepConnected({ document, createSource, url, onView }) {
  let source = null;
  const reconnect = () => {
    source?.close();
    source = createSource(url());
    source.onmessage = (event) => onView(JSON.parse(event.data));
  };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') reconnect();
  });
  reconnect();
  return { reconnect };
}
