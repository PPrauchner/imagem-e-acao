/**
 * @file The real Worker with a made-up Deck, plus what the tests need to know and choose about a
 * Room: how often it came to memory, what it keeps and how long it and its Turns last.
 */
import { TURN_DURATIONS } from '../../src/game/turn-actions.js';
import { IDLE_LIMIT, STATE_FORMAT } from '../../src/server/room.js';
import worker, { Origin as RealOrigin, Room as RealRoom } from '../../src/worker.js';
import { fakeDeck } from './fake-deck.js';

const TEST_ROUTE = /^\/test\/rooms\/([A-Z]{4})\/(starts|turn-duration|stored|create|lose-alarm)$/;

export class Room extends RealRoom {
  constructor(ctx, env) {
    super(ctx, env, {
      deck: fakeDeck,
      idleLimit: env.TEST_IDLE_LIMIT ?? IDLE_LIMIT,
      stateFormat: env.TEST_STATE_FORMAT ?? STATE_FORMAT,
      get turnDurations() {
        const duration = ctx.storage.kv.get('test-turn-duration');
        return duration ? { standard: duration, hard: duration } : TURN_DURATIONS;
      },
    });
    ctx.storage.kv.put('test-starts', this.starts() + 1);
  }

  starts() {
    return this.ctx.storage.kv.get('test-starts') ?? 0;
  }

  /** @param {number} duration - In milliseconds, for every Category. */
  setTurnDuration(duration) {
    this.ctx.storage.kv.put('test-turn-duration', duration);
  }

  stored() {
    const entries = [...this.ctx.storage.kv.list()];
    return entries.filter(([key]) => !key.startsWith('test-'));
  }

  loseAlarm() {
    this.ctx.storage.deleteAlarm();
  }
}

/** With the windows that the test chose, if any. */
export class Origin extends RealOrigin {
  constructor(ctx, env) {
    const window = env.TEST_LIMIT_WINDOW;
    super(ctx, env, window && { wrongCodes: window, newRooms: window });
  }
}

/** What the platform does with a Durable Object once the daily quota is over. */
const exhausted = {
  getByName() {
    throw new Error('Exceeded allowed rows written in Durable Objects free tier.');
  },
};

export default {
  async fetch(request, env, ctx) {
    const route = TEST_ROUTE.exec(new URL(request.url).pathname);
    if (request.headers.has('x-test-over-quota')) {
      return worker.fetch(request, { ...env, ROOMS: exhausted, ORIGINS: exhausted }, ctx);
    }
    if (!route) return worker.fetch(request, env, ctx);
    const [, code, resource] = route;
    const room = env.ROOMS.getByName(code);
    if (resource === 'starts') return Response.json(await room.starts());
    if (resource === 'stored') return Response.json(await room.stored());
    if (resource === 'create') return Response.json(await room.create(await request.json()));
    if (resource === 'lose-alarm') await room.loseAlarm();
    else await room.setTurnDuration(await request.json());
    return new Response(null, { status: 204 });
  },
};
