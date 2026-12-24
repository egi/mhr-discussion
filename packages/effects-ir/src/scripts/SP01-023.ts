/**
 * SP01-023 「Spider-Archenemy」Venom, a Lv3 character that prunes a Human ally to take its Power.
 *
 * Printed text (official card):
 *
 *   BLOCK
 *   TRIG【FIELD】:When you attach this card to a character with 【Knull】 in its name on the field,
 *   you retreat that character.
 *   COUNTER·ACTI【BATTLE/ONCE PER TURN】:You prune 1 of your characters with Lv3 or below and
 *   【Human】 in their features on BATTLE. If you do, this card gets Power+X this turn. X is the
 *   Power value of the character pruned by this effect.
 *
 * Two clauses in printed order (a multi-clause script, read through `scriptClauses`):
 *
 *   0  TRIG FIELD           (this-card-attached, FIELD)
 *   1  COUNTER·ACTI BATTLE  (activate-counter, BATTLE), once per turn
 *
 * Clause 0. Mandatory (304.1.b). If the character this card is attached to, on the BATTLE or in the
 * BASE, has Knull in its name (201.7.b: a name is all the text in it), that character is retreated,
 * and everything attached to it, this card included, follows it (301.25.c). Under another character
 * nothing happens.
 *
 * BLOCK is a printed keyword with nothing to script. A [BLOCK] retarget changes the Attack Target in
 * place and opens no fresh Counter Step (engine reading block-retarget-refire, ESCALATE-OPEN). A
 * re-selection after the original target becomes invalid during the Counter Step returns to the
 * Select Target Step (303.2.a.4.3.2.2; FAQ F-17). Whether a fresh Counter Step then offers BLOCK
 * again to holders within R is inference (discussion 13 item 3, ESCALATE-OPEN).
 *
 * Clause 1. The Human of Lv3 or below on BATTLE is chosen and pruned as pick A (`scaleFrom` keeps
 * reading it after it has left the board); only if the prune was done does this card get Power+X
 * with X the pruned Power. A missing Human leaves the card unchanged and nothing throws (304.1.d,
 * discussions 09 and 10; discussion 10 is ESCALATE-OPEN and the "If you do" reading is the engine
 * default, tier: user decision below a head-judge ruling). X is the effective Power the pick had
 * when it was chosen (registered engine reading `effective-power-lv-basis`, UNRULED).
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import {
  bind,
  characters,
  conditional,
  effect,
  hostOfSource,
  hostOfSourceMatches,
  ifDone,
  prune,
  retreat,
  scaleFrom,
  select,
  sequence,
  source,
  step,
  trigger,
} from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('SP01-023');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('201.10.f.3'), reviewedHash: 'a05bc11524e4' }, // COUNTER-Activated Effect
    { key: asRuleKey('304.1.b'), reviewedHash: '8c3ab46e7230' }, // mandatory trigger
    { key: asRuleKey('201.7.b'), reviewedHash: '80e9cf329e21' }, // a name is all the text in it
    { key: asRuleKey('301.25.c'), reviewedHash: 'f689fb13c049' }, // an attached card follows its host
    { key: asRuleKey('304.2.a'), reviewedHash: '27e81bd820cf' }, // activated effect resolves immediately
    { key: asRuleKey('301.17.a'), reviewedHash: '3200ad9250ee' }, // prune places the card into VOID
    { key: asRuleKey('305.2.a'), reviewedHash: 'b350a4f6db4e' }, // BLOCK
    { key: asRuleKey('304.1.d'), reviewedHash: '7986869359ce' }, // resolve to greatest extent
  ],
  rulings: [
    { discussion: '09', rule: asRuleKey('304.1.d') },
    { discussion: '10', rule: asRuleKey('304.1.d') },
  ],
});

/** The two clauses' IR, in printed order. */
export function script(): readonly [EffectIR, EffectIR] {
  return [
    effect(
      CARD_NO,
      conditional(hostOfSourceMatches(characters({ nameIncludes: 'Knull' })), retreat(hostOfSource())),
      trigger('this-card-attached', 'FIELD'),
    ),
    effect(
      CARD_NO,
      sequence(
        step(prune(bind(select('self', 'BATTLE', characters({ lvMax: 3, feature: 'Human' })), 'A'))),
        ifDone(scaleFrom(source(), 'power', 1, 'A', 'power')),
      ),
      trigger('activate-counter', 'BATTLE'),
      { oncePerTurn: true },
    ),
  ];
}
