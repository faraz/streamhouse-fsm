/**
 * The repository agrees with itself.
 *
 * Three files hold the names and numbers that the rest of the repository uses:
 * sql/statements.tsv, sql/objects.tsv and story/brokerage.json. The SQL is written by hand,
 * so these tests make sure that it did not move away from them.
 */
import { describe, expect, it } from 'vitest';
import statementsTsv from '../../sql/statements.tsv?raw';
import objectsTsv from '../../sql/objects.tsv?raw';
import regenerate from '../../scripts/regenerate.sh?raw';
import { DEFAULT_STATEMENT_NAME } from '../data/types';
import { statementNamer } from '../ui/console';
import { SPECS_STATEMENT_LABELS } from '../ui/trace/specs';
import { STORY } from '../story';
import libSh from '../../scripts/lib.sh?raw';

const sqlFiles = import.meta.glob('../../sql/**/*.sql', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const sql = Object.fromEntries(Object.entries(sqlFiles).map(([k, v]) => [k.replace('../../sql/', ''), v]));
const file = (name: string) => {
  const text = sql[name];
  if (text === undefined) throw new Error(`no such SQL file: ${name}`);
  return text;
};

const rows = (tsv: string) =>
  tsv.split('\n').filter((l) => l.trim() && !l.startsWith('#')).map((l) => l.trim().split(/\s+/));
const statements = rows(statementsTsv).map(([label, group, runs, path]) => ({ label: label!, group: group!, runs: runs!, path: path! }));
const objects = rows(objectsTsv).map(([kind, name]) => ({ kind: kind!, name: name! }));

describe('sql/statements.tsv', () => {
  it('names each SQL file one time, and each file it names is there', () => {
    expect(statements.map((s) => s.path).sort()).toEqual(Object.keys(sql).sort());
  });

  it('gives each statement a different label', () => {
    expect(new Set(statements.map((s) => s.label)).size).toBe(statements.length);
  });

  it('keeps each file in the folder of its group', () => {
    for (const s of statements) expect(s.path.startsWith(`${s.group}/`), s.path).toBe(true);
  });

  it('uses only the groups and the run kinds that the scripts know', () => {
    for (const s of statements) {
      expect(['platform', 'prebuilt', 'labs'], s.label).toContain(s.group);
      expect(['once', 'continuous', 'table'], s.label).toContain(s.runs);
    }
  });

  it('marks a statement as continuous only when it is an INSERT from a table', () => {
    for (const s of statements) {
      const body = file(s.path).replace(/--.*$/gm, '').trim();
      if (s.runs === 'table') expect(body, s.label).toMatch(/^CREATE MATERIALIZED TABLE/);
      if (s.runs === 'continuous') expect(body, s.label).toMatch(/^INSERT INTO[\s\S]+\bFROM\b/);
    }
  });

  it('has a row for each statement that the rebuild submits', () => {
    const labels = new Set(statements.map((s) => s.label));
    const submitted = [...regenerate.matchAll(/^submit ([a-z0-9-]+)$/gm)].map((m) => m[1]!);
    expect(submitted.length).toBeGreaterThan(20);
    for (const l of submitted) expect(labels.has(l), l).toBe(true);
  });

  it('has a row for each statement that the screen links to', () => {
    const labels = new Set(statements.map((s) => s.label));
    for (const l of SPECS_STATEMENT_LABELS) expect(labels.has(l), l).toBe(true);
  });
});

describe('sql/objects.tsv', () => {
  const named = (kind: string) => objects.filter((o) => o.kind === kind).map((o) => o.name);
  const allSql = Object.entries(sql).filter(([k]) => !k.includes('generated/')).map(([, v]) => v).join('\n');

  it('lists each table that the SQL creates', () => {
    const tables = [...allSql.matchAll(/^CREATE TABLE (\w+)/gm)].map((m) => m[1]!);
    const materialized = [...allSql.matchAll(/^CREATE MATERIALIZED TABLE (\w+)/gm)].map((m) => m[1]!);
    expect(named('table').sort()).toEqual(tables.sort());
    expect(named('materialized-table').sort()).toEqual(materialized.sort());
  });

  it('lists each raw topic that a statement reads', () => {
    const read = new Set([...allSql.matchAll(/\bFROM (raw_\w+)/g)].map((m) => m[1]!));
    expect(named('raw-topic').sort()).toEqual([...read].sort());
  });

  it('puts a Lightning Table only over a table that the demo owns', () => {
    const owned = new Set([...named('table'), ...named('materialized-table')]);
    for (const t of named('lightning-table')) expect(owned.has(t), t).toBe(true);
  });

  it('deletes client_exposure after the table that reads it', () => {
    expect(named('materialized-table').at(-1)).toBe('client_exposure');
  });
});

describe('statement names', () => {
  it('uses one default pattern in the scripts and in the screen', () => {
    expect(libSh).toContain(`DEMO_STATEMENT_NAME='${DEFAULT_STATEMENT_NAME}'`);
  });

  it('puts the label into the pattern', () => {
    expect(statementNamer()('n-mq')).toBe('fsm-n-mq');
    expect(statementNamer('cm-{label}-232724')('n-mq')).toBe('cm-n-mq-232724');
  });
});

describe('story/brokerage.json', () => {
  const usd = (n: number) => `${n}.0`;

  it('names a followed client and a false block client that are in the book', () => {
    const ids = STORY.clients.map((c) => c.id);
    expect(ids).toContain(STORY.followedClient);
    expect(ids).toContain(STORY.falseBlockClient);
    expect(Object.keys(STORY.staleReportedUsd).sort()).toEqual([STORY.followedClient, STORY.falseBlockClient].sort());
  });

  it('agrees with the seeded limits', () => {
    const seed = file('platform/04-seed-client-limits.sql');
    const seeded = [...seed.matchAll(/\('(\d+)',\s*([\d.]+)\)/g)].map((m) => ({ id: m[1]!, limitUsd: Number(m[2]) }));
    expect(seeded.sort((a, b) => a.id.localeCompare(b.id))).toEqual(
      STORY.clients.map(({ id, limitUsd }) => ({ id, limitUsd })).sort((a, b) => a.id.localeCompare(b.id)),
    );
  });

  it('agrees with the seeded opening positions', () => {
    const seed = file('platform/05-seed-opening-positions.sql');
    for (const c of STORY.clients) {
      expect(seed, c.id).toMatch(new RegExp(`\\('${c.id}','OPEN',\\s*\\d+,\\s*${STORY.openingPrice},\\s*${usd(c.exposureUsd)},`));
    }
  });

  it('agrees with the verification client', () => {
    const v = STORY.verificationClient;
    expect(file('platform/07-seed-verification-client.sql')).toContain(`('${v.id}', ${usd(v.limitUsd)})`);
    expect(file('platform/08-seed-verification-balance.sql')).toContain(`${usd(v.exposureUsd)},`);
    expect(file('platform/35-warm-client-escalations.sql')).toContain(`('${v.id}',`);
  });

  it('keeps the verification client and the story clients out of the generated range', () => {
    const { firstId, limits } = STORY.generatedBook;
    for (const id of [STORY.verificationClient.id, ...STORY.clients.map((c) => c.id)]) {
      const n = Number(id);
      expect(n < firstId || n >= firstId + limits, id).toBe(true);
    }
  });

  it('agrees with the desk bound in each statement that applies it', () => {
    const bound = String(STORY.deskBoundLots);
    for (const s of statements.filter((s) => /normalize|guard|client-exposure/.test(s.path))) {
      const numbers = [...file(s.path).replace(/--.*$/gm, '').matchAll(/ABS\([^)]*\)+\s*(?:<=|>)\s*(\d+)/g)].map((m) => m[1]);
      for (const n of numbers) expect(n, s.path).toBe(bound);
    }
    expect(file('labs/18-guard-events.sql')).toContain(`> ${bound}`);
    expect(file('labs/20-materialize-client-exposure.sql')).toContain(`<= ${bound}`);
  });

  it('agrees with the escalation line in the crossing, the agent and its input', () => {
    const pct = STORY.escalatePct;
    const crossing = file('labs/33-materialize-exposure-crossings.sql');
    expect(crossing).toContain(`prev_limit_util_pct < ${pct}`);
    expect(crossing).toContain(`limit_util_pct >= ${pct}`);
    expect(file('labs/32-create-risk-agent.sql')).toContain(`cross ${pct}% of its limit`);
    expect(file('labs/36-run-risk-agent.sql')).toContain(`crossed ${pct}% of its limit`);
  });

  it('has a fill that takes the followed client over the line and not over its limit', () => {
    const c = STORY.clients.find((x) => x.id === STORY.followedClient)!;
    const before = (c.exposureUsd / c.limitUsd) * 100;
    const after = ((c.exposureUsd + STORY.fill.lots * STORY.fill.price) / c.limitUsd) * 100;
    expect(before).toBeLessThan(STORY.escalatePct);
    expect(after).toBeGreaterThanOrEqual(STORY.escalatePct);
    expect(after).toBeLessThan(100);
    expect(STORY.fill.lots).toBeLessThanOrEqual(STORY.deskBoundLots);
    expect(STORY.fatFinger.lots).toBeGreaterThan(STORY.deskBoundLots);
  });
});
