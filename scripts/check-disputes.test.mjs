import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { checkDisputes, cleanFixture, mutated } from './check-disputes.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const SCRIPT = join(here, 'check-disputes.mjs');

const codes = (fx) => checkDisputes(fx).map((v) => v.code);
const withRecord = (name, fn) => mutated((fx) => fn(fx.records[name], fx));

describe('check-disputes', () => {
  it('passes valid settled, open and switch records', () => {
    expect(checkDisputes(cleanFixture())).toEqual([]);
  });

  it('a switch record needs no reading texts', () => {
    const fx = cleanFixture();
    expect(fx.records['10-3.json'].text.en.readings).toBeUndefined();
    expect(codes(fx)).toEqual([]);
  });

  it('DISPUTE_TIER_MISMATCH: a settled tier that differs from the board mark', () => {
    expect(codes(withRecord('01.json', (r) => { r.tier = 'HEAD-JUDGE'; }))).toContain('DISPUTE_TIER_MISMATCH');
  });

  it('DISPUTE_TIER_MISMATCH: an open tier that differs from the board mark', () => {
    expect(codes(withRecord('13-2.json', (r) => { r.tier = 'ESCALATE'; }))).toContain('DISPUTE_TIER_MISMATCH');
  });

  it('DISPUTE_OPEN_HAS_EXPECTED: an open record with expected or line', () => {
    expect(codes(withRecord('13-2.json', (r) => { r.expected = { verdict: 'legal', ruleKey: '303.2.a.4' }; }))).toContain('DISPUTE_OPEN_HAS_EXPECTED');
    expect(codes(withRecord('13-2.json', (r) => { r.line = []; }))).toContain('DISPUTE_OPEN_HAS_EXPECTED');
  });

  it('DISPUTE_SETTLED_NO_EXPECTED: a settled record without expected or line', () => {
    expect(codes(withRecord('01.json', (r) => { delete r.expected; }))).toContain('DISPUTE_SETTLED_NO_EXPECTED');
    expect(codes(withRecord('01.json', (r) => { delete r.line; }))).toContain('DISPUTE_SETTLED_NO_EXPECTED');
  });

  it('DISPUTE_NO_DISCUSSION: a discussion with no file', () => {
    expect(codes(mutated((fx) => { delete fx.discussions['13-x.md']; }))).toContain('DISPUTE_NO_DISCUSSION');
  });

  it('DISPUTE_NO_DISCUSSION: a reading source from a discussion with no file', () => {
    expect(codes(withRecord('13-2.json', (r) => { r.readings[1].discussion = '99'; }))).toContain('DISPUTE_NO_DISCUSSION');
  });

  it('DISPUTE_UNKNOWN_RULE: rule keys outside the snapshot, in every place a key appears', () => {
    expect(codes(withRecord('01.json', (r) => { r.ruleKeys = ['999.9.z']; r.expected.ruleKey = '999.9.z'; }))).toContain('DISPUTE_UNKNOWN_RULE');
    expect(codes(withRecord('13-2.json', (r) => { r.readings[0].rule = '999.9.z'; }))).toContain('DISPUTE_UNKNOWN_RULE');
  });

  it('DISPUTE_FREE_TEXT: chat reference, phone-like number and handle; long ordinary prose passes', () => {
    // Invented numbers, joined at run time so this file never trips the gitleaks phone rule.
    const plus = ['+62', '812', '34567890'].join('');
    const bare = ['62', '812', '3456789'].join('');
    for (const bad of ['see L1234 here', `call ${plus}`, 'ask @someone about it', `digits ${bare}`]) {
      expect(codes(withRecord('01.json', (r) => { r.text.en.situation = bad; })), bad).toContain('DISPUTE_FREE_TEXT');
    }
    const long = 'A long ordinary sentence about the board. '.repeat(30);
    expect(codes(withRecord('01.json', (r) => { r.text.en.situation = long; }))).toEqual([]);
  });

  it('USER-DECISION passes only when the discussion Status line states a user decision', () => {
    expect(codes(cleanFixture())).toEqual([]);
    const fx = mutated((m) => { m.discussions['10-x.md'] = m.discussions['10-x.md'].replace(' (item 3 closed by user decision)', ''); });
    expect(codes(fx)).toContain('DISPUTE_TIER_MISMATCH');
  });

  it('DISPUTE_TEXT_MISSING: a missing language or a missing field', () => {
    expect(codes(withRecord('01.json', (r) => { delete r.text.id; }))).toContain('DISPUTE_TEXT_MISSING');
    expect(codes(withRecord('01.json', (r) => { delete r.text.en; }))).toContain('DISPUTE_TEXT_MISSING');
    expect(codes(withRecord('01.json', (r) => { delete r.text.id.answer; }))).toContain('DISPUTE_TEXT_MISSING');
    expect(codes(withRecord('13-2.json', (r) => { r.text.en.title = ' '; }))).toContain('DISPUTE_TEXT_MISSING');
  });

  it('DISPUTE_TEXT_COUNT: steps against line, reading texts against reading sources', () => {
    expect(codes(withRecord('01.json', (r) => { r.text.en.steps = ['One', 'Two']; }))).toContain('DISPUTE_TEXT_COUNT');
    expect(codes(withRecord('13-2.json', (r) => { r.text.id.readings = ['Only one']; }))).toContain('DISPUTE_TEXT_COUNT');
  });

  it('DISPUTE_CARD_TEXT: a sentence a card-text gate would flag', () => {
    for (const bad of ['TRIG【FIELD】: When this card enters', 'ACTI【HAND】:You discard this card', 'text.en.json holds it']) {
      expect(codes(withRecord('01.json', (r) => { r.text.en.answer = bad; })), bad).toContain('DISPUTE_CARD_TEXT');
    }
  });

  it('DISPUTE_RESULT_MISSING: a legal record with no or an empty result', () => {
    expect(codes(withRecord('03.json', (r) => { delete r.expected.result; }))).toContain('DISPUTE_RESULT_MISSING');
    expect(codes(withRecord('03.json', (r) => { r.expected.result = []; }))).toContain('DISPUTE_RESULT_MISSING');
  });

  it('DISPUTE_RESULT_BAD: result on an illegal record, unknown kind, missing field, foreign card, absent', () => {
    const bad = (fn) => codes(withRecord('03.json', fn));
    expect(codes(withRecord('01.json', (r) => { r.expected.result = [{ check: 'fired', cardNo: 'BP01-001', times: 1 }]; }))).toContain('DISPUTE_RESULT_BAD');
    expect(bad((r) => { r.expected.result = [{ check: 'moved', cardNo: 'BP01-001' }]; })).toContain('DISPUTE_RESULT_BAD');
    expect(bad((r) => { r.expected.result = [{ check: 'fired', cardNo: 'BP01-001' }]; })).toContain('DISPUTE_RESULT_BAD');
    expect(bad((r) => { r.expected.result = [{ check: 'fired', cardNo: 'BP01-099', times: 1 }]; })).toContain('DISPUTE_RESULT_BAD');
    expect(bad((r) => { r.expected.absent = ['BP01-001']; })).toContain('DISPUTE_RESULT_BAD');
  });

  it('an order check: accepted with two different cards in cards, refused otherwise', () => {
    const order = (first, then, cards = ['BP01-001', 'EB01-006']) =>
      codes(withRecord('03.json', (r) => { r.cards = cards; r.expected.result = [{ check: 'order', first, then }]; }));
    expect(order('BP01-001', 'EB01-006')).toEqual([]);
    expect(order('BP01-001', 'BP01-099')).toContain('DISPUTE_RESULT_BAD');
    expect(order('BP01-099', 'EB01-006')).toContain('DISPUTE_RESULT_BAD');
    expect(order('BP01-001', 'BP01-001')).toContain('DISPUTE_RESULT_BAD');
    expect(order('BP01-001', 5)).toContain('DISPUTE_RESULT_BAD');
    expect(order('BP01-001', undefined)).toContain('DISPUTE_RESULT_BAD');
  });

  it('DISPUTE_SWITCH_READINGS: the switch record needs exactly A and B from discussion 10', () => {
    expect(codes(withRecord('10-3.json', (r) => { r.readings[1].reading = 'A'; }))).toContain('DISPUTE_SWITCH_READINGS');
    expect(codes(withRecord('10-3.json', (r) => { r.readings.pop(); }))).toContain('DISPUTE_SWITCH_READINGS');
    expect(codes(withRecord('10-3.json', (r) => { r.readings[0].discussion = '13'; }))).toContain('DISPUTE_SWITCH_READINGS');
  });

  it('a non-switch record needs two readings and no reading field', () => {
    expect(codes(withRecord('13-2.json', (r) => { r.readings.pop(); r.text.en.readings.pop(); r.text.id.readings.pop(); }))).toContain('DISPUTE_SWITCH_READINGS');
    expect(codes(withRecord('13-2.json', (r) => { r.readings[0].reading = 'A'; }))).toContain('DISPUTE_SWITCH_READINGS');
  });

  it('DISPUTE_NO_LOCATOR and DISPUTE_BAD_LOCATOR', () => {
    expect(codes(withRecord('13-2.json', (r) => { delete r.disputedStep; }))).toContain('DISPUTE_NO_LOCATOR');
    expect(codes(withRecord('13-2.json', (r) => { r.disputedStep = { kind: 'open-item', ruling: '10.3' }; }))).toContain('DISPUTE_BAD_LOCATOR');
    expect(codes(withRecord('13-2.json', (r) => { r.disputedStep = { kind: 'line', inputs: [] }; }))).toContain('DISPUTE_BAD_LOCATOR');
    expect(codes(withRecord('13-2.json', (r) => { r.disputedStep = { kind: 'none' }; }))).toEqual([]);
  });

  it('a stored status or any unknown field is a schema error', () => {
    expect(codes(withRecord('01.json', (r) => { r.status = 'RESOLVED'; }))).toContain('DISPUTE_SCHEMA');
  });

  it('the file name must equal the key', () => {
    const fx = mutated((m) => { m.records['02.json'] = m.records['01.json']; delete m.records['01.json']; });
    expect(codes(fx)).toContain('DISPUTE_KEY');
  });

  it('--self-test and the real directory run clean from the command line', () => {
    for (const args of [['--self-test'], []]) {
      const r = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });
      expect(r.status, r.stderr).toBe(0);
    }
  });
});
