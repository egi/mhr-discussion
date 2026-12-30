#!/usr/bin/env node
// Validates the dispute records in presets/.
//
// Usage: node scripts/check-disputes.mjs [--root <dir>] [--self-test]
// Prints `CODE: file: detail` lines to stderr and exits 1 on any finding.
//
// A record is one JSON file named `<key>.json`. Settled records (RESOLVED, HEAD-JUDGE) carry a
// board, a recorded line and an expected verdict; open records carry competing readings with their
// sources and an explicit locator of the disputed step, and never a verdict. Status is never stored
// in a record: the allowed tier is read from the public board in discussions/00-README.md.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

import { cardTextHits } from './card-text-matcher.mjs';

const BOARD_NAME = '00-README.md';
const SETTLED_TIERS = ['RESOLVED', 'HEAD-JUDGE'];
const OPEN_TIERS = ['ESCALATE', 'ESCALATE-OPEN', 'USER-DECISION'];
const CARD_NO = /^[A-Z0-9]{2,6}-\d{3}$/;
const CHAT_REF = /\bL\d{3,}\b/;
const PHONE_LIKE = /\+\d{8,}|\b\d{9,}\b|\b\d{3,4}[ -]\d{3,4}[ -]\d{3,5}\b/;
const HANDLE = /(?:^|[\s(,;])@[A-Za-z0-9_]/;
const SEATS = ['p0', 'p1'];
const ZONES = ['FRONT', 'WING', 'BACK', 'BASE', 'HAND', 'DECK', 'TIMELINE', 'RETREAT', 'VOID'];

const cardNo = z.string().regex(CARD_NO);
const seat = z.enum(SEATS);

const placement = z
  .object({
    player: seat,
    zone: z.enum(ZONES),
    cardNo,
    slot: z.enum(['wing-0', 'wing-1']).optional(),
    faceDown: z.boolean().optional(),
    owner: seat.optional(),
    attachedTo: z.number().int().min(0).optional(),
  })
  .strict();

const board = z
  .object({
    turnNumber: z.number().int().min(1),
    phase: z.string().min(1),
    activePlayerId: seat,
    deckFill: z.number().int().min(0).optional(),
    placements: z.array(placement),
  })
  .strict();

const replayInput = z.looseObject({ kind: z.string().min(1) });

const common = {
  key: z.string().regex(/^\d{2}(?:-\d+)?$/),
  discussion: z.string().regex(/^\d{2}$/),
  item: z.number().int().min(1).optional(),
  tier: z.enum([...SETTLED_TIERS, ...OPEN_TIERS]),
  basis: z.array(z.enum(['rulebook', 'card-text', 'head-judge'])).min(1),
  ruleKeys: z.array(z.string().min(1)).min(1),
  cards: z.array(cardNo).min(1),
  board,
  text: z.unknown(),
};

const settledSchema = z
  .object({
    ...common,
    line: z.array(replayInput).min(1),
    expected: z.looseObject({ verdict: z.enum(['legal', 'illegal']), ruleKey: z.string().min(1) }),
  })
  .strict();

const openSchema = z
  .object({
    ...common,
    readings: z.array(
      z
        .object({ discussion: z.string().regex(/^\d{2}$/), rule: z.string().min(1), reading: z.enum(['A', 'B']).optional() })
        .strict(),
    ),
    switch: z.literal('10.3').nullable(),
    defaultReading: z.union([z.number().int().min(1), z.enum(['A', 'B'])]),
    disputedStep: z.unknown().optional(),
  })
  .strict();

/** Parse the board table rows into `{ number, file, status }`. */
export function parseBoard(text) {
  const rows = [];
  for (const line of text.split('\n')) {
    if (!/^\|\s*\d+\s*\|/.test(line)) continue;
    const cells = line.replace(/^\||\|\s*$/g, '').split('|').map((c) => c.trim());
    rows.push({ number: cells[0].padStart(2, '0'), file: cells[1], status: cells[2] });
  }
  return rows;
}

const firstToken = (s) => (s ?? '').trim().split(/\s+/)[0] ?? '';
const isText = (v) => typeof v === 'string' && v.trim().length > 0;
const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Every string inside a JSON value, with a path for messages. */
function* strings(value, path = '') {
  if (typeof value === 'string') yield [path, value];
  else if (Array.isArray(value)) for (const [i, v] of value.entries()) yield* strings(v, `${path}[${String(i)}]`);
  else if (isObject(value)) for (const [k, v] of Object.entries(value)) yield* strings(v, path === '' ? k : `${path}.${k}`);
}

/** True when the key `absent` appears anywhere in the value. */
function hasAbsent(value) {
  if (Array.isArray(value)) return value.some(hasAbsent);
  if (!isObject(value)) return false;
  return Object.entries(value).some(([k, v]) => k === 'absent' || hasAbsent(v));
}

/**
 * Check a set of records.
 * @param {{ records: Record<string, unknown>, discussions: Record<string,string>, snapshot: Set<string>|string[] }} input
 *   `records` maps file name to the parsed JSON value (or to a raw string, which is parsed here);
 *   `discussions` maps file name to text and includes the board file 00-README.md.
 * @returns {{code:string,file:string,detail:string}[]}
 */
export function checkDisputes({ records, discussions, snapshot }) {
  const keys = snapshot instanceof Set ? snapshot : new Set(snapshot);
  const out = [];
  const add = (code, file, detail) => out.push({ code, file, detail });
  const boardRows = parseBoard(discussions[BOARD_NAME] ?? '');
  const discussionFile = (n) => Object.keys(discussions).find((name) => name !== BOARD_NAME && name.startsWith(`${n}-`));

  for (const [file, raw] of Object.entries(records)) {
    let r = raw;
    if (typeof raw === 'string') {
      try {
        r = JSON.parse(raw);
      } catch {
        add('DISPUTE_SCHEMA', file, 'not valid JSON');
        continue;
      }
    }
    if (!isObject(r)) {
      add('DISPUTE_SCHEMA', file, 'a record must be a JSON object');
      continue;
    }

    // Privacy: every string anywhere in the record.
    for (const [path, s] of strings(r)) {
      if (CHAT_REF.test(s)) add('DISPUTE_FREE_TEXT', file, `${path}: chat line reference`);
      if (PHONE_LIKE.test(s)) add('DISPUTE_FREE_TEXT', file, `${path}: phone-like number`);
      if (HANDLE.test(s)) add('DISPUTE_FREE_TEXT', file, `${path}: @handle`);
    }
    // Card text: every sentence of the text block.
    for (const [path, s] of strings(r.text, 'text')) {
      for (const hit of cardTextHits(s)) add('DISPUTE_CARD_TEXT', file, `${path}: ${hit}`);
    }

    const settled = SETTLED_TIERS.includes(r.tier);
    const open = OPEN_TIERS.includes(r.tier);

    // The two kinds differ in required fields, so look at those before the schema.
    let body = r;
    if (settled) {
      if (!('expected' in r) || !('line' in r)) {
        add('DISPUTE_SETTLED_NO_EXPECTED', file, 'a settled record needs both `line` and `expected`');
        continue;
      }
    } else if (open) {
      if ('expected' in r || 'line' in r) {
        add('DISPUTE_OPEN_HAS_EXPECTED', file, 'an open record carries neither `expected` nor `line`');
        const { expected: _e, line: _l, ...rest } = r;
        body = rest;
      }
    }

    const parsed = (settled ? settledSchema : open ? openSchema : null)?.safeParse(body);
    if (parsed === undefined || parsed === null) {
      add('DISPUTE_SCHEMA', file, `tier ${JSON.stringify(r.tier)} is not one of ${[...SETTLED_TIERS, ...OPEN_TIERS].join(', ')}`);
      continue;
    }
    if (!parsed.success) {
      for (const issue of parsed.error.issues) add('DISPUTE_SCHEMA', file, `${issue.path.join('.') || '(record)'}: ${issue.message}`);
      continue;
    }
    const rec = parsed.data;

    // Identity.
    const expectedKey = rec.item === undefined ? rec.discussion : `${rec.discussion}-${String(rec.item)}`;
    if (rec.key !== expectedKey) add('DISPUTE_KEY', file, `key ${rec.key} does not match discussion/item (${expectedKey})`);
    if (file !== `${rec.key}.json`) add('DISPUTE_KEY', file, `file name must be ${rec.key}.json`);

    // The discussion exists, and its board mark decides the tier.
    const dFile = discussionFile(rec.discussion);
    if (dFile === undefined) {
      add('DISPUTE_NO_DISCUSSION', file, `no discussion file for ${rec.discussion}`);
    } else {
      const row = boardRows.find((b) => b.number === rec.discussion);
      const mark = firstToken(row?.status);
      const statusLine = (discussions[dFile] ?? '').split('\n')[2] ?? '';
      if (settled) {
        if (mark !== rec.tier) add('DISPUTE_TIER_MISMATCH', file, `tier ${rec.tier} but the board says ${mark || 'nothing'}`);
      } else if (rec.tier === 'USER-DECISION') {
        if (!/user[ -]decision/i.test(statusLine)) {
          add('DISPUTE_TIER_MISMATCH', file, 'USER-DECISION needs a discussion Status line that states a user decision');
        }
      } else if (mark !== rec.tier) {
        add('DISPUTE_TIER_MISMATCH', file, `tier ${rec.tier} but the board says ${mark || 'nothing'}`);
      }
    }

    // Rules and cards.
    for (const k of rec.ruleKeys) if (!keys.has(k)) add('DISPUTE_UNKNOWN_RULE', file, `rule key ${k} is not in the snapshot`);
    if (rec.ruleKeys.length > 0 && settled && rec.expected.ruleKey !== rec.ruleKeys[0]) {
      add('DISPUTE_SCHEMA', file, 'the first of ruleKeys must equal expected.ruleKey');
    }
    const cards = new Set(rec.cards);
    for (const p of rec.board.placements) {
      if (!cards.has(p.cardNo)) add('DISPUTE_SCHEMA', file, `board card ${p.cardNo} is not listed in cards`);
    }

    // Text, both languages.
    const text = isObject(r.text) ? r.text : {};
    const textFields = settled ? ['title', 'question', 'situation', 'answer', 'verdict'] : ['title', 'question', 'situation'];
    for (const lang of ['en', 'id']) {
      const t = text[lang];
      if (!isObject(t)) {
        add('DISPUTE_TEXT_MISSING', file, `text.${lang} is missing`);
        continue;
      }
      for (const f of textFields) if (!isText(t[f])) add('DISPUTE_TEXT_MISSING', file, `text.${lang}.${f} is missing or empty`);
      if (settled) {
        if (!Array.isArray(t.steps) || !t.steps.every(isText)) add('DISPUTE_TEXT_MISSING', file, `text.${lang}.steps must be non-empty strings`);
        else if (t.steps.length !== rec.line.length) {
          add('DISPUTE_TEXT_COUNT', file, `text.${lang}.steps has ${String(t.steps.length)}, line has ${String(rec.line.length)} inputs`);
        }
      } else if (rec.switch === null) {
        if (!Array.isArray(t.readings) || !t.readings.every(isText)) add('DISPUTE_TEXT_MISSING', file, `text.${lang}.readings must be non-empty strings`);
        else if (t.readings.length !== rec.readings.length) {
          add('DISPUTE_TEXT_COUNT', file, `text.${lang}.readings has ${String(t.readings.length)}, readings has ${String(rec.readings.length)} sources`);
        }
      } else if ('readings' in t) {
        add('DISPUTE_TEXT_COUNT', file, `text.${lang}.readings is not allowed on the switch record`);
      }
    }

    if (settled) checkExpected(rec, cards, keys, add, file);
    else checkOpen(rec, r, keys, discussionFile, add, file);
  }
  return out;
}

function checkExpected(rec, cards, keys, add, file) {
  const { expected } = rec;
  if (!keys.has(expected.ruleKey)) add('DISPUTE_UNKNOWN_RULE', file, `expected.ruleKey ${expected.ruleKey} is not in the snapshot`);
  if (hasAbsent(expected)) add('DISPUTE_RESULT_BAD', file, 'there is no `absent` field; use a `fired` check with times 0');
  const result = expected.result;
  if (expected.verdict === 'illegal') {
    if (result !== undefined) add('DISPUTE_RESULT_BAD', file, 'an illegal record carries no result');
    return;
  }
  if (!Array.isArray(result) || result.length === 0) {
    add('DISPUTE_RESULT_MISSING', file, 'a legal record needs a non-empty expected.result');
    return;
  }
  const inCards = (n) => typeof n === 'string' && cards.has(n);
  result.forEach((c, i) => {
    const at = `expected.result[${String(i)}]`;
    if (!isObject(c)) return add('DISPUTE_RESULT_BAD', file, `${at}: not an object`);
    if (c.check === 'card') {
      const ok =
        inCards(c.cardNo) && SEATS.includes(c.seat) && ZONES.includes(c.zone) && typeof c.faceDown === 'boolean' &&
        (c.owner === undefined || SEATS.includes(c.owner));
      if (!ok) add('DISPUTE_RESULT_BAD', file, `${at}: a card check needs cardNo (in cards), seat, zone and faceDown`);
    } else if (c.check === 'fired') {
      if (!inCards(c.cardNo) || !Number.isInteger(c.times) || c.times < 0) {
        add('DISPUTE_RESULT_BAD', file, `${at}: a fired check needs cardNo (in cards) and times`);
      }
    } else if (c.check === 'attack-target') {
      if (!inCards(c.attacker) || !inCards(c.target)) {
        add('DISPUTE_RESULT_BAD', file, `${at}: an attack-target check needs attacker and target (in cards)`);
      }
    } else if (c.check === 'order') {
      if (!inCards(c.first) || !inCards(c.then) || c.first === c.then) {
        add('DISPUTE_RESULT_BAD', file, `${at}: an order check needs two different cards (in cards): first and then`);
      }
    } else {
      add('DISPUTE_RESULT_BAD', file, `${at}: unknown check kind ${JSON.stringify(c.check)}`);
    }
  });
}

function checkOpen(rec, raw, keys, discussionFile, add, file) {
  // Every reading source names a public discussion and a rule key in the snapshot.
  rec.readings.forEach((src, i) => {
    if (discussionFile(src.discussion) === undefined) add('DISPUTE_NO_DISCUSSION', file, `readings[${String(i)}]: no discussion file for ${src.discussion}`);
    if (!keys.has(src.rule)) add('DISPUTE_UNKNOWN_RULE', file, `readings[${String(i)}]: rule key ${src.rule} is not in the snapshot`);
  });
  if (rec.readings.length < 2) add('DISPUTE_SWITCH_READINGS', file, 'an open record needs at least two readings');

  if (rec.switch === '10.3') {
    const ok =
      rec.readings.length === 2 &&
      rec.readings[0].reading === 'A' &&
      rec.readings[1].reading === 'B' &&
      rec.readings.every((s) => s.discussion === '10');
    if (!ok) add('DISPUTE_SWITCH_READINGS', file, 'the switch record needs exactly two readings, A then B, each from discussion 10');
    if (rec.defaultReading !== 'A' && rec.defaultReading !== 'B') {
      add('DISPUTE_SWITCH_READINGS', file, 'the switch record defaultReading is "A" or "B"');
    }
  } else {
    if (rec.readings.some((s) => s.reading !== undefined)) add('DISPUTE_SWITCH_READINGS', file, 'only the switch record carries `reading`');
    if (typeof rec.defaultReading !== 'number' || rec.defaultReading > rec.readings.length) {
      add('DISPUTE_SWITCH_READINGS', file, 'defaultReading is a 1-based index into readings');
    }
  }

  // The locator of the disputed log row.
  const step = raw.disputedStep;
  if (step === undefined) return add('DISPUTE_NO_LOCATOR', file, 'an open record needs `disputedStep`');
  if (!isObject(step) || typeof step.kind !== 'string') return add('DISPUTE_BAD_LOCATOR', file, 'disputedStep needs a `kind`');
  if (step.kind === 'open-item') {
    if (rec.switch !== '10.3' || step.ruling !== '10.3') add('DISPUTE_BAD_LOCATOR', file, 'open-item is valid only on the 10.3 switch record, with ruling "10.3"');
  } else if (step.kind === 'line') {
    const ok = Array.isArray(step.inputs) && step.inputs.length > 0 && step.inputs.every((i) => isObject(i) && typeof i.kind === 'string');
    if (!ok) add('DISPUTE_BAD_LOCATOR', file, 'a line locator needs a non-empty `inputs` array of replay inputs');
  } else if (step.kind !== 'none') {
    add('DISPUTE_BAD_LOCATOR', file, `unknown locator kind ${JSON.stringify(step.kind)}`);
  }
}

/** Load a root's records, discussions and rule-key snapshot and check them. */
export function checkDisputesDir({ dir, discussionsDir, snapshot }) {
  const records = {};
  if (existsSync(dir)) {
    for (const name of readdirSync(dir)) if (name.endsWith('.json')) records[name] = readFileSync(join(dir, name), 'utf8');
  }
  const discussions = {};
  for (const name of readdirSync(discussionsDir)) if (name.endsWith('.md')) discussions[name] = readFileSync(join(discussionsDir, name), 'utf8');
  return { findings: checkDisputes({ records, discussions, snapshot }), count: Object.keys(records).length };
}

// ---------------------------------------------------------------------------------------------
// Fixtures, shared by the self-test and the unit tests.

const CLEAN_DISCUSSION = (mark, extra = '') =>
  ['# 01 - Title', '', `**Status: ${mark}${extra}**`, '', '> Source note: private.', ''].join('\n');

/** Clean in-memory inputs: one settled (legal), one illegal, one open and one switch record. */
export function cleanFixture() {
  const t = (extra) => ({ title: 'T', question: 'Q', situation: 'S', ...extra });
  const settledText = { answer: 'A', verdict: 'V', steps: ['One'] };
  const boardData = {
    turnNumber: 3,
    phase: 'action',
    activePlayerId: 'p0',
    placements: [{ player: 'p0', zone: 'HAND', cardNo: 'BP01-001' }],
  };
  const common = { basis: ['rulebook'], cards: ['BP01-001'], board: boardData };
  const line = [{ kind: 'act', action: { kind: 'declare-phase-end' }, hintShown: false }];
  const records = {
    '01.json': {
      key: '01', discussion: '01', tier: 'RESOLVED', ...common, ruleKeys: ['303.2.a.4'],
      text: { en: t(settledText), id: t(settledText) }, line,
      expected: { verdict: 'illegal', ruleKey: '303.2.a.4' },
    },
    '03.json': {
      key: '03', discussion: '03', tier: 'HEAD-JUDGE', ...common, ruleKeys: ['301.18.h'],
      text: { en: t(settledText), id: t(settledText) }, line,
      expected: { verdict: 'legal', ruleKey: '301.18.h', result: [{ check: 'fired', cardNo: 'BP01-001', times: 1 }] },
    },
    '13-2.json': {
      key: '13-2', discussion: '13', item: 2, tier: 'ESCALATE-OPEN', ...common, ruleKeys: ['303.2.a.4'],
      text: { en: t({ readings: ['R1', 'R2'] }), id: t({ readings: ['R1', 'R2'] }) },
      readings: [{ discussion: '13', rule: '303.2.a.4' }, { discussion: '13', rule: '303.2.a.4' }],
      switch: null, defaultReading: 1, disputedStep: { kind: 'line', inputs: line },
    },
    '10-3.json': {
      key: '10-3', discussion: '10', item: 3, tier: 'USER-DECISION', ...common, ruleKeys: ['303.2.a.4'],
      text: { en: t({}), id: t({}) },
      readings: [{ reading: 'A', discussion: '10', rule: '303.2.a.4' }, { reading: 'B', discussion: '10', rule: '303.2.a.4' }],
      switch: '10.3', defaultReading: 'B', disputedStep: { kind: 'open-item', ruling: '10.3' },
    },
  };
  const board = [
    '| # | File | Status | One-line |', '|---|---|---|---|',
    '| 1 | 01-x.md | RESOLVED (rulebook) | x |',
    '| 3 | 03-x.md | HEAD-JUDGE (principle) | x |',
    '| 10 | 10-x.md | ESCALATE-OPEN (item 3 closed by user decision) | x |',
    '| 13 | 13-x.md | ESCALATE-OPEN (3 items) | x |',
  ].join('\n');
  const discussions = {
    [BOARD_NAME]: board,
    '01-x.md': CLEAN_DISCUSSION('RESOLVED'),
    '03-x.md': CLEAN_DISCUSSION('HEAD-JUDGE'),
    '10-x.md': CLEAN_DISCUSSION('ESCALATE-OPEN', ' (item 3 closed by user decision)'),
    '13-x.md': CLEAN_DISCUSSION('ESCALATE-OPEN'),
  };
  return { records, discussions, snapshot: new Set(['303.2.a.4', '301.18.h']) };
}

/** A deep copy of the clean fixture with `mutate` applied to it. */
export function mutated(mutate) {
  const fx = structuredClone({ ...cleanFixture(), snapshot: [...cleanFixture().snapshot] });
  fx.snapshot = new Set(fx.snapshot);
  mutate(fx);
  return fx;
}

/** [label, fixture, expected code or null] */
export function selfTestCases() {
  const rec = (name, fn) => mutated((fx) => fn(fx.records[name], fx));
  return [
    ['clean', mutated(() => {}), null],
    ['DISPUTE_TIER_MISMATCH', rec('01.json', (r) => { r.tier = 'HEAD-JUDGE'; }), 'DISPUTE_TIER_MISMATCH'],
    ['DISPUTE_OPEN_HAS_EXPECTED', rec('13-2.json', (r) => { r.expected = { verdict: 'legal', ruleKey: '303.2.a.4' }; }), 'DISPUTE_OPEN_HAS_EXPECTED'],
    ['DISPUTE_SETTLED_NO_EXPECTED', rec('01.json', (r) => { delete r.expected; }), 'DISPUTE_SETTLED_NO_EXPECTED'],
    ['DISPUTE_NO_DISCUSSION', mutated((fx) => { delete fx.discussions['13-x.md']; }), 'DISPUTE_NO_DISCUSSION'],
    ['DISPUTE_UNKNOWN_RULE', rec('01.json', (r) => { r.ruleKeys = ['999.9.z']; r.expected.ruleKey = '999.9.z'; }), 'DISPUTE_UNKNOWN_RULE'],
    ['DISPUTE_FREE_TEXT', rec('01.json', (r) => { r.text.en.situation = 'see L1234 for it'; }), 'DISPUTE_FREE_TEXT'],
    ['DISPUTE_TEXT_MISSING', rec('01.json', (r) => { delete r.text.id; }), 'DISPUTE_TEXT_MISSING'],
    ['DISPUTE_TEXT_COUNT', rec('01.json', (r) => { r.text.en.steps = ['One', 'Two']; }), 'DISPUTE_TEXT_COUNT'],
    ['DISPUTE_CARD_TEXT', rec('01.json', (r) => { r.text.en.answer = 'TRIG【FIELD】: When this card enters the field'; }), 'DISPUTE_CARD_TEXT'],
    ['DISPUTE_RESULT_MISSING', rec('03.json', (r) => { delete r.expected.result; }), 'DISPUTE_RESULT_MISSING'],
    ['DISPUTE_RESULT_BAD', rec('01.json', (r) => { r.expected.result = [{ check: 'fired', cardNo: 'BP01-001', times: 1 }]; }), 'DISPUTE_RESULT_BAD'],
    ['DISPUTE_RESULT_BAD (order card outside cards)', rec('03.json', (r) => { r.expected.result = [{ check: 'order', first: 'BP01-001', then: 'BP01-099' }]; }), 'DISPUTE_RESULT_BAD'],
    ['DISPUTE_SWITCH_READINGS', rec('10-3.json', (r) => { r.readings[1].reading = 'A'; }), 'DISPUTE_SWITCH_READINGS'],
    ['DISPUTE_NO_LOCATOR', rec('13-2.json', (r) => { delete r.disputedStep; }), 'DISPUTE_NO_LOCATOR'],
    ['DISPUTE_BAD_LOCATOR', rec('13-2.json', (r) => { r.disputedStep = { kind: 'open-item', ruling: '10.3' }; }), 'DISPUTE_BAD_LOCATOR'],
  ];
}

function selfTest() {
  const failed = [];
  for (const [label, fx, want] of selfTestCases()) {
    const codes = checkDisputes(fx).map((v) => v.code);
    if (want === null ? codes.length !== 0 : !codes.includes(want)) failed.push([label, codes]);
  }
  if (failed.length > 0) {
    console.error('DISPUTES_SELF_TEST_FAILED');
    for (const [label, codes] of failed) console.error(`  ${label}: got [${codes.join(', ')}]`);
    process.exit(1);
  }
  console.log('disputes self-test ok');
}

function main() {
  const argv = process.argv.slice(2);
  if (argv.includes('--self-test')) {
    selfTest();
    return;
  }
  const i = argv.indexOf('--root');
  const root = i >= 0 ? resolve(argv[i + 1]) : join(dirname(fileURLToPath(import.meta.url)), '..');
  const snapshotFile = JSON.parse(readFileSync(join(root, 'rules', 'rule-key-snapshot.json'), 'utf8'));
  const snapshot = new Set(snapshotFile.map((e) => e.ruleKey));
  const { findings, count } = checkDisputesDir({ dir: join(root, 'presets'), discussionsDir: join(root, 'discussions'), snapshot });
  if (findings.length > 0) {
    for (const v of findings) console.error(`${v.code}: ${v.file}: ${v.detail}`);
    process.exit(1);
  }
  console.log(`disputes ok: ${String(count)} records`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
