/** @file The real Worker, plus a way for the tests to know how often a Room came to memory. */
import worker, { Room as RealRoom } from '../../src/worker.js';

const STARTS_ROUTE = /^\/test\/rooms\/([A-Z]{4})\/starts$/;

export class Room extends RealRoom {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.kv.put('test-starts', this.starts() + 1);
  }

  starts() {
    return this.ctx.storage.kv.get('test-starts') ?? 0;
  }
}

export default {
  async fetch(request, env, ctx) {
    const route = STARTS_ROUTE.exec(new URL(request.url).pathname);
    if (!route) return worker.fetch(request, env, ctx);
    return Response.json(await env.ROOMS.getByName(route[1]).starts());
  },
};
