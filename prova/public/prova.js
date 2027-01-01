/** @file Page of the connection proof: connects to a Room and shows what happens to it. */

const HEARTBEAT_INTERVAL = 10_000;
/** A heartbeat without an answer for this long means the connection is dead. */
const ANSWER_LIMIT = 5_000;
const RETRY_DELAY = 2_000;
const ALARM_SECONDS = 60;

const element = (id) => document.getElementById(id);
const time = (date) => new Date(date).toLocaleTimeString('pt-BR');

const code = roomCode();
/** @type {WebSocket | undefined} */
let socket;
let heartbeat;
let answerLimit;
let retry;
/** The first state of the current connection, to compare the later ones with. */
let firstState = null;

/** The Room in the address, or a new one, put in the address to be shared. */
function roomCode() {
  const address = new URL(location.href);
  const given = address.searchParams.get('sala')?.toUpperCase();
  if (/^[A-Z]{4}$/.test(given)) return given;
  const letters = crypto.getRandomValues(new Uint8Array(4));
  const created = String.fromCharCode(...letters.map((value) => 65 + (value % 26)));
  address.searchParams.set('sala', created);
  history.replaceState(null, '', address);
  return created;
}

function log(text) {
  const entry = document.createElement('li');
  entry.textContent = `${time(Date.now())} ${text}`;
  element('log').prepend(entry);
}

function disconnect() {
  clearInterval(heartbeat);
  clearTimeout(answerLimit);
  clearTimeout(retry);
  if (!socket) return;
  socket.onopen = socket.onmessage = socket.onclose = null;
  socket.close();
}

function connect(reason) {
  disconnect();
  firstState = null;
  element('status').textContent = 'Conectando…';
  log(`conectando (${reason})`);
  const startedAt = performance.now();
  const url = new URL(`/api/rooms/${code}/connection`, location.href);
  url.protocol = url.protocol.replace('http', 'ws');
  socket = new WebSocket(url);
  // Also covers a connection that never opens.
  answerLimit = setTimeout(() => connect('sem resposta ao conectar'), ANSWER_LIMIT);

  socket.onmessage = ({ data }) => {
    clearTimeout(answerLimit);
    if (data === 'pong') {
      element('heartbeat').textContent = time(Date.now());
      return;
    }
    const state = JSON.parse(data);
    if (!firstState) {
      firstState = state;
      element('status').textContent = 'Conectado';
      log(`estado recebido em ${Math.round(performance.now() - startedAt)} ms`);
      heartbeat = setInterval(sendHeartbeat, HEARTBEAT_INTERVAL);
    }
    draw(state);
  };
  socket.onclose = ({ code: closeCode }) => {
    disconnect();
    element('status').textContent = 'Sem conexão. Tentando de novo…';
    log(`conexão caiu (código ${closeCode})`);
    retry = setTimeout(() => connect('nova tentativa'), RETRY_DELAY);
  };
}

function sendHeartbeat() {
  socket.send('ping');
  clearTimeout(answerLimit);
  answerLimit = setTimeout(() => connect('sinal de vida sem resposta'), ANSWER_LIMIT);
}

function draw({ starts, startedAt, connections, connection, alarm }) {
  const hibernations = starts - firstState.starts;
  element('hibernation').textContent =
    hibernations > 0
      ? `Hibernou e voltou ${hibernations}x, e esta conexão continuou a mesma`
      : 'Ainda não observada nesta conexão';
  element('starts').textContent = `${starts} (a última às ${time(startedAt)})`;
  element('connections').textContent = connections;
  element('connection').textContent = `${connection.id}, desde ${time(connection.since)}`;
  element('alarm').textContent = describeAlarm(alarm);
}

function describeAlarm(alarm) {
  if (!alarm) return 'Nenhum';
  if (!alarm.firedAt) return `Marcado para ${time(alarm.dueAt)}`;
  const delay = Date.parse(alarm.firedAt) - Date.parse(alarm.dueAt);
  return `Disparou às ${time(alarm.firedAt)}, ${delay} ms depois do horário marcado`;
}

element('code').textContent = code;
element('link').textContent = location.href;
element('link').href = location.href;
element('ask-state').onclick = () => {
  if (socket.readyState !== WebSocket.OPEN) return;
  socket.send('state');
  log('estado pedido');
};
element('set-alarm').onclick = async () => {
  try {
    const answer = await fetch(`/api/rooms/${code}/alarm`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ seconds: ALARM_SECONDS }),
    });
    log(answer.ok ? 'alarme marcado' : `alarme recusado (${answer.status})`);
  } catch {
    log('alarme não marcado: sem conexão');
  }
};
document.addEventListener('visibilitychange', () => {
  // A locked phone may be left with a dead connection that still looks open.
  if (document.visibilityState === 'visible') connect('a página voltou a ficar visível');
  else log('a página ficou oculta');
});
connect('página aberta');
