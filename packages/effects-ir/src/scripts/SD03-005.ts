/**
 * SD03-005, a blue Lv2 character that takes a set BASE card back into the HAND.
 *
 * Printed text (official card):
 *
 *   TRIG【FIELD/ONCE PER TURN】: When this card takes BATTLE-BASE Move, you may move 1 of your
 *   set cards from BASE back to your HAND.
 *
 * One clause:
 *
 *   0  TRIG FIELD, ONCE PER TURN  (base-move, FIELD)
 *
 * Fires when this card itself moves between a BATTLE area and the BASE, in either direction, by the
 * player's own move (301.24.a) or by an effect (301.24.b). The text says "may", so the player may
 * decline, and declining does not spend the use (304.1.a). A second move in the same turn does not
 * get the effect again once it was used (201.10.d.2).
 *
 * One face-down card of the player's BASE goes back to their HAND. A BASE with no set card leaves
 * nothing to move.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import {
  ANY_CARD,
  effect,
  optional,
  relocate,
  select,
  trigger,
} from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('SD03-005');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.1.a'), reviewedHash: 'd1cde41a6928' }, // optional trigger
    { key: asRuleKey('201.10.d.2'), reviewedHash: 'bc5181d4de09' }, // ONCE PER TURN is an additional Condition
    { key: asRuleKey('301.24.a'), reviewedHash: '0cb9dd0e8eaa' }, // BATTLE-BASE move
    { key: asRuleKey('301.24.b'), reviewedHash: '5ebdfc22a919' }, // effect BATTLE-BASE move
  ],
  rulings: [],
});

/** The effect's IR. */
export function script(): EffectIR {
  return effect(
    CARD_NO,
    optional(
      relocate(select('self', 'BASE', { ...ANY_CARD, faceDown: true }), {
        side: 'self',
        area: 'HAND',
        faceDown: false,
      }),
    ),
    trigger('base-move', 'FIELD'),
    { oncePerTurn: true },
  );
}
