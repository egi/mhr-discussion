/**
 * BP01-065, a character that stocks the BASE when it loses a fight.
 *
 * Printed text (official card):
 *
 *   TRIG【RETREAT】:This card enters RETREAT by losing the fight, you place the top 2 cards of
 *   your deck face down into your BASE.
 *
 * One clause:
 *
 *   0  TRIG RETREAT  (enters-retreat-by-losing-fight, RETREAT)
 *
 * Fires when this card leaves the field for the RETREAT because it lost a fight; a retreat by an
 * effect or for a CALL does not fire it. The text has no "may", so it is mandatory (304.1.b).
 *
 * The top two DECK cards are set face down into the BASE (301.13.a). With one DECK card, or room for
 * one in the BASE (its limit is 6, 302.6.a), one card is set (304.1.d).
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import { effect, relocate, selectTop, trigger } from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('BP01-065');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.1.b'), reviewedHash: '8c3ab46e7230' }, // mandatory trigger timing
    { key: asRuleKey('301.13.a'), reviewedHash: 'ece044bdbe4a' }, // SET cards face-down
    { key: asRuleKey('302.6.a'), reviewedHash: 'a0baa15958d8' }, // BASE limit
    { key: asRuleKey('304.1.d'), reviewedHash: '7986869359ce' }, // resolve to the greatest extent
  ],
  rulings: [],
});

/** The effect's IR. */
export function script(): EffectIR {
  return effect(
    CARD_NO,
    relocate(selectTop('self', 2), { side: 'self', area: 'BASE', faceDown: true }),
    trigger('enters-retreat-by-losing-fight', 'RETREAT'),
  );
}
