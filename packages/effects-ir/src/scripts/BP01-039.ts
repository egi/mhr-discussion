/**
 * BP01-039, a yellow character that can be placed straight from the HAND.
 *
 * Printed text (official card):
 *
 *   ACTI【HAND】:If you have 3 yellow characters in BATTLE, you place this card from HAND
 *   into your BATTLE.
 *
 * One clause:
 *
 *   0  ACTI HAND  (activate, HAND)
 *
 * Can be activated only while the controller has at least three yellow characters in BATTLE ("have 3"
 * is read as a lower bound); otherwise there is nothing to resolve and the activation is refused
 * (304.2.b).
 *
 * This card is placed from the HAND into an empty area of the controller's BATTLE. The player names
 * the area when more than one is empty.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import { colored, conditional, effect, relocate, source, trigger } from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('BP01-039');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.2.a'), reviewedHash: '27e81bd820cf' }, // activated effect resolves immediately
    { key: asRuleKey('304.2.b'), reviewedHash: 'bc71dd561b8a' }, // activation needs resolvable content
    { key: asRuleKey('301.12.a'), reviewedHash: 'dadfa25956d9' }, // place card face-up
  ],
  rulings: [],
});

/** The effect's IR. */
export function script(): EffectIR {
  return effect(
    CARD_NO,
    conditional(
      { kind: 'have', side: 'self', area: 'BATTLE', filter: colored('yellow'), min: 3, max: null },
      relocate(source(), { side: 'self', area: 'BATTLE', faceDown: false }),
    ),
    trigger('activate', 'HAND'),
  );
}
