/**
 * SP01-034, an attachment that clears the other attached cards of its host and can pay a Web
 * character from the RETREAT for Power.
 *
 * Printed text (official card):
 *
 *   TRIG【FIELD】:When you attach this card to a character on the field, you retreat all the
 *   attached cards of that character except this card.
 *   COUNTER·ACTI【FIELD/ONCE PER TURN】:You prune 1 of your characters with 【Web】 in their
 *   features in RETREAT. If you do, the character this card is attached to gets Power+1000 this
 *   turn.
 *
 * A script carries one trigger, so the two printed clauses are two scripts, in printed order.
 *
 * Clause 0, TRIG【FIELD】: when this card has been attached, every other card attached to the host
 * is retreated; this card stays. A host with no other attached card is not an error (304.1.d).
 *
 * Clause 1, COUNTER·ACTI【FIELD/ONCE PER TURN】 (201.10.f.3): prune 1 own Web character from the
 * RETREAT (301.17.a) and, only if that was done (301.38.a, "If you do"), the host this card is
 * attached to gets Power+1000 this turn. With no Web character in the RETREAT nothing is pruned
 * and the host gets no Power. No community ruling touches this card.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import {
  characters,
  effect,
  hostOfSource,
  ifDone,
  power,
  prune,
  retreatAttachedOfHost,
  select,
  sequence,
  step,
  trigger,
} from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('SP01-034');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('201.10.f.3'), reviewedHash: 'a05bc11524e4' }, // COUNTER-Activated Effect
    { key: asRuleKey('301.17.a'), reviewedHash: '3200ad9250ee' }, // prune places the card into VOID
    { key: asRuleKey('301.38.a'), reviewedHash: '35e8b25aa5b6' }, // "if you do" needs the earlier text resolved in full
    { key: asRuleKey('301.25.a'), reviewedHash: 'c2f486b7c72e' }, // a stacked character is an attached card
    { key: asRuleKey('301.16.a.4'), reviewedHash: '47953ce28d45' }, // an Attached Card retreated by effect
    { key: asRuleKey('304.1.d'), reviewedHash: '7986869359ce' }, // resolve to greatest extent
  ],
  rulings: [],
});

/** The two clauses' IR, in printed order. */
export function script(): readonly [EffectIR, EffectIR] {
  return [
    effect(CARD_NO, retreatAttachedOfHost(hostOfSource(), 'all', true), trigger('this-card-attached', 'FIELD')),
    effect(
      CARD_NO,
      sequence(
        step(prune(select('self', 'RETREAT', characters({ feature: 'Web' })))),
        ifDone(power(hostOfSource(), 1000)),
      ),
      trigger('activate-counter', 'FIELD'),
      { oncePerTurn: true },
    ),
  ];
}
