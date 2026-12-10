/**
 * The story, read from one file: story/brokerage.json.
 *
 * The screen, the Worker, the simulator and the scripts all take the clients and the numbers
 * of the story from that file. The SQL in sql/ is written by hand, so that a person can read
 * it and paste it. src/__tests__/repository.test.ts makes sure that the SQL agrees with the file.
 *
 * To tell a different story, change the file, then change the SQL until the tests pass.
 */
import story from '../story/brokerage.json';

export const STORY = story;

/** The eight clients that the deck names, with the limits and exposures it states. */
export const DECK_CLIENTS: ReadonlyArray<{ id: string; limitUsd: number; exposureUsd: number }> = story.clients;
/** The client the talk follows, and the one the breach happens to. */
export const FOLLOWED: string = story.followedClient;
/** The mirror case: its stale number reads high, so a good trade gets refused. */
export const FALSE_BLOCK: string = story.falseBlockClient;
/** What last night's file says for the two story clients, against the true figures. */
export const STALE_REPORTED: Record<string, number> = story.staleReportedUsd;
/** Where the followed client closed the day its copy read low, as a share of its limit. */
export const BREACH_CLOSE_PCT: number = story.breachClosePct;

/** Where the risk agent escalates, as a share of the limit. */
export const ESCALATE_PCT: number = story.escalatePct;
/** The Flink guard sends a larger quantity to the dead letter topic. */
export const DESK_BOUND_LOTS: number = story.deskBoundLots;
/** The price of each opening position and of each sample record. */
export const OPENING_PX: number = story.openingPrice;

export const FILL = story.fill;
export const FAT_FINGER = story.fatFinger;

/** The client that scripts/verify.sh writes to. No feed and no presenter event reaches it. */
export const VERIFICATION_CLIENT = story.verificationClient;

/** 2400000 as "2,400,000", for text on the screen. */
export const grouped = (n: number): string => n.toLocaleString('en-US');
