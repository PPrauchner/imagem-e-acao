/**
 * @file The real Worker with a made-up Deck, plus what the tests need to know and choose about a
 * Room: how often it came to memory and how long its Turns last.
 */
import { TURN_DURATIONS } from '../../src/game/turn-actions.js';
import worker, { Room as RealRoom } from '../../src/worker.js';
import { fakeDeck } from './fake-deck.js';

const TEST_ROUTE = /^\/test\/rooms\/([A-Z]{4})\/(starts|turn-duration)$/;

export class Room extends RealRoom {
  constructor(ctx, env) {
    super(ctx, env, {
      deck: fakeDeck,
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
}

export default {
  async fetch(request, env, ctx) {
    const route = TEST_ROUTE.exec(new URL(request.url).pathname);
    if (!route) return worker.fetch(request, env, ctx);
    const [, code, resource] = route;
    const room = env.ROOMS.getByName(code);
    if (resource === 'starts') return Response.json(await room.starts());
    await room.setTurnDuration(await request.json());
    return new Response(null, { status: 204 });
  },
};
