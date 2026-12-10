/**
 * Six systems, six shapes, six ages. Only one carries a time, and that is the point:
 * reconciling these is the work Connect and Flink are shown doing.
 *
 * Ages are at the demo's opening instant and climb with the simulated day, except the
 * intraday feed, which is always current, and the book of record once it is read at
 * source rather than waiting for a nightly extract.
 */
import { DECK_CLIENTS, FOLLOWED, OPENING_PX } from '../story';

/** The followed client's opening exposure, as the clearing statement prints it. */
const TOTAL_DUE = (DECK_CLIENTS.find((c) => c.id === FOLLOWED)?.exposureUsd ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2 });

export interface SourceDef {
  /** The `source` its Flink statement stamps: the name the governed record knows it by. */
  id: string;
  name: string;
  shape: string;
  raw: string;
  /** Age in seconds when the demo opens. */
  openingAgeSec: number;
  /** True for the source that change data capture makes current in Streamhouse mode. */
  becomesLive: boolean;
}

export const SOURCES: ReadonlyArray<SourceDef> = [
  {
    id: 'mq_intraday',
    name: 'Intraday feed',
    shape: 'Messages on MQ',
    raw: `MSG|ACCT=${FOLLOWED}|SYM=ESZ6|QTY=+240|PX=${OPENING_PX}|TS=14:06:19`,
    openingAgeSec: 2,
    becomesLive: false,
  },
  {
    id: 'venue',
    name: 'Venue',
    shape: 'Loose fields, no time',
    raw: `{"acct":"${FOLLOWED}","sym":"ESZ6","q":240,"p":${OPENING_PX}}`,
    openingAgeSec: 7560, // reconciles at noon
    becomesLive: false,
  },
  {
    id: 'desk_sheet',
    name: 'Desk spreadsheet',
    shape: 'Typed cells',
    raw: `${FOLLOWED},ESZ6,240,${OPENING_PX}`,
    openingAgeSec: 11400,
    becomesLive: false,
  },
  {
    id: 'custodial',
    name: 'Custodial file',
    shape: 'Fixed-width columns',
    raw: `${FOLLOWED.padEnd(10)}ESZ6      000240  ${String(Math.round(OPENING_PX * 1000)).padStart(9, '0')}`,
    openingAgeSec: 29160, // landed at 06:00
    becomesLive: false,
  },
  {
    id: 'clearing',
    name: 'Clearing statement',
    shape: 'Printed total',
    raw: `TOTAL DUE        ${TOTAL_DUE}`,
    openingAgeSec: 93600, // yesterday
    becomesLive: false,
  },
  {
    id: 'book_of_record',
    name: 'Position file',
    shape: 'Nightly extract / mainframe',
    raw: `${FOLLOWED}|ESZ6|240|${OPENING_PX}|2026-11-08T22:00:00`,
    openingAgeSec: 57960, // last night's close
    becomesLive: true,
  },
];

/** What the position file becomes once it is read at its source. */
export const LIVE_BOOK_OF_RECORD = {
  shape: 'Change data capture / mainframe',
  raw: `${FOLLOWED}|ESZ6|240|${OPENING_PX}|INSERT|2026-11-09T14:06:19`,
  ageSec: 3,
};
