/** @file Receives views from the server of the local network, through Server-Sent Events. */

/** @type {import('./connection.js').OpenConnection} */
export function openEventStream(token, { onOpen, onDrop, onView, onSign }) {
  const query = token === null ? '' : `?token=${encodeURIComponent(token)}`;
  const events = new EventSource(`/api/events${query}`);
  events.onopen = onOpen;
  // The browser reconnects by itself.
  events.onerror = onDrop;
  events.onmessage = ({ data }) => onView(JSON.parse(data));
  events.addEventListener('heartbeat', onSign);
  return { close: () => events.close(), check: () => false };
}
