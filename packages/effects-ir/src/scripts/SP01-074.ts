/**
 * SP01-074, an attachment that discards the top 2 cards of its owner's deck when it is attached.
 *
 * Printed text (official card):
 *
 *   TRIG【FIELD】:When you attach this card to a character on the field, you discard the top 2
 *   cards of your deck.
 *   ACTI【BATTLE/ONCE PER TURN】:You discard 1 of your characters with 【Web】 in their features in
 *   HAND. If you do, you retreat 1 of your opponent's set cards in BASE randomly.
 *
 * Two clauses in printed order (a multi-clause script, read through `scriptClauses`):
 *
 *   0  TRIG FIELD   (this-card-attached, FIELD)
 *   1  ACTI BATTLE  (activate, BATTLE), once per turn
 *
 * Clause 0 keeps its position, so an address recorded for it still names it. The top 2 cards of the
 * player's own deck are discarded when this card is attached to a character on the field. With fewer
 * than 2 cards in the deck the effect does as much as it can (304.1.d; discussion 24, HEAD-JUDGE).
 *
 * Clause 1: the player discards 1 own Web character from the HAND (301.15.a) and, only if that was
 * done, 1 set (face-down, 301.13.a) card of the opponent's BASE is retreated at random (301.16.a.6).
 * The pick is designated by the opponent and travels in the action (301.29.a, "random"), so a replay
 * retreats the same card. With no opposing set card the discard stands. An attached card keeps its
 * effects (HEAD-JUDGE, discussion 47), so it can also start this while attached to a character in
 * BATTLE.
 *
 * "If you do" needs the earlier text done in full: Reading B, USER-DECISION 2026-11-04 (discussion 10
 * item 3), on the inference that the phrase is [After doing so] (301.38.a). The head judge has not
 * ruled the phrase.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import {
  ANY_CARD,
  characters,
  discard,
  effect,
  ifDone,
  mill,
  retreat,
  select,
  selectRandom,
  sequence,
  step,
  trigger,
} from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('SP01-074');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('201.10.d.2'), reviewedHash: 'bc5181d4de09' }, // trigger effect
    { key: asRuleKey('301.25.a'), reviewedHash: 'c2f486b7c72e' }, // attached card
    { key: asRuleKey('304.1.d'), reviewedHash: '7986869359ce' }, // resolve to the greatest extent
    { key: asRuleKey('201.10.f.2'), reviewedHash: 'cd3f45d43dbb' }, // activated effect; ONCE PER TURN is an additional Condition
    { key: asRuleKey('301.15.a'), reviewedHash: '2148fe594165' }, // discard places the card in RETREAT
    { key: asRuleKey('301.16.a.6'), reviewedHash: 'd77bb1167305' }, // retreat face-down card
    { key: asRuleKey('301.13.a'), reviewedHash: 'ece044bdbe4a' }, // a set card is a face-down card in the BASE
    { key: asRuleKey('301.38.a'), reviewedHash: '35e8b25aa5b6' }, // "if you do" needs the earlier text resolved in full
  ],
  rulings: [],
});

/** The two clauses' IR, in printed order. */
export function script(): readonly [EffectIR, EffectIR] {
  return [
    effect(CARD_NO, mill('self', 'top', 2, 'discard'), trigger('this-card-attached', 'FIELD')),
    effect(
      CARD_NO,
      sequence(
        step(discard(select('self', 'HAND', characters({ feature: 'Web' })))),
        ifDone(retreat(selectRandom('opponent', 'BASE', { ...ANY_CARD, faceDown: true }))),
      ),
      trigger('activate', 'BATTLE'),
      { oncePerTurn: true },
    ),
  ];
}
