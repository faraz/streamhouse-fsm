import type { ClientExposure } from './types';
import { DECK_CLIENTS, FALSE_BLOCK, FOLLOWED } from '../story';

// The story's clients and figures are in story/brokerage.json. They are exported again here
// because the book is where the screen looks for them.
export { BREACH_CLOSE_PCT, DECK_CLIENTS, FALSE_BLOCK, FOLLOWED, STALE_REPORTED } from '../story';

/** The two clients the story is told with: wherever a client is listed, these are the ones to find. */
export const STORY_CLIENTS: readonly string[] = [FOLLOWED, FALSE_BLOCK];

/** A fixed seed for the generated clients. It is a number for the generator, not a client id. */
const BOOK_SEED = 4417;

/** Deterministic, so a test and a rehearsal see the same book. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The deck's eight, then as many generated clients as asked for. Generated utilisation
 * stays below the escalation threshold, so the only thing that ever crosses a line is a
 * narrative event.
 */
export function buildBook(clientCount: number, seed = BOOK_SEED): ClientExposure[] {
  const rnd = mulberry32(seed);
  const now = 0;

  const deck: ClientExposure[] = DECK_CLIENTS.map((c) => ({
    clientId: c.id,
    exposureUsd: c.exposureUsd,
    limitUsd: c.limitUsd,
    limitUtilPct: (c.exposureUsd / c.limitUsd) * 100,
    asOf: now,
    lastSource: 'book_of_record.changes',
  }));

  const generated: ClientExposure[] = [];
  const taken = new Set(DECK_CLIENTS.map((c) => c.id));
  while (deck.length + generated.length < clientCount) {
    const id = String(1000 + Math.floor(rnd() * 8999));
    if (taken.has(id)) continue;
    taken.add(id);
    const limitUsd = Math.round((20 + rnd() * 480) * 1e6);
    // Capped below the escalation threshold on purpose.
    const util = 8 + rnd() * 66;
    generated.push({
      clientId: id,
      exposureUsd: (limitUsd * util) / 100,
      limitUsd,
      limitUtilPct: util,
      asOf: now,
      lastSource: 'book_of_record.changes',
    });
  }

  return [...deck, ...generated];
}
