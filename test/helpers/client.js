/**
 * @file Simulated client for tests against the running server: listens to the
 * Server-Sent Events stream like a page does and sends actions over HTTP.
 */

/**
 * @typedef {Object} SimulatedConnection
 * @property {() => Promise<Record<string, unknown>>} next - Resolves with the next view received.
 * @property {() => void} close - Drops the connection, like a locked phone.
 */

/**
 * Opens the event stream of a recipient.
 *
 * @param {string} baseUrl - Server address, e.g. `http://127.0.0.1:1234`.
 * @param {string | null} [playerId] - Identifier stored on the phone; none for the shared screen.
 * @returns {Promise<SimulatedConnection>} The open connection.
 */
export async function connect(baseUrl, playerId = null) {
  const controller = new AbortController();
  const query = playerId ? `?playerId=${encodeURIComponent(playerId)}` : '';
  const response = await fetch(`${baseUrl}/events${query}`, { signal: controller.signal });
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  const views = [];
  const waiting = [];
  let buffer = '';

  (async () => {
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) return;
        buffer += value;
        let end;
        while ((end = buffer.indexOf('\n\n')) !== -1) {
          const event = buffer.slice(0, end);
          buffer = buffer.slice(end + 2);
          const data = event.split('\n').filter((line) => line.startsWith('data: ')).map((line) => line.slice(6)).join('\n');
          if (!data) continue;
          const view = JSON.parse(data);
          if (waiting.length) waiting.shift()(view);
          else views.push(view);
        }
      }
    } catch {
      // Aborted by close(): nothing more will arrive.
    }
  })();

  return {
    next: () => (views.length ? Promise.resolve(views.shift()) : new Promise((resolve) => waiting.push(resolve))),
    close: () => controller.abort(),
  };
}

/**
 * Sends an action as a page does.
 *
 * @param {string} baseUrl - Server address.
 * @param {Record<string, unknown>} action - The action, with its stamp and `playerId` when known.
 * @param {Record<string, string>} [headers] - Extra headers, e.g. the `Origin` of the page.
 * @returns {Promise<{ accepted: boolean, playerId?: string }>} The server's answer.
 */
export async function send(baseUrl, action, headers = {}) {
  const response = await fetch(`${baseUrl}/actions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(action),
  });
  return response.json();
}

/**
 * Sends an action as the shared screen open on this machine does.
 *
 * @param {string} baseUrl - Server address, on `localhost`.
 * @param {Record<string, unknown>} action - The action, with its stamp.
 * @returns {Promise<{ accepted: boolean }>} The server's answer.
 */
export function sendAsHost(baseUrl, action) {
  return send(baseUrl, action, { Origin: baseUrl });
}
