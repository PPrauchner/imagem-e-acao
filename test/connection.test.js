import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keepConnected } from '../public/connection.js';

/** A page document whose visibility the test controls. */
function fakeDocument() {
  const document = new EventTarget();
  document.visibilityState = 'visible';
  document.becomes = (state) => {
    document.visibilityState = state;
    document.dispatchEvent(new Event('visibilitychange'));
  };
  return document;
}

/** Records every event stream the page opens. */
function fakeSources() {
  const opened = [];
  const createSource = (url) => {
    const source = { url, closed: false, close: () => { source.closed = true; } };
    opened.push(source);
    return source;
  };
  return { opened, createSource };
}

test('the page opens the event stream at once, at the address of the moment', () => {
  const document = fakeDocument();
  const { opened, createSource } = fakeSources();
  keepConnected({ document, createSource, url: () => '/events?playerId=p1', onView: () => {} });
  assert.deepEqual(opened.map((source) => source.url), ['/events?playerId=p1']);
});

test('the page reconnects when it becomes visible again', () => {
  const document = fakeDocument();
  const { opened, createSource } = fakeSources();
  keepConnected({ document, createSource, url: () => '/events', onView: () => {} });

  document.becomes('hidden');
  assert.equal(opened.length, 1, 'hiding does not reconnect');
  document.becomes('visible');
  assert.equal(opened.length, 2);
  assert.equal(opened[0].closed, true, 'the old stream is dropped');
  assert.equal(opened[1].closed, false);
});

test('each view received is handed to the page', () => {
  const document = fakeDocument();
  const { opened, createSource } = fakeSources();
  const views = [];
  keepConnected({ document, createSource, url: () => '/events', onView: (view) => views.push(view) });
  opened[0].onmessage({ data: '{"players":[]}' });
  assert.deepEqual(views, [{ players: [] }]);
});
